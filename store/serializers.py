from django.contrib.auth.models import User
from .models import (
    Category,
    SellerProfile,
    Product,
    ProductVariation,
    VehicleCompatibility,
    Order,
    SellerOrder,
    OrderItem,
    PaymentRecord,
    CommissionLedger,
    SellerPayout,
    ContactMessage,
    RiderProfile,
    DeliveryAssignment,
    CourierTracking,
    CourierWebhookEvent,
    DeliveryStatusHistory,
)
from .auth_utils import (
    get_or_create_customer_profile,
    get_user_rider_profile,
    get_user_seller_profile,
)


def serialize_seller(seller: SellerProfile, include_sensitive: bool = False) -> dict:
    data = {
        'id': seller.id,
        'storeName': seller.store_name,
        'storeSlug': seller.store_slug,
        'storePhone': seller.store_phone if include_sensitive else '',
        'supportEmail': seller.support_email if include_sensitive else '',
        'city': seller.city,
        'dispatchAddress': seller.dispatch_address if include_sensitive else seller.city,
        'cnicNumber': seller.cnic_number if include_sensitive else '***-*******-*',
        'bankName': seller.bank_name if include_sensitive else '',
        'bankAccountTitle': seller.bank_account_title if include_sensitive else '',
        'bankIban': seller.bank_iban if include_sensitive else '',
        'status': seller.status,
        'rejectionReason': seller.rejection_reason or '',
        'rating': float(seller.rating),
        'totalCompletedOrders': seller.total_completed_orders,
        'createdAt': seller.created_at.isoformat(),
    }
    return data


def serialize_category(
    cat: Category,
    include_subcategories: bool = True,
    counts_map: dict | None = None,
) -> dict:
    subcats = list(cat.subcategories.all()) if include_subcategories and not cat.parent_id else []
    own_count = (counts_map or {}).get(cat.id, 0)
    total_count = own_count
    serialized_subs = []
    for sub in subcats:
        sub_count = (counts_map or {}).get(sub.id, 0)
        total_count += sub_count
        serialized_subs.append({
            'id': sub.id,
            'name': sub.name,
            'description': sub.description,
            'parentId': cat.id,
            'displayOrder': sub.display_order,
            'isActive': sub.is_active,
            'itemCount': sub_count,
            'subcategories': [],
        })

    data = {
        'id': cat.id,
        'name': cat.name,
        'description': cat.description,
        'parentId': cat.parent_id,
        'displayOrder': cat.display_order,
        'isActive': cat.is_active,
        'itemCount': total_count if counts_map is not None else None,
    }
    if include_subcategories:
        data['subcategories'] = serialized_subs
    return data


def serialize_vehicle_compatibility(vc: VehicleCompatibility) -> dict:
    return {
        'id': vc.id,
        'make': vc.make,
        'model': vc.model,
        'yearFrom': vc.year_from,
        'yearTo': vc.year_to,
        'isUniversal': vc.is_universal,
        'notes': vc.notes,
    }


def serialize_product_variation(pv: ProductVariation) -> dict:
    return {
        'id': pv.id,
        'sku': pv.sku,
        'name': pv.name,
        'attributes': dict(pv.attributes or {}),
        'price': float(pv.price),
        'originalPrice': float(pv.original_price) if pv.original_price is not None else None,
        'stock': pv.stock,
        'image': pv.image or '',
        'isActive': pv.is_active,
    }


