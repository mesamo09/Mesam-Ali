import hashlib
import hmac
import json
import os
from decimal import Decimal
from django.contrib.auth.models import User
from django.test import Client, TestCase
from asgiref.sync import sync_to_async
from channels.testing import WebsocketCommunicator
from django.test import TransactionTestCase
from django.utils import timezone
from datetime import timedelta
from mesam_backend.asgi import application as asgi_application
from .models import (
    Category,
    CommissionLedger,
    ContactMessage,
    CourierTracking,
    CourierWebhookEvent,
    DeliveryAssignment,
    Order,
    Product,
    RiderCurrentLocation,
    RiderProfile,
    SellerProfile,
)
from .seed_data import ensure_seeded


class MarketplaceDjangoTests(TestCase):
    def setUp(self):
        ensure_seeded()
        self.client = Client()

    def test_bootstrap_returns_all_categories_and_products(self):
        res = self.client.get('/api/bootstrap/')
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data['categories']), 8)
        self.assertEqual(len(data['products']), 12)
        self.assertGreaterEqual(len(data['sellers']), 3)

    def test_checkout_validates_price_stock_commission_and_pending_payment(self):
        prod = Product.objects.get(id='prod-002')
        initial_stock = prod.stock

        payload = {
            'items': [{'productId': 'prod-002', 'quantity': 2}],
            'shippingAddress': {
                'fullName': 'Zainab Tariq',
                'email': 'zainab@example.com',
                'phone': '+92 300 5551234',
                'address': 'Street 9, F-8/3',
                'city': 'Islamabad',
                'postalCode': '44000',
            },
            'paymentMethod': 'Meezan Bank Transfer',
            'promoCode': 'MESAM10',
            'paymentDetails': {
                'transactionReference': 'IBFT-9948271',
                'senderAccount': '03005551234',
            },
        }
        res = self.client.post('/api/orders/', data=json.dumps(payload), content_type='application/json')
        self.assertEqual(res.status_code, 201)
        body = res.json()['order']

        # Ensure server keeps manual transfer payment status Pending Verification even when TRX submitted
        self.assertEqual(body['paymentStatus'], 'Pending Verification')
        # MESAM10 is $10.00 flat off (matching frontend CartDrawer & CheckoutModal)
        self.assertEqual(Decimal(str(body['discountAmount'])), Decimal('10.00'))
        self.assertEqual(Decimal(str(body['totalAmount'])), Decimal('119.89'))
        self.assertEqual(len(body['sellerOrders']), 1)

        so = body['sellerOrders'][0]
        self.assertEqual(Decimal(str(so['subtotalAmount'])), Decimal('129.00'))
        self.assertEqual(Decimal(str(so['commissionAmount'])), Decimal('6.45'))  # 5% of 129.00

        prod.refresh_from_db()
        self.assertEqual(prod.stock, initial_stock - 2)
        self.assertTrue(Order.objects.filter(id=body['id']).exists())

    def test_buitems15_promo_and_out_of_stock_rejection(self):
        # prod-011 is seeded with stock=0
        oos_res = self.client.post(
            '/api/orders/',
            data=json.dumps({
                'items': [{'productId': 'prod-011', 'quantity': 1}],
                'shippingAddress': {
                    'fullName': 'Saad',
                    'email': 'saad@example.com',
                    'phone': '03001112233',
                    'address': 'Street 1',
                    'city': 'Quetta',
                },
                'paymentMethod': 'Cash on Delivery (COD)',
            }),
            content_type='application/json',
        )
        self.assertEqual(oos_res.status_code, 400)
        self.assertIn('Insufficient stock', oos_res.json()['error'])

        # Multi-vendor cart (prod-001 from seller-mesam-direct + prod-002 from seller-apex-lahore) with BUITEMS15 (15% off)
        res = self.client.post(
            '/api/orders/',
            data=json.dumps({
                'items': [
                    {'productId': 'prod-001', 'quantity': 1},
                    {'productId': 'prod-002', 'quantity': 1},
                ],
                'shippingAddress': {
                    'fullName': 'Saad',
                    'email': 'saad@example.com',
                    'phone': '03001112233',
                    'address': 'Street 1',
                    'city': 'Quetta',
                },
                'paymentMethod': 'Cash on Delivery (COD)',
                'promoCode': 'BUITEMS15',
            }),
            content_type='application/json',
        )
        self.assertEqual(res.status_code, 201)
        order = res.json()['order']
        # 189.99 + 64.50 = 254.49; 15% = 38.17; 2 sellers shipping = 2 * 0.89 = 1.78
        self.assertEqual(Decimal(str(order['discountAmount'])), Decimal('38.17'))
        self.assertEqual(Decimal(str(order['shippingFee'])), Decimal('1.78'))
        self.assertEqual(len(order['sellerOrders']), 2)

    def test_auth_rbac_seller_kyc_escrow_and_payout_lifecycle(self):
        # 1. Register new customer
        reg_res = self.client.post(
            '/api/auth/register/',
            data=json.dumps({
                'email': 'vendor_new@example.com',
                'password': 'VendorPass123!',
                'fullName': 'Tariq Motors',
                'phone': '+92 301 5550000',
            }),
            content_type='application/json',
        )
        self.assertEqual(reg_res.status_code, 201)
        vendor_token = reg_res.json()['token']

        # Customer cannot access admin routes
        self.assertEqual(self.client.get('/api/admin/deliveries/', HTTP_AUTHORIZATION=f'Bearer {vendor_token}').status_code, 403)
        self.assertEqual(self.client.post('/api/admin/categories/', data=json.dumps({'name': 'Hack'}), content_type='application/json', HTTP_AUTHORIZATION=f'Bearer {vendor_token}').status_code, 403)

        # 2. Apply as seller (starts pending_approval)
        apply_res = self.client.post(
            '/api/sellers/apply/',
            data=json.dumps({
                'storeName': 'Quetta Auto Hub',
                'storePhone': '+92 301 5550000',
                'supportEmail': 'vendor_new@example.com',
                'city': 'Quetta',
                'dispatchAddress': 'Jinnah Road, Quetta',
                'cnicNumber': '54400-1234567-1',
                'bankName': 'Meezan Bank',
                'bankAccountTitle': 'Tariq Motors',
                'bankIban': 'PK48MEZN0002930105829199',
            }),
            content_type='application/json',
            HTTP_AUTHORIZATION=f'Bearer {vendor_token}',
        )
        self.assertEqual(apply_res.status_code, 201)
        seller_id = apply_res.json()['seller']['id']

        # Pending seller cannot publish products yet
        blocked_prod = self.client.post(
            '/api/admin/products/',
            data=json.dumps({'name': 'Test Item', 'price': 25, 'stock': 5}),
            content_type='application/json',
            HTTP_AUTHORIZATION=f'Bearer {vendor_token}',
        )
        self.assertEqual(blocked_prod.status_code, 403)

        # 3. Create admin & approve seller KYC
        User.objects.create_user(username='adm@mesam.pk', email='adm@mesam.pk', password='AdminPass123!', is_staff=True, is_superuser=True)
        adm_token = self.client.post('/api/auth/login/', data=json.dumps({'email': 'adm@mesam.pk', 'password': 'AdminPass123!'}), content_type='application/json').json()['token']

        kyc_res = self.client.post(
            f'/api/admin/sellers/{seller_id}/kyc/',
            data=json.dumps({'status': 'approved'}),
            content_type='application/json',
            HTTP_AUTHORIZATION=f'Bearer {adm_token}',
        )
        self.assertEqual(kyc_res.status_code, 200)

        # Approved seller can add their own product & update own stock, but NOT edit another seller's product
        own_prod = self.client.post(
            '/api/admin/products/',
            data=json.dumps({'name': 'Quetta Mud Flaps', 'price': 30, 'stock': 10, 'category': 'exterior'}),
            content_type='application/json',
            HTTP_AUTHORIZATION=f'Bearer {vendor_token}',
        )
        self.assertEqual(own_prod.status_code, 201)
        own_pid = own_prod.json()['product']['id']
        self.assertEqual(own_prod.json()['product']['sellerId'], seller_id)

        other_patch = self.client.patch(
            '/api/admin/products/prod-001/',
            data=json.dumps({'stock': 999}),
            content_type='application/json',
            HTTP_AUTHORIZATION=f'Bearer {vendor_token}',
        )
        self.assertEqual(other_patch.status_code, 403)

        # 4. Customer orders vendor's product, vendor marks delivered, escrow matures after 7 days, admin records IBFT payout
        ord_res = self.client.post(
            '/api/orders/',
            data=json.dumps({
                'items': [{'productId': own_pid, 'quantity': 2}],
                'shippingAddress': {'fullName': 'Ali', 'email': 'ali@example.com', 'phone': '03001234567', 'address': 'Model Town', 'city': 'Quetta'},
                'paymentMethod': 'Cash on Delivery (COD)',
            }),
            content_type='application/json',
        )
        self.assertEqual(ord_res.status_code, 201)
        sub_id = ord_res.json()['order']['sellerOrders'][0]['id']

        deliv_res = self.client.patch(
            f'/api/seller-orders/{sub_id}/status/',
            data=json.dumps({'status': 'delivered'}),
            content_type='application/json',
            HTTP_AUTHORIZATION=f'Bearer {vendor_token}',
        )
        self.assertEqual(deliv_res.status_code, 200)

        # Simulate 8 days elapsed post-delivery for escrow maturation test
        from .models import SellerOrder
        so = SellerOrder.objects.get(id=sub_id)
        so.escrow_release_date = timezone.now() - timedelta(days=1)
        so.save()

        mat_res = self.client.post('/api/admin/escrow/mature/', data=json.dumps({}), content_type='application/json', HTTP_AUTHORIZATION=f'Bearer {adm_token}')
        self.assertEqual(mat_res.status_code, 200)
        self.assertGreaterEqual(mat_res.json()['maturedCount'], 1)
        self.assertEqual(CommissionLedger.objects.get(seller_order_id=sub_id).status, 'available_for_payout')

        pay_res = self.client.post(
            '/api/admin/payouts/',
            data=json.dumps({'sellerId': seller_id, 'amount': 57.89, 'ibftReference': '1LINK-TEST-881'}),
            content_type='application/json',
            HTTP_AUTHORIZATION=f'Bearer {adm_token}',
        )
        self.assertEqual(pay_res.status_code, 201)
        self.assertEqual(CommissionLedger.objects.get(seller_order_id=sub_id).status, 'settled_paid')

        # 5. Logout revokes Bearer token
        self.client.post('/api/auth/logout/', HTTP_AUTHORIZATION=f'Bearer {vendor_token}')
        self.assertEqual(self.client.get('/api/profile/', HTTP_AUTHORIZATION=f'Bearer {vendor_token}').status_code, 401)

    def test_contact_inquiry_saved_in_db(self):
        payload = {
            'name': 'Bilal Khan',
            'email': 'bilal@example.com',
            'phone': '+92 321 1122334',
            'vehicleInfo': '2021 Toyota Corolla Altis',
            'subject': 'Seat Cover Fitment',
            'message': 'Will prod-001 fit 2021 Corolla Grande airbags?',
        }
        res = self.client.post('/api/contact/', data=json.dumps(payload), content_type='application/json')
        self.assertEqual(res.status_code, 201)
        self.assertEqual(ContactMessage.objects.count(), 1)

    def test_admin_endpoints_enforce_authorization(self):
        res = self.client.post(
            '/api/admin/products/',
            data=json.dumps({'name': 'Unauthorized Item'}),
            content_type='application/json',
        )
        self.assertEqual(res.status_code, 401)


