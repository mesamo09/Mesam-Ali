import json
import os
import random
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.utils import timezone
from django.utils.text import slugify
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_http_methods

from .auth_utils import (
    create_auth_session,
    get_or_create_customer_profile,
    get_user_from_request,
    get_user_seller_profile,
)
from .models import (
    AuthSession,
    Category,
    CommissionLedger,
    ContactMessage,
    Order,
    OrderItem,
    PaymentRecord,
    Product,
    ProductVariation,
    SellerOrder,
    SellerPayout,
    SellerProfile,
)
from .delivery_utils import stop_active_assignments_for_order
from .seed_data import ensure_seeded
from .views_catalog import (
    apply_compatibilities_and_variations,
    build_category_counts_map,
    parse_variations_payload,
    parse_vehicle_entries,
)
from .serializers import (
    serialize_category,
    serialize_commission_ledger,
    serialize_contact_message,
    serialize_order,
    serialize_product,
    serialize_seller,
    serialize_seller_order,
    serialize_seller_payout,
    serialize_user,
)

PKR_PER_USD = Decimal('280')
PER_SELLER_SHIPPING_PKR = Decimal('250')
PER_SELLER_SHIPPING_USD = (PER_SELLER_SHIPPING_PKR / PKR_PER_USD).quantize(Decimal('0.01'))
COMMISSION_RATE = Decimal('0.050')

PROMO_PERCENT_CODES = {
    'BUITEMS15': Decimal('0.15'),
    'AUTO5': Decimal('0.05'),
}
PROMO_FLAT_CODES = {
    'MESAM10': Decimal('10.00'),
}


def _json_body(request) -> dict:
    try:
        if not request.body:
            return {}
        return json.loads(request.body.decode('utf-8'))
    except (ValueError, UnicodeDecodeError):
        return {}


def _is_admin(user: User) -> bool:
    if not user:
        return False
    if user.is_staff or user.is_superuser:
        return True
    profile = get_or_create_customer_profile(user)
    return profile.role == 'admin'


def _require_auth(request):
    user = get_user_from_request(request)
    if not user:
        return None, JsonResponse({'error': 'Authentication required.'}, status=401)
    return user, None


def _require_admin(request):
    user, err = _require_auth(request)
    if err:
        return None, err
    if not _is_admin(user):
        return None, JsonResponse({'error': 'Administrator authorization required.'}, status=403)
    return user, None


@require_GET
def health_view(request):
    ensure_seeded()
    return JsonResponse({
        'ok': True,
        'framework': 'Django',
        'categories': Category.objects.count(),
        'products': Product.objects.count(),
    })


@require_GET
def bootstrap_view(request):
    ensure_seeded()
    user = get_user_from_request(request)
    is_admin = _is_admin(user) if user else False
    seller_profile = get_user_seller_profile(user) if user else None

    counts_map = build_category_counts_map(approved_only=not is_admin)
    root_cats = Category.objects.filter(parent__isnull=True, is_active=True).prefetch_related('subcategories')
    all_cats = Category.objects.filter(is_active=True).select_related('parent')
    categories = [serialize_category(c, include_subcategories=True, counts_map=counts_map) for c in root_cats]
    all_categories = [serialize_category(c, include_subcategories=False, counts_map=counts_map) for c in all_cats]

    base_products_qs = (
        Product.objects.select_related('category', 'subcategory', 'seller')
        .prefetch_related('variations', 'vehicle_compatibilities')
        .all()
    )
    if not is_admin:
        if seller_profile:
            base_products_qs = base_products_qs.filter(Q(is_approved=True) | Q(seller=seller_profile))
        else:
            base_products_qs = base_products_qs.filter(is_approved=True)

    total_products_count = base_products_qs.count()
    products = [serialize_product(p) for p in base_products_qs[:100]]
    brands = sorted(
        b for b in Product.objects.filter(is_approved=True).exclude(brand='').values_list('brand', flat=True).distinct()
    )

    if is_admin:
        sellers = [serialize_seller(s, include_sensitive=True) for s in SellerProfile.objects.all().order_by('-created_at')]
        orders_qs = Order.objects.prefetch_related(
            'items',
            'seller_orders__items',
            'payment_record',
            'delivery_assignments__rider__user',
            'delivery_assignments__current_location',
            'delivery_assignments__courier_tracking',
            'delivery_assignments__history_entries',
        ).all()
        seller_orders_qs = SellerOrder.objects.prefetch_related('items').all().order_by('-created_at')
        ledgers_qs = CommissionLedger.objects.all().order_by('-created_at')
        payouts_qs = SellerPayout.objects.all().order_by('-processed_at')
    else:
        sellers = [
            serialize_seller(s, include_sensitive=False)
            for s in SellerProfile.objects.filter(status='approved').order_by('-rating')
        ]
        if seller_profile and seller_profile.status != 'approved':
            sellers.insert(0, serialize_seller(seller_profile, include_sensitive=True))

        if user:
            orders_qs = Order.objects.prefetch_related(
                'items',
                'seller_orders__items',
                'payment_record',
                'delivery_assignments__rider__user',
                'delivery_assignments__current_location',
                'delivery_assignments__courier_tracking',
                'delivery_assignments__history_entries',
            ).filter(
                Q(user=user) | Q(customer_email__iexact=user.email)
            )
        else:
            orders_qs = Order.objects.none()

        if seller_profile:
            seller_orders_qs = SellerOrder.objects.prefetch_related('items').filter(
                seller_ref=seller_profile.id
            ).order_by('-created_at')
            ledgers_qs = CommissionLedger.objects.filter(seller_ref=seller_profile.id).order_by('-created_at')
            payouts_qs = SellerPayout.objects.filter(seller_ref=seller_profile.id).order_by('-processed_at')
        else:
            seller_orders_qs = SellerOrder.objects.none()
            ledgers_qs = CommissionLedger.objects.none()
            payouts_qs = SellerPayout.objects.none()

    admin_exists = User.objects.filter(Q(is_staff=True) | Q(is_superuser=True)).exists()

    return JsonResponse({
        'categories': categories,
        'allCategories': all_categories,
        'products': products,
        'totalProductsCount': total_products_count,
        'brands': brands,
        'sellers': sellers,
        'orders': [serialize_order(o) for o in orders_qs],
        'sellerOrders': [serialize_seller_order(so) for so in seller_orders_qs],
        'commissionLedgers': [serialize_commission_ledger(cl) for cl in ledgers_qs],
        'sellerPayouts': [serialize_seller_payout(sp) for sp in payouts_qs],
        'user': serialize_user(user) if user else None,
        'adminClaimed': admin_exists,
        'envPasscodeConfigured': bool(os.environ.get('MESAM_ADMIN_PASSCODE', '').strip()),
    })