def serialize_product(p: Product) -> dict:
    variations = [serialize_product_variation(v) for v in p.variations.all() if v.is_active]
    compat_records = [serialize_vehicle_compatibility(vc) for vc in p.vehicle_compatibilities.all()]
    images_list = [img for img in (p.images or []) if isinstance(img, str) and img.strip()]
    if p.image and p.image not in images_list:
        images_list = [p.image, *images_list]

    return {
        'id': p.id,
        'sku': p.sku or '',
        'name': p.name,
        'brand': p.brand or '',
        'category': p.category_id,
        'categoryName': p.category.name if p.category else p.category_id,
        'subcategory': p.subcategory_id,
        'subcategoryName': p.subcategory.name if p.subcategory else None,
        'price': float(p.price),
        'originalPrice': float(p.original_price) if p.original_price is not None else None,
        'stock': p.stock,
        'image': p.image,
        'images': images_list,
        'rating': float(p.rating),
        'reviewCount': p.review_count,
        'description': p.description,
        'features': list(p.features or []),
        'specifications': dict(p.specifications or {}),
        'compatibleVehicles': list(p.compatible_vehicles or []),
        'vehicleCompatibilities': compat_records,
        'hasVariations': bool(p.has_variations or len(variations) > 0),
        'variations': variations,
        'isFeatured': p.is_featured,
        'sellerId': p.seller_id or 'seller-mesam-direct',
        'sellerName': p.seller_name or (p.seller.store_name if p.seller else 'Mesam Enterprises Direct'),
        'dispatchCity': p.dispatch_city or (p.seller.city if p.seller else 'Lahore'),
        'isApproved': p.is_approved,
    }


def serialize_order_item(item: OrderItem) -> dict:
    return {
        'productId': item.product_ref,
        'productName': item.product_name,
        'productImage': item.product_image,
        'variationId': item.variation_ref or None,
        'variationName': item.variation_name or None,
        'sku': item.sku or '',
        'price': float(item.price),
        'quantity': item.quantity,
        'sellerId': item.seller_ref,
        'sellerName': item.seller_name,
        'sellerOrderId': item.seller_order_id or '',
        'commissionRate': float(item.commission_rate),
        'commissionAmount': float(item.commission_amount),
    }


def serialize_seller_order(so: SellerOrder) -> dict:
    return {
        'id': so.id,
        'parentOrderId': so.parent_order_id,
        'sellerId': so.seller_ref,
        'sellerStoreName': so.seller_store_name,
        'dispatchCity': so.dispatch_city,
        'items': [serialize_order_item(i) for i in so.items.all()],
        'subtotalAmount': float(so.subtotal_amount),
        'shippingFee': float(so.shipping_fee),
        'commissionRate': float(so.commission_rate),
        'commissionAmount': float(so.commission_amount),
        'sellerNetAmount': float(so.seller_net_amount),
        'status': so.status,
        'courierName': so.courier_name or '',
        'trackingNumber': so.tracking_number or '',
        'dispatchedAt': so.dispatched_at.isoformat() if so.dispatched_at else None,
        'deliveredAt': so.delivered_at.isoformat() if so.delivered_at else None,
        'escrowReleaseDate': so.escrow_release_date.isoformat() if so.escrow_release_date else None,
        'createdAt': so.created_at.isoformat(),
        'updatedAt': so.updated_at.isoformat() if so.updated_at else None,
    }


def serialize_payment_record(pr: PaymentRecord) -> dict:
    return {
        'id': pr.id,
        'orderId': pr.order_id,
        'method': pr.method,
        'amount': float(pr.amount),
        'status': pr.status,
        'transactionReference': pr.transaction_reference or '',
        'senderAccount': pr.sender_account or '',
        'notes': pr.notes or '',
        'submittedAt': pr.submitted_at.isoformat(),
        'verifiedAt': pr.verified_at.isoformat() if pr.verified_at else None,
        'verifiedBy': pr.verified_by or None,
    }


def serialize_rider_profile(rider: RiderProfile, include_email: bool = False) -> dict:
    user = rider.user
    return {
        'id': rider.id,
        'userId': str(user.id) if user else '',
        'name': (user.get_full_name() or user.username) if user else 'Mesam Rider',
        'email': user.email if (user and include_email) else '',
        'phone': rider.phone,
        'vehicleType': rider.vehicle_type,
        'vehiclePlate': rider.vehicle_plate,
        'city': rider.city,
        'isVerified': rider.is_verified,
        'isAvailable': rider.is_available,
        'createdAt': rider.created_at.isoformat(),
    }


def serialize_delivery_history(entry: DeliveryStatusHistory) -> dict:
    return {
        'id': entry.id,
        'status': entry.status,
        'actorRole': entry.actor_role,
        'note': entry.note,
        'timestamp': entry.timestamp.isoformat(),
    }