class DeliveryTrackingDjangoTests(TestCase):
    def setUp(self):
        ensure_seeded()
        self.client = Client()

        # Admin user + token
        self.admin_user = User.objects.create_user(
            username='admin_track@mesam.pk',
            email='admin_track@mesam.pk',
            password='AdminPass123!',
            first_name='Admin',
            is_staff=True,
            is_superuser=True,
        )
        res = self.client.post(
            '/api/auth/login/',
            data=json.dumps({'email': 'admin_track@mesam.pk', 'password': 'AdminPass123!'}),
            content_type='application/json',
        )
        self.admin_token = res.json()['token']

        # Customer owner + other customer
        self.customer_a = User.objects.create_user(
            username='cust_a@example.com',
            email='cust_a@example.com',
            password='CustPass123!',
            first_name='Ayesha',
        )
        res_a = self.client.post(
            '/api/auth/login/',
            data=json.dumps({'email': 'cust_a@example.com', 'password': 'CustPass123!'}),
            content_type='application/json',
        )
        self.customer_a_token = res_a.json()['token']

        self.customer_b = User.objects.create_user(
            username='cust_b@example.com',
            email='cust_b@example.com',
            password='CustPass123!',
            first_name='Hamza',
        )
        res_b = self.client.post(
            '/api/auth/login/',
            data=json.dumps({'email': 'cust_b@example.com', 'password': 'CustPass123!'}),
            content_type='application/json',
        )
        self.customer_b_token = res_b.json()['token']

        self.order_a = Order.objects.create(
            id='ME-CUST-A1',
            user=self.customer_a,
            user_ref=str(self.customer_a.id),
            customer_name='Ayesha Siddiqui',
            customer_email='cust_a@example.com',
            customer_phone='+92 300 7771111',
            shipping_address='House 14, DHA Phase 5',
            city='Lahore',
            postal_code='54000',
            total_amount=Decimal('139.00'),
            payment_method='Cash on Delivery (COD)',
        )

    def _auth(self, token: str):
        return {'HTTP_AUTHORIZATION': f'Bearer {token}'}

    def test_own_rider_lifecycle_gps_validation_and_stop_on_complete(self):
        # 1. Admin creates verified rider
        create_res = self.client.post(
            '/api/admin/riders/',
            data=json.dumps({
                'name': 'Usman Tariq',
                'email': 'rider1@mesam.pk',
                'password': 'RiderPass123!',
                'phone': '+92 321 4445556',
                'vehicleType': 'bike',
                'vehiclePlate': 'LEA-4092',
                'city': 'Lahore',
            }),
            content_type='application/json',
            **self._auth(self.admin_token),
        )
        self.assertEqual(create_res.status_code, 201)
        rider_id = create_res.json()['rider']['id']

        # 2. Admin assigns order to own rider with destination coordinates
        assign_res = self.client.post(
            '/api/admin/deliveries/assign/',
            data=json.dumps({
                'orderId': self.order_a.id,
                'deliveryMode': 'own_rider',
                'riderId': rider_id,
                'destinationLat': 31.4697,
                'destinationLng': 74.4094,
            }),
            content_type='application/json',
            **self._auth(self.admin_token),
        )
        self.assertEqual(assign_res.status_code, 201)
        assignment_id = assign_res.json()['assignment']['id']

        # 3. Rider logs in and sees assigned customer details ONLY on active assignment
        login_r = self.client.post(
            '/api/auth/login/',
            data=json.dumps({'email': 'rider1@mesam.pk', 'password': 'RiderPass123!'}),
            content_type='application/json',
        )
        rider_token = login_r.json()['token']
        self.assertEqual(login_r.json()['user']['role'], 'rider')

        list_res = self.client.get('/api/rider/assignments/', **self._auth(rider_token))
        self.assertEqual(list_res.status_code, 200)
        self.assertEqual(list_res.json()['assignments'][0]['customer']['phone'], '+92 300 7771111')

        # 4. Rider starts delivery & transmits valid GPS
        start_res = self.client.post(
            f'/api/rider/assignments/{assignment_id}/start/',
            data=json.dumps({}),
            content_type='application/json',
            **self._auth(rider_token),
        )
        self.assertEqual(start_res.status_code, 200)
        self.assertTrue(start_res.json()['assignment']['gpsSharingActive'])

        # Reject invalid latitude
        bad_gps = self.client.post(
            f'/api/rider/assignments/{assignment_id}/location/',
            data=json.dumps({'latitude': 195.0, 'longitude': 74.35, 'sequence': 1}),
            content_type='application/json',
            **self._auth(rider_token),
        )
        self.assertEqual(bad_gps.status_code, 400)

        # Accept valid GPS
        good_gps = self.client.post(
            f'/api/rider/assignments/{assignment_id}/location/',
            data=json.dumps({'latitude': 31.5204, 'longitude': 74.3587, 'accuracyMeters': 12.5, 'sequence': 2}),
            content_type='application/json',
            **self._auth(rider_token),
        )
        self.assertEqual(good_gps.status_code, 200)
        self.assertEqual(RiderCurrentLocation.objects.get(assignment_id=assignment_id).latitude, 31.5204)

        # Reject replay/stale sequence <= 2
        stale_gps = self.client.post(
            f'/api/rider/assignments/{assignment_id}/location/',
            data=json.dumps({'latitude': 31.5210, 'longitude': 74.3590, 'sequence': 1}),
            content_type='application/json',
            **self._auth(rider_token),
        )
        self.assertEqual(stale_gps.status_code, 400)

        # 5. Tracking authorization: Owner A allowed (sees live GPS), User B forbidden (403)
        track_a = self.client.get(f'/api/orders/{self.order_a.id}/tracking/', **self._auth(self.customer_a_token))
        self.assertEqual(track_a.status_code, 200)
        self.assertEqual(track_a.json()['assignments'][0]['currentLocation']['latitude'], 31.5204)

        track_b = self.client.get(f'/api/orders/{self.order_a.id}/tracking/', **self._auth(self.customer_b_token))
        self.assertEqual(track_b.status_code, 403)

        # 6. Complete delivery stops GPS sharing & scrubs customer PII from rider closed view
        complete_res = self.client.post(
            f'/api/rider/assignments/{assignment_id}/complete/',
            data=json.dumps({}),
            content_type='application/json',
            **self._auth(rider_token),
        )
        self.assertEqual(complete_res.status_code, 200)
        self.assertFalse(complete_res.json()['assignment']['gpsSharingActive'])

        # Subsequent GPS upload after completion is rejected (409)
        post_complete_gps = self.client.post(
            f'/api/rider/assignments/{assignment_id}/location/',
            data=json.dumps({'latitude': 31.53, 'longitude': 74.36, 'sequence': 3}),
            content_type='application/json',
            **self._auth(rider_token),
        )
        self.assertEqual(post_complete_gps.status_code, 409)

    def test_reassignment_stops_previous_rider_gps(self):
        r1 = self.client.post(
            '/api/admin/riders/',
            data=json.dumps({'name': 'Rider One', 'email': 'r1@mesam.pk', 'password': 'RiderPass123!', 'vehicleType': 'bike', 'city': 'Lahore'}),
            content_type='application/json',
            **self._auth(self.admin_token),
        ).json()['rider']
        r2 = self.client.post(
            '/api/admin/riders/',
            data=json.dumps({'name': 'Rider Two', 'email': 'r2@mesam.pk', 'password': 'RiderPass123!', 'vehicleType': 'car', 'city': 'Lahore'}),
            content_type='application/json',
            **self._auth(self.admin_token),
        ).json()['rider']

        da1 = self.client.post(
            '/api/admin/deliveries/assign/',
            data=json.dumps({'orderId': self.order_a.id, 'deliveryMode': 'own_rider', 'riderId': r1['id']}),
            content_type='application/json',
            **self._auth(self.admin_token),
        ).json()['assignment']

        r1_token = self.client.post('/api/auth/login/', data=json.dumps({'email': 'r1@mesam.pk', 'password': 'RiderPass123!'}), content_type='application/json').json()['token']
        self.client.post(f'/api/rider/assignments/{da1["id"]}/start/', data=json.dumps({}), content_type='application/json', **self._auth(r1_token))

        # Reassign to rider 2
        da2_res = self.client.post(
            '/api/admin/deliveries/assign/',
            data=json.dumps({'orderId': self.order_a.id, 'deliveryMode': 'own_rider', 'riderId': r2['id']}),
            content_type='application/json',
            **self._auth(self.admin_token),
        )
        self.assertEqual(da2_res.status_code, 201)
        old_da = DeliveryAssignment.objects.get(id=da1['id'])
        self.assertEqual(old_da.status, 'reassigned')
        self.assertFalse(old_da.gps_sharing_active)

        # Previous rider can no longer transmit GPS
        old_push = self.client.post(
            f'/api/rider/assignments/{da1["id"]}/location/',
            data=json.dumps({'latitude': 31.52, 'longitude': 74.35, 'sequence': 1}),
            content_type='application/json',
            **self._auth(r1_token),
        )
        self.assertEqual(old_push.status_code, 409)

    def test_courier_webhook_hmac_verification_dedup_and_no_fake_coordinates(self):
        assign_res = self.client.post(
            '/api/admin/deliveries/assign/',
            data=json.dumps({
                'orderId': self.order_a.id,
                'deliveryMode': 'third_party_courier',
                'providerSlug': 'tcs',
                'trackingNumber': 'TCS-88112233PK',
            }),
            content_type='application/json',
            **self._auth(self.admin_token),
        )
        self.assertEqual(assign_res.status_code, 201)
        ct_data = assign_res.json()['assignment']['courierTracking']
        self.assertFalse(ct_data['coordinatesVerified'])
        self.assertIsNone(ct_data['verifiedLat'])

        secret = 'test_tcs_webhook_secret_9911'
        old_secret = os.environ.get('TCS_WEBHOOK_SECRET')
        os.environ['TCS_WEBHOOK_SECRET'] = secret
        try:
            body_bytes = json.dumps({
                'eventId': 'evt-tcs-001',
                'trackingNumber': 'TCS-88112233PK',
                'status': 'Out for Delivery',
            }).encode('utf-8')

            # 1. Invalid signature rejected with 401
            bad_res = self.client.post(
                '/api/webhooks/courier/tcs/',
                data=body_bytes,
                content_type='application/json',
                HTTP_X_TCS_SIGNATURE='sha256=deadbeef',
            )
            self.assertEqual(bad_res.status_code, 401)

            # 2. Valid HMAC accepted and updates status without inventing coordinates
            sig = hmac.new(secret.encode('utf-8'), body_bytes, hashlib.sha256).hexdigest()
            ok_res = self.client.post(
                '/api/webhooks/courier/tcs/',
                data=body_bytes,
                content_type='application/json',
                HTTP_X_TCS_SIGNATURE=f'sha256={sig}',
            )
            self.assertEqual(ok_res.status_code, 200)
            self.assertEqual(ok_res.json()['status'], 'processed')
            self.assertFalse(ok_res.json()['courierTracking']['coordinatesVerified'])
            self.assertIsNone(ok_res.json()['courierTracking']['verifiedLat'])

            # 3. Duplicate eventId ignored idempotently
            dup_res = self.client.post(
                '/api/webhooks/courier/tcs/',
                data=body_bytes,
                content_type='application/json',
                HTTP_X_TCS_SIGNATURE=f'sha256={sig}',
            )
            self.assertEqual(dup_res.status_code, 200)
            self.assertEqual(dup_res.json()['status'], 'ignored_duplicate')
        finally:
            if old_secret is None:
                os.environ.pop('TCS_WEBHOOK_SECRET', None)
            else:
                os.environ['TCS_WEBHOOK_SECRET'] = old_secret