@csrf_exempt
@require_http_methods(['POST'])
def auth_register_view(request):
    data = _json_body(request)
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    full_name = (data.get('fullName') or data.get('name') or '').strip()
    phone = (data.get('phone') or '').strip()

    if not email or '@' not in email:
        return JsonResponse({'success': False, 'error': 'Please enter a valid email address.'}, status=400)
    if len(password) < 6:
        return JsonResponse({'success': False, 'error': 'Password must be at least 6 characters.'}, status=400)
    if not full_name:
        return JsonResponse({'success': False, 'error': 'Full name is required.'}, status=400)
    if User.objects.filter(email__iexact=email).exists() or User.objects.filter(username__iexact=email).exists():
        return JsonResponse({'success': False, 'error': 'An account with this email already exists.'}, status=400)

    parts = full_name.split(' ', 1)
    user = User.objects.create_user(
        username=email,
        email=email,
        password=password,
        first_name=parts[0],
        last_name=parts[1] if len(parts) > 1 else '',
    )
    profile = get_or_create_customer_profile(user)
    profile.phone = phone
    profile.role = 'customer'
    profile.save()

    session = create_auth_session(user)
    return JsonResponse({
        'success': True,
        'token': session.token,
        'user': serialize_user(user),
        'message': 'Account registered successfully!',
    }, status=201)


@csrf_exempt
@require_http_methods(['POST'])
def auth_login_view(request):
    data = _json_body(request)
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    if not email or not password:
        return JsonResponse({'success': False, 'error': 'Email and password are required.'}, status=400)

    user = authenticate(request, username=email, password=password)
    if not user:
        matched = User.objects.filter(email__iexact=email).first()
        if matched:
            user = authenticate(request, username=matched.username, password=password)

    if not user:
        return JsonResponse({'success': False, 'error': 'Invalid email or password.'}, status=401)

    session = create_auth_session(user)
    return JsonResponse({
        'success': True,
        'token': session.token,
        'user': serialize_user(user),
    })


@csrf_exempt
@require_http_methods(['POST'])
def auth_logout_view(request):
    auth_header = request.headers.get('Authorization', '')
    if auth_header.startswith('Bearer '):
        token = auth_header[7:].strip()
        AuthSession.objects.filter(token=token).delete()
    return JsonResponse({'success': True})


@csrf_exempt
@require_http_methods(['POST'])
def auth_reset_password_view(request):
    data = _json_body(request)
    email = (data.get('email') or '').strip().lower()
    if not email or '@' not in email:
        return JsonResponse({'success': False, 'error': 'Valid email is required.'}, status=400)
    return JsonResponse({
        'success': True,
        'message': f'If an account exists for {email}, password reset instructions have been prepared.',
    })


@csrf_exempt
@require_http_methods(['POST'])
def auth_admin_claim_view(request):
    """
    Allows initial administrator activation when no staff user exists yet,
    or via MESAM_ADMIN_PASSCODE environment variable on deployed servers.
    """
    data = _json_body(request)
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    full_name = (data.get('fullName') or 'Mesam Administrator').strip()

    if not email or '@' not in email or len(password) < 8:
        return JsonResponse({
            'success': False,
            'error': 'Valid email and password (minimum 8 characters) are required.',
        }, status=400)

    admin_exists = User.objects.filter(Q(is_staff=True) | Q(is_superuser=True)).exists()
    env_passcode = os.environ.get('MESAM_ADMIN_PASSCODE', '').strip()

    if admin_exists and (not env_passcode or password != env_passcode):
        return JsonResponse({
            'success': False,
            'error': 'Administrator account already exists. Please sign in with your administrator credentials.',
        }, status=403)

    user = User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email)).first()
    if user:
        user.set_password(password)
        user.is_staff = True
        user.is_superuser = True
        user.save()
    else:
        parts = full_name.split(' ', 1)
        user = User.objects.create_superuser(
            username=email,
            email=email,
            password=password,
            first_name=parts[0],
            last_name=parts[1] if len(parts) > 1 else '',
        )

    profile = get_or_create_customer_profile(user)
    profile.role = 'admin'
    profile.save()

    session = create_auth_session(user)
    return JsonResponse({
        'success': True,
        'token': session.token,
        'user': serialize_user(user),
    })


@csrf_exempt
@require_http_methods(['GET', 'PATCH'])
def profile_view(request):
    user, err = _require_auth(request)
    if err:
        return err

    if request.method == 'GET':
        return JsonResponse({'user': serialize_user(user)})

    data = _json_body(request)
    profile = get_or_create_customer_profile(user)

    if 'name' in data and str(data['name']).strip():
        parts = str(data['name']).strip().split(' ', 1)
        user.first_name = parts[0]
        user.last_name = parts[1] if len(parts) > 1 else ''
        user.save()

    for attr, key in [
        ('phone', 'phone'),
        ('address', 'address'),
        ('city', 'city'),
        ('postal_code', 'postalCode'),
    ]:
        if key in data:
            setattr(profile, attr, str(data[key] or '').strip())
    profile.save()

    return JsonResponse({'success': True, 'user': serialize_user(user)})