def serialize_courier_tracking(ct: CourierTracking) -> dict:
    has_coords = bool(ct.coordinates_verified and ct.verified_lat is not None and ct.verified_lng is not None)
    return {
        'id': ct.id,
        'providerSlug': ct.provider_slug,
        'courierName': ct.courier_name,
        'trackingNumber': ct.tracking_number,
        'trackingUrl': ct.tracking_url or '',
        'externalStatus': ct.external_status or '',
        'normalizedStatus': ct.normalized_status,
        'verifiedLat': float(ct.verified_lat) if has_coords else None,
        'verifiedLng': float(ct.verified_lng) if has_coords else None,
        'coordinatesVerified': has_coords,
        'estimatedArrival': ct.estimated_arrival.isoformat() if ct.estimated_arrival else None,
        'lastSyncedAt': ct.last_synced_at.isoformat() if ct.last_synced_at else None,
        'rawSummary': dict(ct.raw_summary or {}),
    }


def serialize_delivery_assignment(da: DeliveryAssignment, include_customer_details: bool = False) -> dict:
    loc = getattr(da, 'current_location', None)
    ct = getattr(da, 'courier_tracking', None)
    show_live_loc = bool(loc and da.gps_sharing_active and da.is_active_for_rider())
    has_dest = da.destination_lat is not None and da.destination_lng is not None

    payload = {
        'id': da.id,
        'orderId': da.order_id,
        'sellerOrderId': da.seller_order_id or None,
        'deliveryMode': da.delivery_mode,
        'status': da.status,
        'gpsSharingActive': da.gps_sharing_active,
        'isActiveForRider': da.is_active_for_rider(),
        'rider': serialize_rider_profile(da.rider, include_email=include_customer_details) if da.rider else None,
        'currentLocation': (
            {
                'latitude': float(loc.latitude),
                'longitude': float(loc.longitude),
                'accuracyMeters': float(loc.accuracy_meters) if loc.accuracy_meters is not None else None,
                'speedMps': float(loc.speed_mps) if loc.speed_mps is not None else None,
                'headingDeg': float(loc.heading_deg) if loc.heading_deg is not None else None,
                'clientTimestamp': loc.client_timestamp.isoformat(),
                'updatedAt': loc.updated_at.isoformat(),
                'sequence': loc.last_sequence,
            }
            if show_live_loc
            else None
        ),
        'destination': {
            'lat': float(da.destination_lat) if has_dest else None,
            'lng': float(da.destination_lng) if has_dest else None,
            'label': da.destination_label or f'{da.order.city}',
        },
        'estimatedArrival': da.estimated_arrival.isoformat() if da.estimated_arrival else None,
        'startedAt': da.started_at.isoformat() if da.started_at else None,
        'completedAt': da.completed_at.isoformat() if da.completed_at else None,
        'cancelledAt': da.cancelled_at.isoformat() if da.cancelled_at else None,
        'createdAt': da.created_at.isoformat(),
        'updatedAt': da.updated_at.isoformat(),
        'courierTracking': serialize_courier_tracking(ct) if ct else None,
        'history': [serialize_delivery_history(h) for h in da.history_entries.all()],
        'customer': None,
    }

    if include_customer_details and da.order:
        payload['customer'] = {
            'fullName': da.order.customer_name,
            'phone': da.order.customer_phone,
            'address': da.order.shipping_address,
            'city': da.order.city,
            'postalCode': da.order.postal_code,
            'notes': da.order.notes,
            'paymentMethod': da.order.payment_method,
            'paymentStatus': da.order.payment_status,
            'totalAmount': float(da.order.total_amount),
            'itemsSummary': [
                {'productName': i.product_name, 'quantity': i.quantity}
                for i in da.order.items.all()
            ],
        }

    return payload


def serialize_webhook_event(evt: CourierWebhookEvent) -> dict:
    return {
        'id': evt.id,
        'providerSlug': evt.provider_slug,
        'externalEventId': evt.external_event_id,
        'trackingNumber': evt.tracking_number,
        'signatureValid': evt.signature_valid,
        'processingStatus': evt.processing_status,
        'receivedAt': evt.received_at.isoformat(),
    }