class ChannelsWebSocketTests(TransactionTestCase):
    def setUp(self):
        ensure_seeded()

    async def test_tracking_and_rider_websockets_auth_and_gps_streaming(self):
        def setup_entities():
            admin_u = User.objects.create_user(username='ws_adm@mesam.pk', email='ws_adm@mesam.pk', password='AdminPass123!', is_staff=True)
            cust_a = User.objects.create_user(username='ws_cust_a@example.com', email='ws_cust_a@example.com', password='CustPass123!')
            cust_b = User.objects.create_user(username='ws_cust_b@example.com', email='ws_cust_b@example.com', password='CustPass123!')
            rider_u = User.objects.create_user(username='ws_rider@mesam.pk', email='ws_rider@mesam.pk', password='RiderPass123!', first_name='WS Rider')
            rider = RiderProfile.objects.create(id='rider-ws-01', user=rider_u, phone='03000001111', vehicle_type='bike', city='Lahore', is_verified=True)
            order = Order.objects.create(
                id='ME-WS-101',
                user=cust_a,
                user_ref=str(cust_a.id),
                customer_name='WS Customer',
                customer_email='ws_cust_a@example.com',
                customer_phone='03000002222',
                shipping_address='Gulberg III',
                city='Lahore',
                total_amount=Decimal('99.00'),
                payment_method='Cash on Delivery (COD)',
            )
            da = DeliveryAssignment.objects.create(
                id='da-ws-101',
                order=order,
                delivery_mode='own_rider',
                rider=rider,
                assigned_by=admin_u,
                status='in_transit',
                gps_sharing_active=True,
            )
            from .auth_utils import create_auth_session
            return (
                create_auth_session(cust_a).token,
                create_auth_session(cust_b).token,
                create_auth_session(rider_u).token,
                order.id,
                da.id,
            )

        tok_a, tok_b, tok_rider, order_id, da_id = await sync_to_async(setup_entities)()

        # 1. Unauthorized customer B cannot open WS for Order A
        unauth_comm = WebsocketCommunicator(
            asgi_application,
            f'/ws/tracking/order/{order_id}/',
            subprotocols=['mesam-ws', tok_b],
        )
        connected, _ = await unauth_comm.connect()
        self.assertFalse(connected)

        # 2. Anonymous cannot open rider GPS WS
        unauth_rider = WebsocketCommunicator(
            asgi_application,
            f'/ws/rider/delivery/{da_id}/',
        )
        r_conn, _ = await unauth_rider.connect()
        self.assertFalse(r_conn)

        # 3. Authorized Customer A receives snapshot; Authorized Rider streams GPS and Customer A receives location.updated
        cust_comm = WebsocketCommunicator(
            asgi_application,
            f'/ws/tracking/order/{order_id}/',
            subprotocols=['mesam-ws', tok_a],
        )
        connected_a, subproto_a = await cust_comm.connect()
        self.assertTrue(connected_a)
        self.assertEqual(subproto_a, 'mesam-ws')
        snapshot = json.loads(await cust_comm.receive_from())
        self.assertEqual(snapshot['type'], 'tracking.snapshot')

        rider_comm = WebsocketCommunicator(
            asgi_application,
            f'/ws/rider/delivery/{da_id}/',
            subprotocols=['mesam-ws', tok_rider],
        )
        connected_r, _ = await rider_comm.connect()
        self.assertTrue(connected_r)
        r_hello = json.loads(await rider_comm.receive_from())
        self.assertEqual(r_hello['type'], 'rider.connected')

        await rider_comm.send_to(text_data=json.dumps({
            'latitude': 31.5102,
            'longitude': 74.3441,
            'accuracyMeters': 8.5,
            'sequence': 1,
        }))
        ack = json.loads(await rider_comm.receive_from())
        self.assertEqual(ack['type'], 'gps.ack')

        live_update = json.loads(await cust_comm.receive_from())
        self.assertEqual(live_update['type'], 'location.updated')
        self.assertEqual(live_update['assignments'][0]['currentLocation']['latitude'], 31.5102)

        await rider_comm.disconnect()
        await cust_comm.disconnect()