@csrf_exempt
@require_http_methods(['GET', 'POST'])
def orders_view(request):
    ensure_seeded()
    user = get_user_from_request(request)

    if request.method == 'GET':
        if not user:
            return JsonResponse({'orders': []})
        if _is_admin(user):
            qs = Order.objects.prefetch_related('items', 'seller_orders__items', 'payment_record').all()
        else:
            qs = Order.objects.prefetch_related('items', 'seller_orders__items', 'payment_record').filter(
                Q(user=user) | Q(customer_email__iexact=user.email)
            )
        return JsonResponse({'orders': [serialize_order(o) for o in qs]})

    # Server-validated Checkout Order Creation
    data = _json_body(request)
    items_payload = data.get('items') or []
    addr = data.get('shippingAddress') or {}
    payment_method = (data.get('paymentMethod') or '').strip()
    promo_code = (data.get('promoCode') or '').strip().upper()
    payment_details = data.get('paymentDetails') or {}

    if not items_payload:
        return JsonResponse({'error': 'Your cart is empty.'}, status=400)

    required_addr = ['fullName', 'email', 'phone', 'address', 'city']
    for f in required_addr:
        if not str(addr.get(f) or '').strip():
            return JsonResponse({'error': f'Missing required delivery field: {f}.'}, status=400)

    allowed_methods = {
        'Cash on Delivery (COD)',
        'Meezan Bank Transfer',
        'JazzCash',
        'Easypaisa',
        'Debit / Credit Card',
    }
    if payment_method not in allowed_methods:
        return JsonResponse({'error': 'Invalid payment method selected.'}, status=400)

    with transaction.atomic():
        validated_lines = []
        raw_subtotal = Decimal('0.00')
        seller_groups = {}

        for entry in items_payload:
            pid = str(entry.get('productId') or '')
            variation_id = str(entry.get('variationId') or '').strip()
            try:
                qty = int(entry.get('quantity') or 0)
            except (ValueError, TypeError):
                qty = 0

            if not pid or qty <= 0:
                return JsonResponse({'error': 'Invalid product or quantity in order payload.'}, status=400)

            product = Product.objects.select_for_update().filter(id=pid).first()
            if not product:
                return JsonResponse({'error': f'Product {pid} not found.'}, status=404)

            variation = None
            unit_price = product.price
            line_sku = product.sku or ''
            line_image = product.image

            if variation_id:
                variation = ProductVariation.objects.select_for_update().filter(
                    id=variation_id,
                    product=product,
                    is_active=True,
                ).first()
                if not variation:
                    return JsonResponse({'error': f'Selected variation for "{product.name}" is unavailable.'}, status=400)
                if variation.stock < qty:
                    return JsonResponse({
                        'error': f'Insufficient stock for "{product.name} ({variation.name})". Only {variation.stock} unit(s) remaining.',
                    }, status=400)
                unit_price = variation.price
                line_sku = variation.sku
                if variation.image:
                    line_image = variation.image
            elif product.has_variations and product.variations.filter(is_active=True).exists():
                return JsonResponse({
                    'error': f'Please select a product variation for "{product.name}" before ordering.',
                }, status=400)
            elif product.stock < qty:
                return JsonResponse({
                    'error': f'Insufficient stock for "{product.name}". Only {product.stock} unit(s) remaining.',
                }, status=400)

            line_subtotal = (unit_price * Decimal(qty)).quantize(Decimal('0.01'))
            raw_subtotal += line_subtotal

            seller_id = product.seller_id or 'seller-mesam-direct'
            seller_name = product.seller_name or (product.seller.store_name if product.seller else 'Mesam Enterprises Direct')
            dispatch_city = product.dispatch_city or (product.seller.city if product.seller else 'Lahore')

            line_info = {
                'product': product,
                'variation': variation,
                'unit_price': unit_price,
                'line_sku': line_sku,
                'line_image': line_image,
                'qty': qty,
                'line_subtotal': line_subtotal,
                'seller_id': seller_id,
                'seller_name': seller_name,
                'dispatch_city': dispatch_city,
            }
            validated_lines.append(line_info)
            seller_groups.setdefault(seller_id, []).append(line_info)

        # Deduct server-verified stock (per variation when selected, updating aggregate parent stock)
        for line in validated_lines:
            product = line['product']
            variation = line['variation']
            if variation:
                variation.stock -= line['qty']
                variation.save(update_fields=['stock'])
                active_vars = list(ProductVariation.objects.filter(product=product, is_active=True))
                product.stock = sum(max(0, v.stock) for v in active_vars)
                product.save(update_fields=['stock'])
            else:
                product.stock -= line['qty']
                product.save(update_fields=['stock'])

        # Compute per-seller shipping + promo discount strictly on server
        seller_count = max(1, len(seller_groups))
        total_shipping_fee = (PER_SELLER_SHIPPING_USD * Decimal(seller_count)).quantize(Decimal('0.01'))

        discount_amount = Decimal('0.00')
        if promo_code in PROMO_PERCENT_CODES:
            discount_amount = (raw_subtotal * PROMO_PERCENT_CODES[promo_code]).quantize(Decimal('0.01'))
        elif promo_code in PROMO_FLAT_CODES:
            discount_amount = min(PROMO_FLAT_CODES[promo_code], raw_subtotal).quantize(Decimal('0.01'))

        final_total = max(Decimal('0.00'), (raw_subtotal + total_shipping_fee - discount_amount).quantize(Decimal('0.01')))

        order_id = f'ME-{random.randint(1000, 9999)}'
        while Order.objects.filter(id=order_id).exists():
            order_id = f'ME-{random.randint(1000, 9999)}'

        # Security policy: manual transfer & wallet references remain 'Pending Verification' until admin confirms
        trx_ref = str(payment_details.get('transactionReference') or '').strip()
        sender_acc = str(payment_details.get('senderAccount') or '').strip()
        pay_notes = str(payment_details.get('notes') or '').strip()

        initial_payment_status = 'Pending Verification'
        now_dt = timezone.now()
        now_str = now_dt.strftime('%Y-%m-%d %H:%M')

        order = Order.objects.create(
            id=order_id,
            user=user,
            user_ref=str(user.id) if user else f'guest-{int(now_dt.timestamp())}',
            customer_name=str(addr.get('fullName')).strip(),
            customer_email=str(addr.get('email')).strip(),
            customer_phone=str(addr.get('phone')).strip(),
            shipping_address=str(addr.get('address')).strip(),
            city=str(addr.get('city')).strip(),
            postal_code=str(addr.get('postalCode') or '').strip(),
            notes=str(addr.get('notes') or '').strip(),
            total_amount=final_total,
            shipping_fee=total_shipping_fee,
            discount_amount=discount_amount,
            status='Pending',
            payment_method=payment_method,
            payment_status=initial_payment_status,
            tracking_number=f'TCS-{random.randint(10000000, 99999999)}PK',
            estimated_delivery=(now_dt + timedelta(days=4)).strftime('%Y-%m-%d'),
            status_history=[
                {
                    'status': 'Pending',
                    'timestamp': now_str,
                    'note': f'Order placed via {payment_method}. Routed to {seller_count} independent seller parcel(s).',
                }
            ],
        )

        # Create payment record when manual bank/mobile payment or card is selected
        PaymentRecord.objects.create(
            id=f'pay-{order_id}',
            order=order,
            method=payment_method,
            amount=final_total,
            status=initial_payment_status,
            transaction_reference=trx_ref,
            sender_account=sender_acc,
            notes=pay_notes or f'Submitted via {payment_method}',
        )

        # Split into SellerOrder sub-orders + 5% CommissionLedger rows
        for idx, (s_id, lines) in enumerate(seller_groups.items(), start=1):
            seller_obj = SellerProfile.objects.filter(id=s_id).first()
            sub_total = sum((l['line_subtotal'] for l in lines), Decimal('0.00')).quantize(Decimal('0.01'))
            comm_amt = (sub_total * COMMISSION_RATE).quantize(Decimal('0.01'))
            net_amt = (sub_total - comm_amt + PER_SELLER_SHIPPING_USD).quantize(Decimal('0.01'))

            so_id = f'{order_id}-S{idx}'
            so = SellerOrder.objects.create(
                id=so_id,
                parent_order=order,
                seller=seller_obj,
                seller_ref=s_id,
                seller_store_name=lines[0]['seller_name'],
                dispatch_city=lines[0]['dispatch_city'],
                subtotal_amount=sub_total,
                shipping_fee=PER_SELLER_SHIPPING_USD,
                commission_rate=COMMISSION_RATE,
                commission_amount=comm_amt,
                seller_net_amount=net_amt,
                status='pending',
            )

            for l in lines:
                item_comm = (l['line_subtotal'] * COMMISSION_RATE).quantize(Decimal('0.01'))
                OrderItem.objects.create(
                    order=order,
                    seller_order=so,
                    product=l['product'],
                    product_ref=l['product'].id,
                    product_name=l['product'].name,
                    product_image=l['line_image'],
                    variation_ref=l['variation'].id if l['variation'] else '',
                    variation_name=l['variation'].name if l['variation'] else '',
                    sku=l['line_sku'],
                    price=l['unit_price'],
                    quantity=l['qty'],
                    seller_ref=s_id,
                    seller_name=l['seller_name'],
                    commission_rate=COMMISSION_RATE,
                    commission_amount=item_comm,
                )

            CommissionLedger.objects.create(
                id=f'comm-{so_id}',
                seller_order=so,
                seller_ref=s_id,
                seller_store_name=lines[0]['seller_name'],
                subtotal=sub_total,
                commission_rate=COMMISSION_RATE,
                platform_fee=comm_amt,
                seller_payout_amount=net_amt,
                status='held_escrow',
            )

    order = Order.objects.prefetch_related('items', 'seller_orders__items', 'payment_record').get(id=order_id)
    return JsonResponse({'success': True, 'order': serialize_order(order)}, status=201)