def serialize_order(order: Order) -> dict:
    pr = getattr(order, 'payment_record', None)
    return {
        'id': order.id,
        'userId': str(order.user_id) if order.user_id else order.user_ref,
        'items': [serialize_order_item(i) for i in order.items.all()],
        'totalAmount': float(order.total_amount),
        'shippingFee': float(order.shipping_fee),
        'discountAmount': float(order.discount_amount),
        'status': order.status,
        'paymentMethod': order.payment_method,
        'paymentStatus': order.payment_status,
        'paymentRecord': serialize_payment_record(pr) if pr else None,
        'shippingAddress': {
            'fullName': order.customer_name,
            'email': order.customer_email,
            'phone': order.customer_phone,
            'address': order.shipping_address,
            'city': order.city,
            'postalCode': order.postal_code,
            'notes': order.notes,
        },
        'createdAt': order.created_at.isoformat(),
        'statusHistory': list(order.status_history or []),
        'trackingNumber': order.tracking_number or '',
        'estimatedDelivery': order.estimated_delivery or '',
        'sellerOrders': [serialize_seller_order(so) for so in order.seller_orders.all()],
        'deliveryAssignments': [
            serialize_delivery_assignment(da, include_customer_details=False)
            for da in order.delivery_assignments.all()
        ],
    }


def serialize_commission_ledger(cl: CommissionLedger) -> dict:
    return {
        'id': cl.id,
        'sellerOrderId': cl.seller_order_id,
        'sellerId': cl.seller_ref,
        'sellerStoreName': cl.seller_store_name,
        'subtotal': float(cl.subtotal),
        'commissionRate': float(cl.commission_rate),
        'platformFee': float(cl.platform_fee),
        'sellerPayoutAmount': float(cl.seller_payout_amount),
        'status': cl.status,
        'availableAt': cl.available_at.isoformat() if cl.available_at else None,
        'settledAt': cl.settled_at.isoformat() if cl.settled_at else None,
        'payoutReference': cl.payout_reference or None,
        'createdAt': cl.created_at.isoformat(),
    }


def serialize_seller_payout(sp: SellerPayout) -> dict:
    return {
        'id': sp.id,
        'sellerId': sp.seller_ref,
        'sellerStoreName': sp.seller_store_name,
        'amount': float(sp.amount),
        'bankName': sp.bank_name,
        'bankAccountTitle': sp.bank_account_title,
        'bankIban': sp.bank_iban,
        'ibftReference': sp.ibft_reference,
        'processedAt': sp.processed_at.isoformat(),
        'notes': sp.notes or '',
    }


def serialize_user(user: User) -> dict:
    profile = get_or_create_customer_profile(user)
    seller_profile = get_user_seller_profile(user)
    rider_profile = get_user_rider_profile(user)
    is_admin = bool(user.is_staff or user.is_superuser or profile.role == 'admin')
    is_rider = bool(rider_profile or profile.role == 'rider')
    if is_admin:
        role = 'admin'
    elif is_rider:
        role = 'rider'
    elif seller_profile or profile.is_seller or profile.role == 'seller':
        role = 'seller'
    else:
        role = 'customer'

    return {
        'id': str(user.id),
        'email': user.email,
        'name': user.get_full_name() or user.username or user.email.split('@')[0],
        'phone': profile.phone,
        'address': profile.address,
        'city': profile.city,
        'postalCode': profile.postal_code,
        'isAdmin': is_admin,
        'role': role,
        'isSeller': bool(seller_profile or profile.is_seller),
        'isRider': is_rider,
        'sellerProfile': serialize_seller(seller_profile, include_sensitive=True) if seller_profile else None,
        'riderProfile': serialize_rider_profile(rider_profile, include_email=True) if rider_profile else None,
        'savedOrdersCount': Order.objects.filter(user=user).count(),
    }


def serialize_contact_message(msg: ContactMessage) -> dict:
    return {
        'id': msg.id,
        'name': msg.name,
        'email': msg.email,
        'phone': msg.phone,
        'vehicleInfo': msg.vehicle_info,
        'subject': msg.subject,
        'message': msg.message,
        'createdAt': msg.created_at.isoformat(),
        'resolved': msg.resolved,
    }