class CatalogueExpansionDjangoTests(TestCase):
    def setUp(self):
        ensure_seeded()
        self.client = Client()
        self.admin_user = User.objects.create_user(
            username='adm_cat@mesam.pk',
            email='adm_cat@mesam.pk',
            password='AdminPass123!',
            is_staff=True,
            is_superuser=True,
        )
        self.admin_token = self.client.post(
            '/api/auth/login/',
            data=json.dumps({'email': 'adm_cat@mesam.pk', 'password': 'AdminPass123!'}),
            content_type='application/json',
        ).json()['token']

        # Approved seller account
        self.seller_user = User.objects.create_user(
            username='seller_cat@mesam.pk',
            email='seller_cat@mesam.pk',
            password='SellerPass123!',
            first_name='Sajid Auto',
        )
        self.seller_token = self.client.post(
            '/api/auth/login/',
            data=json.dumps({'email': 'seller_cat@mesam.pk', 'password': 'SellerPass123!'}),
            content_type='application/json',
        ).json()['token']
        apply_res = self.client.post(
            '/api/sellers/apply/',
            data=json.dumps({
                'storeName': 'Karachi Pitstop',
                'storePhone': '+92 300 1234567',
                'supportEmail': 'seller_cat@mesam.pk',
                'city': 'Karachi',
                'dispatchAddress': 'Plaza Market, Karachi',
                'cnicNumber': '42101-1234567-1',
                'bankName': 'HBL',
                'bankAccountTitle': 'Karachi Pitstop',
                'bankIban': 'PK36HABB0000112233445566',
            }),
            content_type='application/json',
            HTTP_AUTHORIZATION=f'Bearer {self.seller_token}',
        )
        self.seller_id = apply_res.json()['seller']['id']
        self.client.post(
            f'/api/admin/sellers/{self.seller_id}/kyc/',
            data=json.dumps({'status': 'approved'}),
            content_type='application/json',
            HTTP_AUTHORIZATION=f'Bearer {self.admin_token}',
        )

    def _auth(self, token: str):
        return {'HTTP_AUTHORIZATION': f'Bearer {token}'}

    def test_subcategories_search_filters_sorting_fitment_and_pagination(self):
        # 1. Admin creates a subcategory under 'lighting'
        sub_res = self.client.post(
            '/api/admin/categories/',
            data=json.dumps({
                'name': 'LED Projector Fog Lamps',
                'description': 'High output dual-color projector fog lights',
                'parentId': 'lighting',
            }),
            content_type='application/json',
            **self._auth(self.admin_token),
        )
        self.assertEqual(sub_res.status_code, 201)
        sub_id = sub_res.json()['category']['id']
        self.assertEqual(sub_res.json()['category']['parentId'], 'lighting')

        cats_res = self.client.get('/api/categories/')
        self.assertEqual(cats_res.status_code, 200)
        lighting_node = next(c for c in cats_res.json()['categories'] if c['id'] == 'lighting')
        self.assertTrue(any(sc['id'] == sub_id for sc in lighting_node['subcategories']))

        # 2. Create variable product with structured Make/Model/Year compatibility under that subcategory
        prod_res = self.client.post(
            '/api/admin/products/',
            data=json.dumps({
                'sku': 'KP-FOG-300',
                'name': 'Bi-LED Projector Fog Kit',
                'brand': 'OsramPro',
                'category': 'lighting',
                'subcategory': sub_id,
                'price': 85.00,
                'originalPrice': 110.00,
                'stock': 10,
                'description': 'IP68 dual-beam projector fog lamps.',
                'vehicleCompatibilities': [
                    {'make': 'Toyota', 'model': 'Corolla', 'yearFrom': 2015, 'yearTo': 2023, 'isUniversal': False},
                    {'make': 'Honda', 'model': 'Civic', 'yearFrom': 2016, 'yearTo': 2021, 'isUniversal': False},
                ],
                'variations': [
                    {'sku': 'KP-FOG-300-6K', 'name': '6000K Cool White', 'price': 85.00, 'stock': 6, 'attributes': {'Color': '6000K'}},
                    {'sku': 'KP-FOG-300-DUAL', 'name': '3000K/6000K Dual Switch', 'price': 99.50, 'stock': 4, 'attributes': {'Color': 'Dual'}},
                ],
            }),
            content_type='application/json',
            **self._auth(self.seller_token),
        )
        self.assertEqual(prod_res.status_code, 201)
        prod_data = prod_res.json()['product']
        self.assertEqual(prod_data['subcategory'], sub_id)
        self.assertEqual(len(prod_data['variations']), 2)
        self.assertEqual(prod_data['stock'], 10)

        # 3. Search, subcategory, brand, price range, and year-bounded Make/Model fitment queries
        fit_ok = self.client.get('/api/products/?make=Toyota&model=Corolla&year=2020&brand=OsramPro&subcategory=' + sub_id)
        self.assertEqual(fit_ok.status_code, 200)
        self.assertEqual(fit_ok.json()['totalCount'], 1)
        self.assertEqual(fit_ok.json()['items'][0]['sku'], 'KP-FOG-300')

        # Year outside compatibility range should NOT match specific year fitment for that SKU
        fit_out = self.client.get(f'/api/products/?q=KP-FOG-300&make=Toyota&model=Corolla&year=2010')
        self.assertEqual(fit_out.status_code, 200)
        self.assertEqual(fit_out.json()['totalCount'], 0)

        # Pagination + sorting check across existing + 1 test product (13 total)
        page1 = self.client.get('/api/products/?page=1&pageSize=5&sort=price-asc')
        self.assertEqual(page1.status_code, 200)
        p1_data = page1.json()
        self.assertEqual(len(p1_data['items']), 5)
        self.assertTrue(p1_data['hasNext'])
        prices = [p['price'] for p in p1_data['items']]
        self.assertEqual(prices, sorted(prices))

        # 4. Checkout variation integrity
        var_dual = next(v for v in prod_data['variations'] if v['sku'] == 'KP-FOG-300-DUAL')
        missing_var_res = self.client.post(
            '/api/orders/',
            data=json.dumps({
                'items': [{'productId': prod_data['id'], 'quantity': 1}],
                'shippingAddress': {'fullName': 'Zaid', 'email': 'z@test.pk', 'phone': '03001112233', 'address': 'Block 2', 'city': 'Karachi'},
                'paymentMethod': 'Cash on Delivery (COD)',
            }),
            content_type='application/json',
        )
        self.assertEqual(missing_var_res.status_code, 400)

        ok_var_res = self.client.post(
            '/api/orders/',
            data=json.dumps({
                'items': [{'productId': prod_data['id'], 'variationId': var_dual['id'], 'quantity': 2}],
                'shippingAddress': {'fullName': 'Zaid', 'email': 'z@test.pk', 'phone': '03001112233', 'address': 'Block 2', 'city': 'Karachi'},
                'paymentMethod': 'Cash on Delivery (COD)',
            }),
            content_type='application/json',
        )
        self.assertEqual(ok_var_res.status_code, 201)
        order_item = ok_var_res.json()['order']['items'][0]
        self.assertEqual(order_item['variationId'], var_dual['id'])
        self.assertEqual(order_item['sku'], 'KP-FOG-300-DUAL')
        self.assertEqual(order_item['price'], 99.5)

        prod_obj = Product.objects.get(id=prod_data['id'])
        self.assertEqual(prod_obj.stock, 8)
        self.assertEqual(prod_obj.variations.get(id=var_dual['id']).stock, 2)

        # Seller can delete their own created product
        del_res = self.client.delete(f'/api/admin/products/{prod_data["id"]}/', **self._auth(self.seller_token))
        self.assertEqual(del_res.status_code, 200)
        self.assertFalse(Product.objects.filter(id=prod_data['id']).exists())

    def test_bulk_csv_and_xlsx_export_validation_import_and_seller_isolation(self):
        # 1. Anonymous blocked from export/import
        self.assertEqual(self.client.get('/api/catalog/export/?format=csv').status_code, 401)
        self.assertEqual(self.client.post('/api/catalog/import/', data='{}', content_type='application/json').status_code, 401)

        # 2. Export CSV & XLSX templates and full admin export
        csv_exp = self.client.get('/api/catalog/export/?format=csv', **self._auth(self.admin_token))
        self.assertEqual(csv_exp.status_code, 200)
        self.assertIn('prod-001', csv_exp.content.decode('utf-8'))

        xlsx_tpl = self.client.get('/api/catalog/export/?format=xlsx&template=true', **self._auth(self.seller_token))
        self.assertEqual(xlsx_tpl.status_code, 200)
        self.assertEqual(
            xlsx_tpl['Content-Type'],
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        )

        # 3. Seller cannot import an update to admin/other seller product (prod-001)
        cross_seller_res = self.client.post(
            '/api/catalog/import/',
            data=json.dumps({
                'validateOnly': False,
                'rows': [{
                    'id': 'prod-001',
                    'sku': 'HIJACK-001',
                    'name': 'Hijacked Seat Cover',
                    'category': 'interior',
                    'price': '99.00',
                    'stock': '5',
                }],
            }),
            content_type='application/json',
            **self._auth(self.seller_token),
        )
        self.assertEqual(cross_seller_res.status_code, 400)
        self.assertIn('another seller', json.dumps(cross_seller_res.json()['errors']).lower())

        # 4. Dry-run validation rejects invalid rows atomically
        bad_dry = self.client.post(
            '/api/catalog/import/',
            data=json.dumps({
                'validateOnly': True,
                'rows': [{
                    'sku': 'BAD-01',
                    'name': 'Broken Item',
                    'category': 'unknown-cat',
                    'price': '-10',
                    'stock': '-2',
                    'vehicle_compatibility': 'Toyota Corolla (2025-2018)',
                }],
            }),
            content_type='application/json',
            **self._auth(self.seller_token),
        )
        self.assertEqual(bad_dry.status_code, 400)
        self.assertGreaterEqual(len(bad_dry.json()['errors']), 1)

        # 5. Valid XLSX import by seller creates own product with variations + compatibility
        import io
        from openpyxl import Workbook
        from django.core.files.uploadedfile import SimpleUploadedFile

        wb = Workbook()
        ws = wb.active
        ws.append(['sku', 'name', 'brand', 'category', 'price', 'stock', 'vehicle_compatibility', 'variations'])
        ws.append([
            'KP-DASH-700',
            'Karachi Pitstop Dual Dash Cam',
            'RoadEye',
            'electronics',
            '115.00',
            '12',
            'Suzuki Alto (2019-2025); Toyota Yaris (2020-2025)',
            'KP-DASH-700-32G|32GB Bundle|115.00|7|Storage=32GB;KP-DASH-700-128G|128GB Bundle|135.00|5|Storage=128GB',
        ])
        bio = io.BytesIO()
        wb.save(bio)
        xlsx_file = SimpleUploadedFile(
            'seller-upload.xlsx',
            bio.getvalue(),
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        )

        # Dry run first
        dry_xlsx = self.client.post(
            '/api/catalog/import/',
            {'file': xlsx_file, 'validateOnly': 'true'},
            **self._auth(self.seller_token),
        )
        self.assertEqual(dry_xlsx.status_code, 200)
        self.assertEqual(dry_xlsx.json()['toCreate'], 1)
        self.assertFalse(Product.objects.filter(sku='KP-DASH-700').exists())

        # Actual commit
        xlsx_file.seek(0)
        commit_xlsx = self.client.post(
            '/api/catalog/import/',
            {'file': xlsx_file, 'validateOnly': 'false'},
            **self._auth(self.seller_token),
        )
        self.assertEqual(commit_xlsx.status_code, 200)
        self.assertEqual(commit_xlsx.json()['createdCount'], 1)
        created = Product.objects.get(sku='KP-DASH-700')
        self.assertEqual(created.seller_id, self.seller_id)
        self.assertEqual(created.variations.count(), 2)
        self.assertEqual(created.vehicle_compatibilities.count(), 2)