@require_GET
def order_track_view(request):
    ensure_seeded()
    order_id = (request.GET.get('orderId') or '').strip()
    if not order_id:
        return JsonResponse({'error': 'Order ID parameter is required.'}, status=400)

    order = Order.objects.prefetch_related('items', 'seller_orders__items', 'payment_record').filter(
        id__iexact=order_id
    ).first()
    if not order:
        return JsonResponse({'error': f'No order found matching {order_id}.'}, status=404)

    user = get_user_from_request(request)
    # If order belongs to a registered user (not demo seed user_ref), enforce ownership for full details
    if order.user_id:
        if not user or (user.id != order.user_id and not _is_admin(user)):
            return JsonResponse({'error': 'Please sign in as the order owner to view private order details.'}, status=403)

    return JsonResponse({'order': serialize_order(order)})


@csrf_exempt
@require_http_methods(['POST'])
def submit_payment_proof_view(request, order_id: str):
    data = _json_body(request)
    trx_ref = (data.get('transactionReference') or '').strip()
    sender_acc = (data.get('senderAccount') or '').strip()
    notes = (data.get('notes') or '').strip()

    if len(trx_ref) < 4:
        return JsonResponse({'success': False, 'error': 'Please provide a valid Transaction Reference (TRX ID).'}, status=400)

    order = Order.objects.filter(id__iexact=order_id).first()
    if not order:
        return JsonResponse({'success': False, 'error': 'Order not found.'}, status=404)

    user = get_user_from_request(request)
    if order.user_id and (not user or (user.id != order.user_id and not _is_admin(user))):
        return JsonResponse({'success': False, 'error': 'Not authorized to update this order payment.'}, status=403)

    pr, _ = PaymentRecord.objects.get_or_create(
        order=order,
        defaults={
            'id': f'pay-{order.id}',
            'method': order.payment_method,
            'amount': order.total_amount,
            'status': 'Pending Verification',
        },
    )
    pr.transaction_reference = trx_ref
    pr.sender_account = sender_acc
    pr.notes = notes
    pr.status = 'Pending Verification'
    pr.submitted_at = timezone.now()
    pr.save()

    # Keep payment status strictly pending until verified by Admin
    order.payment_status = 'Pending Verification'
    history = list(order.status_history or [])
    history.append({
        'status': order.status,
        'timestamp': timezone.now().strftime('%Y-%m-%d %H:%M'),
        'note': f'Customer submitted TRX reference {trx_ref} for manual verification.',
    })
    order.status_history = history
    order.save()

    order = Order.objects.prefetch_related('items', 'seller_orders__items', 'payment_record').get(id=order.id)
    return JsonResponse({
        'success': True,
        'message': f'Transaction reference {trx_ref} submitted. Status remains Pending Verification until verified.',
        'order': serialize_order(order),
    })