class DatabaseConnectionSettingsTests(TestCase):
    def test_build_database_config_sqlite_and_supabase_poolers(self):
        from mesam_backend.settings import build_database_config

        local_sqlite = build_database_config('', is_vercel=False, env={})
        self.assertEqual(local_sqlite['ENGINE'], 'django.db.backends.sqlite3')
        self.assertTrue(str(local_sqlite['NAME']).endswith('db.sqlite3'))

        vercel_sqlite = build_database_config('', is_vercel=True, env={})
        self.assertEqual(vercel_sqlite['ENGINE'], 'django.db.backends.sqlite3')
        self.assertEqual(vercel_sqlite['NAME'], '/tmp/mesam_db.sqlite3')

        tx_pooler_url = 'postgresql://postgres:testpass@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres'
        tx_cfg = build_database_config(tx_pooler_url, is_vercel=False, env={})
        self.assertEqual(tx_cfg['ENGINE'], 'django.db.backends.postgresql')
        self.assertEqual(tx_cfg['CONN_MAX_AGE'], 0)
        self.assertFalse(tx_cfg['CONN_HEALTH_CHECKS'])
        self.assertTrue(tx_cfg['DISABLE_SERVER_SIDE_CURSORS'])
        self.assertEqual(tx_cfg['OPTIONS']['sslmode'], 'require')

        session_url = 'postgresql://postgres:testpass@db.exampleproject.supabase.co:5432/postgres'
        asgi_cfg = build_database_config(session_url, is_vercel=False, env={})
        self.assertEqual(asgi_cfg['CONN_MAX_AGE'], 60)
        self.assertTrue(asgi_cfg['CONN_HEALTH_CHECKS'])
        self.assertTrue(asgi_cfg['DISABLE_SERVER_SIDE_CURSORS'])

        vercel_pg_cfg = build_database_config(
            session_url,
            is_vercel=True,
            env={'DB_SCHEMA': 'mesam_private;DROP TABLE'},
        )
        self.assertEqual(vercel_pg_cfg['CONN_MAX_AGE'], 0)
        self.assertFalse(vercel_pg_cfg['CONN_HEALTH_CHECKS'])
        self.assertIn('-c search_path=mesam_privateDROPTABLE,public', vercel_pg_cfg['OPTIONS']['options'])


class SecureSupabaseRLSCommandTests(TestCase):
    def test_command_skips_cleanly_on_sqlite(self):
        import io
        from django.core.management import call_command

        out = io.StringIO()
        call_command('secure_supabase_rls', stdout=out)
        self.assertIn('skipping PostgreSQL RLS enforcement', out.getvalue())

    def test_command_secures_only_django_tables_and_owned_sequences(self):
        import io
        from unittest.mock import MagicMock, patch
        from django.core.management import call_command
        from django.core.management.base import CommandError

        def make_mock_conn(bypass_rls: bool = True):
            executed = []
            cursor = MagicMock()

            def execute_side_effect(sql, params=None):
                executed.append((sql, params))
                sql_s = ' '.join(sql.split())
                if 'SELECT current_schema()' in sql_s:
                    cursor._next_one = ('public',)
                elif 'FROM pg_roles WHERE rolname = current_user' in sql_s:
                    cursor._next_one = (False, bypass_rls)
                elif 'FROM pg_tables' in sql_s:
                    cursor._next_all = [('auth_user',), ('django_migrations',), ('store_orderitem',), ('store_product',)]
                elif 'FROM pg_class seq' in sql_s:
                    cursor._next_all = [('public', 'auth_user_id_seq'), ('public', 'store_orderitem_id_seq')]
                elif "rolname IN ('anon', 'authenticated')" in sql_s:
                    cursor._next_all = [('anon',), ('authenticated',)]

            cursor.execute.side_effect = execute_side_effect
            cursor.fetchone.side_effect = lambda: getattr(cursor, '_next_one', None)
            cursor.fetchall.side_effect = lambda: getattr(cursor, '_next_all', [])

            conn = MagicMock()
            conn.vendor = 'postgresql'
            conn.cursor.return_value.__enter__.return_value = cursor
            return conn, executed

        # 1. Dry-run emits SQL without executing ALTER/REVOKE statements
        conn_dry, exec_dry = make_mock_conn(bypass_rls=True)
        out_dry = io.StringIO()
        with patch('store.management.commands.secure_supabase_rls.connection', conn_dry):
            call_command('secure_supabase_rls', dry_run=True, stdout=out_dry)
        dry_text = out_dry.getvalue()
        self.assertIn('ALTER TABLE "public"."store_product" ENABLE ROW LEVEL SECURITY;', dry_text)
        self.assertIn('REVOKE ALL ON SEQUENCE "public"."store_orderitem_id_seq" FROM "anon", "authenticated";', dry_text)
        self.assertFalse(any('ALTER TABLE' in sql or 'REVOKE ALL' in sql for sql, _ in exec_dry))

        # 2. Live execution targets ONLY Django tables & owned sequences
        conn_live, exec_live = make_mock_conn(bypass_rls=True)
        out_live = io.StringIO()
        with patch('store.management.commands.secure_supabase_rls.connection', conn_live):
            call_command('secure_supabase_rls', stdout=out_live)
        mutating_sql = [sql for sql, _ in exec_live if sql.startswith(('ALTER TABLE', 'REVOKE ALL'))]
        self.assertIn('ALTER TABLE "public"."store_product" ENABLE ROW LEVEL SECURITY;', mutating_sql)
        self.assertIn('REVOKE ALL ON TABLE "public"."store_product" FROM "anon", "authenticated";', mutating_sql)
        self.assertIn('REVOKE ALL ON SEQUENCE "public"."store_orderitem_id_seq" FROM "anon", "authenticated";', mutating_sql)
        self.assertFalse(any('ALL SEQUENCES' in sql for sql in mutating_sql))
        self.assertFalse(any('delivery_status_history' in sql or 'profiles' in sql for sql in mutating_sql))

        # 3. Safety guard stops if role lacks BYPASSRLS
        conn_nobypass, _ = make_mock_conn(bypass_rls=False)
        with patch('store.management.commands.secure_supabase_rls.connection', conn_nobypass):
            with self.assertRaises(CommandError):
                call_command('secure_supabase_rls')