@csrf_exempt
@require_http_methods(['POST'])
def seller_apply_view(request):
    user, err = _require_auth(request)
    if err:
        return err

    data = _json_body(request)
    required = ['storeName', 'storePhone', 'supportEmail', 'city', 'dispatchAddress', 'cnicNumber', 'bankName', 'bankAccountTitle', 'bankIban']
    for field in required:
        if not str(data.get(field) or '').strip():
            return JsonResponse({'success': False, 'error': f'Required verification field missing: {field}.'}, status=400)

    existing = get_user_seller_profile(user)
    if existing:
        return JsonResponse({'success': False, 'error': 'A seller application already exists for this account.'}, status=400)

    store_name = str(data['storeName']).strip()
    seller_id = f'seller-{slugify(store_name)[:24]}-{random.randint(100, 999)}'

    seller = SellerProfile.objects.create(
        id=seller_id,
        user=user,
        store_name=store_name,
        store_slug=str(data.get('storeSlug') or slugify(store_name)).strip(),
        store_phone=str(data['storePhone']).strip(),
        support_email=str(data['supportEmail']).strip(),
        city=str(data['city']).strip(),
        dispatch_address=str(data['dispatchAddress']).strip(),
        cnic_number=str(data['cnicNumber']).strip(),
        bank_name=str(data['bankName']).strip(),
        bank_account_title=str(data['bankAccountTitle']).strip(),
        bank_iban=str(data['bankIban']).strip().upper(),
        status='pending_approval',
    )

    profile = get_or_create_customer_profile(user)
    profile.is_seller = True
    if profile.role == 'customer':
        profile.role = 'seller'
    profile.save()

    return JsonResponse({
        'success': True,
        'message': 'Seller KYC application submitted. Our admin team will verify your CNIC & IBAN details.',
        'seller': serialize_seller(seller, include_sensitive=True),
    }, status=201)


@csrf_exempt
@require_http_methods(['PATCH'])
def seller_suborder_status_view(request, suborder_id: str):
    user, err = _require_auth(request)
    if err:
        return err

    so = SellerOrder.objects.filter(id=suborder_id).first()
    if not so:
        return JsonResponse({'success': False, 'error': 'Sub-order not found.'}, status=404)

    seller = get_user_seller_profile(user)
    if not _is_admin(user) and (not seller or seller.id != so.seller_ref):
        return JsonResponse({'success': False, 'error': 'Only the assigned seller or admin can update parcel status.'}, status=403)

    data = _json_body(request)
    new_status = (data.get('status') or '').strip()
    allowed = {'pending', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'}
    if new_status not in allowed:
        return JsonResponse({'success': False, 'error': 'Invalid parcel status.'}, status=400)

    so.status = new_status
    if data.get('courierName'):
        so.courier_name = str(data['courierName']).strip()
    if data.get('trackingNumber'):
        so.tracking_number = str(data['trackingNumber']).strip()

    now_dt = timezone.now()
    if new_status == 'shipped' and not so.dispatched_at:
        so.dispatched_at = now_dt
    elif new_status == 'delivered':
        so.delivered_at = now_dt
        so.escrow_release_date = now_dt + timedelta(days=7)
    so.save()

    # Sync parent order status when appropriate
    parent = so.parent_order
    all_subs = list(parent.seller_orders.all())
    if all_subs and all(s.status == 'delivered' for s in all_subs):
        parent.status = 'Delivered'
    elif all_subs and any(s.status == 'shipped' for s in all_subs):
        parent.status = 'Shipped'
    elif all_subs and any(s.status == 'processing' for s in all_subs):
        parent.status = 'Processing'
    parent.save()

    if parent.status == 'Delivered':
        stop_active_assignments_for_order(
            parent,
            target_status='delivered',
            note='All vendor sub-orders marked delivered. Live GPS sharing stopped.',
            actor_role='seller',
            actor_id=str(user.id),
        )

    return JsonResponse({'success': True, 'sellerOrder': serialize_seller_order(so)})


@csrf_exempt
@require_http_methods(['POST'])
def admin_verify_payment_view(request, order_id: str):
    user, err = _require_admin(request)
    if err:
        return err

    data = _json_body(request)
    is_approved = bool(data.get('isApproved'))
    admin_notes = (data.get('adminNotes') or '').strip()

    order = Order.objects.filter(id=order_id).first()
    if not order:
        return JsonResponse({'success': False, 'error': 'Order not found.'}, status=404)

    pr = getattr(order, 'payment_record', None)
    if pr:
        pr.status = 'Paid' if is_approved else 'Failed'
        pr.verified_at = timezone.now()
        pr.verified_by = user.email
        if admin_notes:
            pr.notes = admin_notes
        pr.save()

    order.payment_status = 'Paid' if is_approved else 'Failed'
    if is_approved and order.status == 'Pending':
        order.status = 'Confirmed'

    history = list(order.status_history or [])
    history.append({
        'status': order.status,
        'timestamp': timezone.now().strftime('%Y-%m-%d %H:%M'),
        'note': (
            f'Payment verified by admin ({user.email}).'
            if is_approved
            else f'Payment rejected by admin: {admin_notes or "Verification failed"}.'
        ),
    })
    order.status_history = history
    order.save()

    order = Order.objects.prefetch_related('items', 'seller_orders__items', 'payment_record').get(id=order.id)
    return JsonResponse({'success': True, 'order': serialize_order(order)})


@csrf_exempt
@require_http_methods(['PATCH'])
def admin_order_status_view(request, order_id: str):
    _, err = _require_admin(request)
    if err:
        return err

    order = Order.objects.filter(id=order_id).first()
    if not order:
        return JsonResponse({'error': 'Order not found.'}, status=404)

    data = _json_body(request)
    new_status = (data.get('status') or '').strip()
    note = (data.get('note') or f'Status updated to {new_status}.').strip()
    allowed = {'Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'}
    if new_status not in allowed:
        return JsonResponse({'error': 'Invalid order status.'}, status=400)

    order.status = new_status
    history = list(order.status_history or [])
    history.append({
        'status': new_status,
        'timestamp': timezone.now().strftime('%Y-%m-%d %H:%M'),
        'note': note,
    })
    order.status_history = history
    order.save()

    if new_status in {'Cancelled', 'Delivered'}:
        stop_active_assignments_for_order(
            order,
            target_status='cancelled' if new_status == 'Cancelled' else 'delivered',
            note=f'Order marked {new_status} by administrator. Live GPS sharing stopped.',
            actor_role='admin',
            actor_id=str(request.user.id if getattr(request, 'user', None) and request.user.is_authenticated else ''),
        )

    order = Order.objects.prefetch_related(
        'items',
        'seller_orders__items',
        'payment_record',
        'delivery_assignments__rider__user',
        'delivery_assignments__current_location',
        'delivery_assignments__courier_tracking',
        'delivery_assignments__history_entries',
    ).get(id=order.id)
    return JsonResponse({'success': True, 'order': serialize_order(order)})


@csrf_exempt
@require_http_methods(['POST'])
def admin_seller_kyc_view(request, seller_id: str):
    _, err = _require_admin(request)
    if err:
        return err

    seller = SellerProfile.objects.filter(id=seller_id).first()
    if not seller:
        return JsonResponse({'error': 'Seller not found.'}, status=404)

    data = _json_body(request)
    decision = (data.get('status') or '').strip()
    reason = (data.get('reason') or '').strip()
    if decision not in {'approved', 'rejected', 'suspended'}:
        return JsonResponse({'error': 'Invalid seller status.'}, status=400)

    seller.status = decision
    seller.rejection_reason = reason if decision == 'rejected' else ''
    seller.save()

    return JsonResponse({'success': True, 'seller': serialize_seller(seller, include_sensitive=True)})


@csrf_exempt
@require_http_methods(['POST'])
def admin_payouts_view(request):
    _, err = _require_admin(request)
    if err:
        return err

    data = _json_body(request)
    seller_id = (data.get('sellerId') or '').strip()
    ibft_ref = (data.get('ibftReference') or '').strip()
    notes = (data.get('notes') or '').strip()
    try:
        amount = Decimal(str(data.get('amount') or '0'))
    except Exception:
        amount = Decimal('0')

    seller = SellerProfile.objects.filter(id=seller_id).first()
    if not seller or amount <= 0 or not ibft_ref:
        return JsonResponse({'success': False, 'error': 'Valid seller, positive amount, and IBFT reference required.'}, status=400)

    payout = SellerPayout.objects.create(
        id=f'payout-{int(timezone.now().timestamp())}',
        seller_ref=seller.id,
        seller_store_name=seller.store_name,
        amount=amount,
        bank_name=seller.bank_name,
        bank_account_title=seller.bank_account_title,
        bank_iban=seller.bank_iban,
        ibft_reference=ibft_ref,
        notes=notes,
    )

    CommissionLedger.objects.filter(seller_ref=seller.id, status='available_for_payout').update(
        status='settled_paid',
        settled_at=timezone.now(),
        payout_reference=ibft_ref,
    )

    return JsonResponse({'success': True, 'payout': serialize_seller_payout(payout)}, status=201)


@csrf_exempt
@require_http_methods(['POST'])
def admin_mature_escrow_view(request):
    _, err = _require_admin(request)
    if err:
        return err

    now_dt = timezone.now()
    matured = 0
    for ledger in CommissionLedger.objects.select_related('seller_order').filter(status='held_escrow'):
        so = ledger.seller_order
        if so.status == 'delivered' and (not so.escrow_release_date or so.escrow_release_date <= now_dt):
            ledger.status = 'available_for_payout'
            ledger.available_at = now_dt
            ledger.save()
            matured += 1

    return JsonResponse({'success': True, 'maturedCount': matured})


@csrf_exempt
@require_http_methods(['POST'])
def admin_products_view(request):
    user, err = _require_auth(request)
    if err:
        return err

    is_admin = _is_admin(user)
    seller_profile = None if is_admin else get_user_seller_profile(user)

    if not is_admin:
        if not seller_profile:
            return JsonResponse({'error': 'Administrator or verified seller authorization required.'}, status=403)
        if seller_profile.status != 'approved':
            return JsonResponse({'error': 'Your seller store must be approved before listing products.'}, status=403)

    data = _json_body(request)
    cat_id = (data.get('category') or 'interior').strip()
    category = Category.objects.filter(id=cat_id).first() or Category.objects.filter(parent__isnull=True).first()
    if not category:
        return JsonResponse({'error': 'No categories available.'}, status=400)

    subcategory = None
    subcat_id = (data.get('subcategory') or '').strip()
    if subcat_id:
        subcategory = Category.objects.filter(id=subcat_id).first()
        if not subcategory:
            return JsonResponse({'error': f'Subcategory "{subcat_id}" not found.'}, status=400)
        if subcategory.parent_id and subcategory.parent_id != category.id:
            return JsonResponse({'error': 'Selected subcategory does not belong to selected category.'}, status=400)
    elif category.parent_id:
        subcategory = category
        category = category.parent

    name = str(data.get('name') or '').strip()
    if not name:
        return JsonResponse({'error': 'Product name is required.'}, status=400)

    sku = str(data.get('sku') or '').strip() or None
    if sku:
        if Product.objects.filter(sku__iexact=sku).exists() or ProductVariation.objects.filter(sku__iexact=sku).exists():
            return JsonResponse({'error': f'SKU "{sku}" is already assigned to another catalogue item.'}, status=400)

    try:
        price_val = Decimal(str(data.get('price') or 49.99))
        if price_val <= 0:
            return JsonResponse({'error': 'Product price must be greater than zero.'}, status=400)
    except Exception:
        return JsonResponse({'error': 'Invalid product price.'}, status=400)

    compat_input = data.get('vehicleCompatibilities') if 'vehicleCompatibilities' in data else data.get('compatibleVehicles')
    compat_rows, compat_labels, compat_errs = parse_vehicle_entries(compat_input)
    if compat_errs:
        return JsonResponse({'error': compat_errs[0]}, status=400)

    var_rows, var_errs = parse_variations_payload(data.get('variations'), base_price=price_val)
    if var_errs:
        return JsonResponse({'error': var_errs[0]}, status=400)
    for vr in var_rows:
        if Product.objects.filter(sku__iexact=vr['sku']).exists() or ProductVariation.objects.filter(sku__iexact=vr['sku']).exists():
            return JsonResponse({'error': f'Variation SKU "{vr["sku"]}" is already in use.'}, status=400)

    prod_id = f'prod-{random.randint(100, 99999)}'
    while Product.objects.filter(id=prod_id).exists():
        prod_id = f'prod-{random.randint(100, 99999)}'

    if is_admin:
        seller = SellerProfile.objects.filter(id=data.get('sellerId') or 'seller-mesam-direct').first()
    else:
        seller = seller_profile

    primary_image = str(data.get('image') or 'hero_automotive_cockpit.jpg').strip()
    images_list = [str(i).strip() for i in (data.get('images') or []) if str(i).strip()]
    if primary_image and primary_image not in images_list:
        images_list = [primary_image, *images_list]

    with transaction.atomic():
        product = Product.objects.create(
            id=prod_id,
            sku=sku,
            name=name,
            brand=str(data.get('brand') or '').strip(),
            category=category,
            subcategory=subcategory,
            price=price_val,
            original_price=Decimal(str(data.get('originalPrice') or price_val)),
            stock=max(0, int(data.get('stock') or 0)),
            image=primary_image,
            images=images_list,
            rating=float(data.get('rating') or 4.8),
            review_count=int(data.get('reviewCount') or 1),
            description=str(data.get('description') or '').strip(),
            features=list(data.get('features') or []),
            specifications=dict(data.get('specifications') or {}),
            compatible_vehicles=compat_labels or ['Universal'],
            is_featured=bool(data.get('isFeatured', False)) if is_admin else False,
            seller=seller,
            seller_name=seller.store_name if seller else 'Mesam Enterprises Direct',
            dispatch_city=seller.city if seller else 'Lahore',
            is_approved=True,
        )
        apply_compatibilities_and_variations(
            product,
            compat_rows=compat_rows if compat_rows else None,
            compat_labels=compat_labels if compat_rows else None,
            variation_rows=var_rows if var_rows else None,
        )

    product = Product.objects.select_related('category', 'subcategory', 'seller').prefetch_related('variations', 'vehicle_compatibilities').get(id=product.id)
    return JsonResponse({'success': True, 'product': serialize_product(product)}, status=201)


@csrf_exempt
@require_http_methods(['PATCH', 'DELETE'])
def admin_product_detail_view(request, product_id: str):
    user, err = _require_auth(request)
    if err:
        return err

    is_admin = _is_admin(user)
    product = Product.objects.filter(id=product_id).first()
    if not product:
        return JsonResponse({'error': 'Product not found.'}, status=404)

    seller_profile = None if is_admin else get_user_seller_profile(user)
    if not is_admin:
        if not seller_profile or seller_profile.status != 'approved' or product.seller_id != seller_profile.id:
            return JsonResponse({'error': 'You can only manage products belonging to your own approved store.'}, status=403)

    if request.method == 'DELETE':
        product.delete()
        return JsonResponse({'success': True})

    data = _json_body(request)
    editable_fields = [
        ('name', 'name'),
        ('brand', 'brand'),
        ('description', 'description'),
        ('image', 'image'),
    ]
    if is_admin:
        editable_fields.extend([
            ('isFeatured', 'is_featured'),
            ('isApproved', 'is_approved'),
        ])

    for field, attr in editable_fields:
        if field in data:
            setattr(product, attr, data[field])

    if 'sku' in data:
        new_sku = str(data['sku'] or '').strip() or None
        if new_sku:
            if (
                Product.objects.filter(sku__iexact=new_sku).exclude(id=product.id).exists()
                or ProductVariation.objects.filter(sku__iexact=new_sku).exclude(product=product).exists()
            ):
                return JsonResponse({'error': f'SKU "{new_sku}" is already assigned to another catalogue item.'}, status=400)
        product.sku = new_sku

    if 'category' in data:
        cat = Category.objects.filter(id=data['category']).first()
        if cat:
            if cat.parent_id:
                product.subcategory = cat
                product.category = cat.parent
            else:
                product.category = cat

    if 'subcategory' in data:
        sub_val = data['subcategory']
        if not sub_val:
            product.subcategory = None
        else:
            sub = Category.objects.filter(id=sub_val).first()
            if not sub:
                return JsonResponse({'error': f'Subcategory "{sub_val}" not found.'}, status=400)
            product.subcategory = sub

    if 'price' in data:
        try:
            new_price = Decimal(str(data['price']))
            if new_price > 0:
                product.price = new_price
            else:
                return JsonResponse({'error': 'Product price must be greater than zero.'}, status=400)
        except Exception:
            return JsonResponse({'error': 'Invalid product price.'}, status=400)
    if 'originalPrice' in data:
        if data['originalPrice'] in (None, ''):
            product.original_price = None
        else:
            product.original_price = Decimal(str(data['originalPrice']))
    if 'stock' in data:
        product.stock = max(0, int(data['stock']))
    if 'features' in data:
        product.features = [str(f).strip() for f in (data['features'] or []) if str(f).strip()]
    if 'specifications' in data and isinstance(data['specifications'], dict):
        product.specifications = dict(data['specifications'])
    if 'images' in data:
        imgs = [str(i).strip() for i in (data['images'] or []) if str(i).strip()]
        if product.image and product.image not in imgs:
            imgs = [product.image, *imgs]
        product.images = imgs

    compat_rows = None
    compat_labels = None
    if 'vehicleCompatibilities' in data or 'compatibleVehicles' in data:
        compat_input = data['vehicleCompatibilities'] if 'vehicleCompatibilities' in data else data['compatibleVehicles']
        compat_rows, compat_labels, compat_errs = parse_vehicle_entries(compat_input)
        if compat_errs:
            return JsonResponse({'error': compat_errs[0]}, status=400)

    var_rows = None
    if 'variations' in data:
        var_rows, var_errs = parse_variations_payload(data.get('variations'), base_price=product.price)
        if var_errs:
            return JsonResponse({'error': var_errs[0]}, status=400)
        for vr in var_rows:
            if (
                Product.objects.filter(sku__iexact=vr['sku']).exclude(id=product.id).exists()
                or ProductVariation.objects.filter(sku__iexact=vr['sku']).exclude(product=product).exists()
            ):
                return JsonResponse({'error': f'Variation SKU "{vr["sku"]}" is already assigned to another item.'}, status=400)

    with transaction.atomic():
        product.save()
        apply_compatibilities_and_variations(
            product,
            compat_rows=compat_rows,
            compat_labels=compat_labels,
            variation_rows=var_rows,
        )

    product = Product.objects.select_related('category', 'subcategory', 'seller').prefetch_related('variations', 'vehicle_compatibilities').get(id=product.id)
    return JsonResponse({'success': True, 'product': serialize_product(product)})


@csrf_exempt
@require_http_methods(['POST'])
def admin_categories_view(request):
    _, err = _require_admin(request)
    if err:
        return err

    data = _json_body(request)
    name = (data.get('name') or '').strip()
    desc = (data.get('description') or '').strip()
    parent_id = (data.get('parentId') or '').strip() or None
    if not name:
        return JsonResponse({'error': 'Category name is required.'}, status=400)

    parent_cat = None
    if parent_id:
        parent_cat = Category.objects.filter(id=parent_id).first()
        if not parent_cat:
            return JsonResponse({'error': f'Parent category "{parent_id}" not found.'}, status=400)
        if parent_cat.parent_id:
            return JsonResponse({'error': 'Subcategories can only be nested one level under a top-level category.'}, status=400)

    base_slug = slugify(f'{parent_cat.id}-{name}' if parent_cat else name)[:55]
    cid = base_slug or f'cat-{random.randint(100, 999)}'
    cat, _ = Category.objects.update_or_create(
        id=cid,
        defaults={
            'name': name,
            'description': desc,
            'parent': parent_cat,
            'display_order': int(data.get('displayOrder') or 0),
            'is_active': bool(data.get('isActive', True)),
        },
    )
    return JsonResponse({'success': True, 'category': serialize_category(cat)}, status=201)


@csrf_exempt
@require_http_methods(['POST'])
def admin_reset_demo_view(request):
    _, err = _require_admin(request)
    if err:
        return err

    ensure_seeded(force_reset=True)
    return JsonResponse({'success': True})


@csrf_exempt
@require_http_methods(['GET', 'POST'])
def contact_view(request):
    if request.method == 'GET':
        _, err = _require_admin(request)
        if err:
            return err
        msgs = ContactMessage.objects.all()[:50]
        return JsonResponse({'messages': [serialize_contact_message(m) for m in msgs]})

    data = _json_body(request)
    name = (data.get('name') or '').strip()
    email = (data.get('email') or '').strip()
    phone = (data.get('phone') or '').strip()
    vehicle_info = (data.get('vehicleInfo') or '').strip()
    subject = (data.get('subject') or 'Product Fitment Inquiry').strip()
    message = (data.get('message') or '').strip()

    if not name or not email or '@' not in email or not message:
        return JsonResponse({
            'success': False,
            'error': 'Please provide your name, a valid email address, and your message.',
        }, status=400)

    msg = ContactMessage.objects.create(
        id=f'INQ-{random.randint(10000, 99999)}',
        name=name,
        email=email,
        phone=phone,
        vehicle_info=vehicle_info,
        subject=subject,
        message=message,
    )

    return JsonResponse({
        'success': True,
        'message': f'Thank you {name}! Your inquiry ({msg.id}) has been received by our fitment team.',
        'inquiry': serialize_contact_message(msg),
    }, status=201)