class VercelColdStartAndPermissionGuardTests(TestCase):
    def test_vercel_postgres_cold_start_does_not_run_migrations_or_seed(self):
        import os
        from unittest.mock import patch
        import api.index as vercel_api

        vercel_api._INITIALIZED = False
        try:
            with patch.dict(
                os.environ,
                {'DATABASE_URL': 'postgresql://postgres:pw@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres'},
                clear=False,
            ), patch.object(vercel_api, 'call_command') as mock_call, patch('store.seed_data.ensure_seeded') as mock_seed:
                os.environ.pop('AUTO_MIGRATE_ON_COLD_START', None)
                vercel_api._ensure_ready()
                mock_call.assert_not_called()
                mock_seed.assert_not_called()
                self.assertTrue(vercel_api._INITIALIZED)
        finally:
            vercel_api._INITIALIZED = False

    def test_protected_endpoints_still_reject_unauthorized_requests(self):
        self.assertEqual(self.client.get('/api/admin/deliveries/').status_code, 401)
        self.assertEqual(self.client.post('/api/admin/payouts/', data='{}', content_type='application/json').status_code, 401)
        self.assertEqual(self.client.get('/api/catalog/export/?format=csv').status_code, 401)
        self.assertEqual(self.client.post('/api/catalog/import/', data='{}', content_type='application/json').status_code, 401)




