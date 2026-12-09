from decimal import Decimal
from django.conf import settings
from django.db import models
from django.utils import timezone


class CustomerProfile(models.Model):
    ROLE_CHOICES = [
        ('customer', 'Customer'),
        ('seller', 'Seller'),
        ('rider', 'Delivery Rider'),
        ('admin', 'Administrator'),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='customer_profile',
    )
    phone = models.CharField(max_length=40, blank=True, default='')
    address = models.CharField(max_length=255, blank=True, default='')
    city = models.CharField(max_length=80, blank=True, default='')
    postal_code = models.CharField(max_length=20, blank=True, default='')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='customer')
    is_seller = models.BooleanField(default=False)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f'{self.user.get_full_name() or self.user.email} ({self.role})'


class AuthSession(models.Model):
    """Bearer session token store managed by Django backend."""
    token = models.CharField(max_length=128, primary_key=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='api_sessions',
    )
    created_at = models.DateTimeField(default=timezone.now)
    expires_at = models.DateTimeField()

    def is_expired(self) -> bool:
        return timezone.now() >= self.expires_at


class SellerProfile(models.Model):
    STATUS_CHOICES = [
        ('pending_approval', 'Pending Approval'),
        ('approved', 'Approved'),
        ('suspended', 'Suspended'),
        ('rejected', 'Rejected'),
    ]

    id = models.CharField(max_length=80, primary_key=True)
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='seller_profile',
    )
    store_name = models.CharField(max_length=120)
    store_slug = models.SlugField(max_length=140)
    store_phone = models.CharField(max_length=40)
    support_email = models.EmailField()
    city = models.CharField(max_length=80)
    dispatch_address = models.CharField(max_length=255)
    cnic_number = models.CharField(max_length=32)
    bank_name = models.CharField(max_length=120)
    bank_account_title = models.CharField(max_length=120)
    bank_iban = models.CharField(max_length=40)
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='pending_approval')
    rejection_reason = models.TextField(blank=True, default='')
    rating = models.FloatField(default=4.8)
    total_completed_orders = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self) -> str:
        return f'{self.store_name} ({self.city})'


class Category(models.Model):
    id = models.SlugField(max_length=60, primary_key=True)
    name = models.CharField(max_length=120, db_index=True)
    description = models.TextField(blank=True, default='')
    parent = models.ForeignKey(
        'self',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='subcategories',
    )
    display_order = models.PositiveIntegerField(default=0, db_index=True)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        verbose_name_plural = 'Categories'
        ordering = ['display_order', 'name']

    def __str__(self) -> str:
        return f'{self.parent.name} / {self.name}' if self.parent_id else self.name


class Product(models.Model):
    id = models.CharField(max_length=60, primary_key=True)
    sku = models.CharField(max_length=80, unique=True, null=True, blank=True, db_index=True)
    name = models.CharField(max_length=200, db_index=True)
    brand = models.CharField(max_length=100, blank=True, default='', db_index=True)
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name='products')
    subcategory = models.ForeignKey(
        Category,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='subcategory_products',
    )
    price = models.DecimalField(max_digits=10, decimal_places=2, db_index=True)
    original_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    stock = models.IntegerField(default=0, db_index=True)
    image = models.CharField(max_length=500, default='hero_automotive_cockpit.jpg')
    images = models.JSONField(default=list, blank=True)
    rating = models.FloatField(default=4.8, db_index=True)
    review_count = models.PositiveIntegerField(default=0)
    description = models.TextField()
    features = models.JSONField(default=list, blank=True)
    specifications = models.JSONField(default=dict, blank=True)
    compatible_vehicles = models.JSONField(default=list, blank=True)
    has_variations = models.BooleanField(default=False)
    is_featured = models.BooleanField(default=False, db_index=True)
    seller = models.ForeignKey(
        SellerProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='products',
    )
    seller_name = models.CharField(max_length=120, blank=True, default='Mesam Enterprises Direct')
    dispatch_city = models.CharField(max_length=80, blank=True, default='Lahore')
    is_approved = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(default=timezone.now, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-is_featured', 'id']
        indexes = [
            models.Index(fields=['category', 'is_approved', '-is_featured']),
            models.Index(fields=['subcategory', 'is_approved']),
            models.Index(fields=['seller', 'is_approved']),
        ]

    def __str__(self) -> str:
        return f'{self.name} (${self.price})'


class VehicleCompatibility(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='vehicle_compatibilities')
    make = models.CharField(max_length=80, blank=True, default='', db_index=True)
    model = models.CharField(max_length=100, blank=True, default='', db_index=True)
    year_from = models.PositiveSmallIntegerField(null=True, blank=True, db_index=True)
    year_to = models.PositiveSmallIntegerField(null=True, blank=True, db_index=True)
    is_universal = models.BooleanField(default=False, db_index=True)
    notes = models.CharField(max_length=160, blank=True, default='')

    class Meta:
        indexes = [
            models.Index(fields=['make', 'model']),
            models.Index(fields=['year_from', 'year_to']),
        ]

    def __str__(self) -> str:
        if self.is_universal:
            return f'{self.product_id}: Universal'
        years = (
            f' ({self.year_from}-{self.year_to})'
            if self.year_from and self.year_to
            else f' ({self.year_from}+)'
            if self.year_from
            else ''
        )
        return f'{self.product_id}: {self.make} {self.model}{years}'


class ProductVariation(models.Model):
    id = models.CharField(max_length=80, primary_key=True)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='variations')
    sku = models.CharField(max_length=80, unique=True, db_index=True)
    name = models.CharField(max_length=120)
    attributes = models.JSONField(default=dict, blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    original_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    stock = models.IntegerField(default=0)
    image = models.CharField(max_length=500, blank=True, default='')
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ['id']

    def __str__(self) -> str:
        return f'{self.product_id} [{self.sku}] {self.name}'


class Cart(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='cart',
    )
    updated_at = models.DateTimeField(auto_now=True)


class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    variation = models.ForeignKey(ProductVariation, on_delete=models.SET_NULL, null=True, blank=True)
    quantity = models.PositiveIntegerField(default=1)


class Order(models.Model):
    ORDER_STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Confirmed', 'Confirmed'),
        ('Processing', 'Processing'),
        ('Shipped', 'Shipped'),
        ('Delivered', 'Delivered'),
        ('Cancelled', 'Cancelled'),
    ]
    PAYMENT_STATUS_CHOICES = [
        ('Pending Verification', 'Pending Verification'),
        ('Paid', 'Paid'),
        ('Failed', 'Failed'),
        ('Refunded', 'Refunded'),
    ]

    id = models.CharField(max_length=32, primary_key=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='orders',
    )
    user_ref = models.CharField(max_length=100, default='guest')
    customer_name = models.CharField(max_length=120)
    customer_email = models.EmailField()
    customer_phone = models.CharField(max_length=40)
    shipping_address = models.CharField(max_length=255)
    city = models.CharField(max_length=80)
    postal_code = models.CharField(max_length=20, blank=True, default='')
    notes = models.TextField(blank=True, default='')

    total_amount = models.DecimalField(max_digits=12, decimal_places=2)
    shipping_fee = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))

    status = models.CharField(max_length=24, choices=ORDER_STATUS_CHOICES, default='Pending')
    payment_method = models.CharField(max_length=60)
    payment_status = models.CharField(max_length=32, choices=PAYMENT_STATUS_CHOICES, default='Pending Verification')
    tracking_number = models.CharField(max_length=80, blank=True, default='')
    estimated_delivery = models.CharField(max_length=32, blank=True, default='')
    status_history = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['-created_at']

    def __str__(self) -> str:
        return f'{self.id} — {self.customer_name} (${self.total_amount})'


class SellerOrder(models.Model):
    SUB_STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('shipped', 'Shipped'),
        ('delivered', 'Delivered'),
        ('cancelled', 'Cancelled'),
        ('returned', 'Returned'),
    ]

    id = models.CharField(max_length=40, primary_key=True)
    parent_order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='seller_orders')
    seller = models.ForeignKey(
        SellerProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='sub_orders',
    )
    seller_ref = models.CharField(max_length=80)
    seller_store_name = models.CharField(max_length=120)
    dispatch_city = models.CharField(max_length=80, default='Lahore')
    subtotal_amount = models.DecimalField(max_digits=12, decimal_places=2)
    shipping_fee = models.DecimalField(max_digits=10, decimal_places=2)
    commission_rate = models.DecimalField(max_digits=5, decimal_places=3, default=Decimal('0.050'))
    commission_amount = models.DecimalField(max_digits=10, decimal_places=2)
    seller_net_amount = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=24, choices=SUB_STATUS_CHOICES, default='pending')
    courier_name = models.CharField(max_length=80, blank=True, default='')
    tracking_number = models.CharField(max_length=80, blank=True, default='')
    dispatched_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    escrow_release_date = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    seller_order = models.ForeignKey(
        SellerOrder,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='items',
    )
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True, blank=True)
    product_ref = models.CharField(max_length=60)
    product_name = models.CharField(max_length=200)
    product_image = models.CharField(max_length=500, default='hero_automotive_cockpit.jpg')
    variation_ref = models.CharField(max_length=80, blank=True, default='')
    variation_name = models.CharField(max_length=120, blank=True, default='')
    sku = models.CharField(max_length=80, blank=True, default='')
    price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField(default=1)
    seller_ref = models.CharField(max_length=80, blank=True, default='')
    seller_name = models.CharField(max_length=120, blank=True, default='')
    commission_rate = models.DecimalField(max_digits=5, decimal_places=3, default=Decimal('0.050'))
    commission_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))


class PaymentRecord(models.Model):
    id = models.CharField(max_length=60, primary_key=True)
    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name='payment_record')
    method = models.CharField(max_length=60)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=32, default='Pending Verification')
    transaction_reference = models.CharField(max_length=120, blank=True, default='')
    sender_account = models.CharField(max_length=80, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    submitted_at = models.DateTimeField(default=timezone.now)
    verified_at = models.DateTimeField(null=True, blank=True)
    verified_by = models.CharField(max_length=120, blank=True, default='')


class CommissionLedger(models.Model):
    ESCROW_STATUS_CHOICES = [
        ('held_escrow', 'Held in Escrow (7-Day Return Window)'),
        ('available_for_payout', 'Available for Payout'),
        ('settled_paid', 'Settled / Paid'),
        ('refunded_cancelled', 'Refunded / Cancelled'),
    ]

    id = models.CharField(max_length=60, primary_key=True)
    seller_order = models.ForeignKey(SellerOrder, on_delete=models.CASCADE, related_name='ledgers')
    seller_ref = models.CharField(max_length=80)
    seller_store_name = models.CharField(max_length=120)
    subtotal = models.DecimalField(max_digits=12, decimal_places=2)
    commission_rate = models.DecimalField(max_digits=5, decimal_places=3, default=Decimal('0.050'))
    platform_fee = models.DecimalField(max_digits=10, decimal_places=2)
    seller_payout_amount = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=32, choices=ESCROW_STATUS_CHOICES, default='held_escrow')
    available_at = models.DateTimeField(null=True, blank=True)
    settled_at = models.DateTimeField(null=True, blank=True)
    payout_reference = models.CharField(max_length=120, blank=True, default='')
    created_at = models.DateTimeField(default=timezone.now)


class SellerPayout(models.Model):
    id = models.CharField(max_length=60, primary_key=True)
    seller_ref = models.CharField(max_length=80)
    seller_store_name = models.CharField(max_length=120)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    bank_name = models.CharField(max_length=120)
    bank_account_title = models.CharField(max_length=120)
    bank_iban = models.CharField(max_length=40)
    ibft_reference = models.CharField(max_length=120)
    processed_at = models.DateTimeField(default=timezone.now)
    notes = models.TextField(blank=True, default='')


class ContactMessage(models.Model):
    id = models.CharField(max_length=60, primary_key=True)
    name = models.CharField(max_length=120)
    email = models.EmailField()
    phone = models.CharField(max_length=40, blank=True, default='')
    vehicle_info = models.CharField(max_length=120, blank=True, default='')
    subject = models.CharField(max_length=160)
    message = models.TextField()
    created_at = models.DateTimeField(default=timezone.now)
    resolved = models.BooleanField(default=False)

    class Meta:
        ordering = ['-created_at']


class RiderProfile(models.Model):
    VEHICLE_CHOICES = [
        ('bike', 'Motorcycle'),
        ('car', 'Sedan / Car'),
        ('van', 'Delivery Van'),
    ]

    id = models.CharField(max_length=80, primary_key=True)
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='rider_profile',
    )
    phone = models.CharField(max_length=40, blank=True, default='')
    vehicle_type = models.CharField(max_length=32, choices=VEHICLE_CHOICES, default='bike')
    vehicle_plate = models.CharField(max_length=40, blank=True, default='')
    city = models.CharField(max_length=80, default='Lahore')
    is_verified = models.BooleanField(default=True)
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self) -> str:
        return f'{self.user.get_full_name() or self.user.email} ({self.vehicle_type} · {self.city})'


class DeliveryAssignment(models.Model):
    DELIVERY_MODE_CHOICES = [
        ('unassigned', 'Unassigned'),
        ('own_rider', 'Own Rider'),
        ('third_party_courier', 'Third-Party Courier'),
    ]
    STATUS_CHOICES = [
        ('assigned', 'Assigned'),
        ('accepted', 'Accepted'),
        ('picked_up', 'Picked Up'),
        ('in_transit', 'In Transit'),
        ('arrived', 'Arrived at Destination'),
        ('delivered', 'Delivered'),
        ('cancelled', 'Cancelled'),
        ('reassigned', 'Reassigned'),
    ]

    id = models.CharField(max_length=60, primary_key=True)
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='delivery_assignments')
    seller_order = models.ForeignKey(
        SellerOrder,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='delivery_assignments',
    )
    delivery_mode = models.CharField(max_length=32, choices=DELIVERY_MODE_CHOICES, default='unassigned')
    rider = models.ForeignKey(
        RiderProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assignments',
    )
    assigned_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_deliveries',
    )
    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default='assigned')
    gps_sharing_active = models.BooleanField(default=False)
    destination_lat = models.FloatField(null=True, blank=True)
    destination_lng = models.FloatField(null=True, blank=True)
    destination_label = models.CharField(max_length=255, blank=True, default='')
    estimated_arrival = models.DateTimeField(null=True, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def is_active_for_rider(self) -> bool:
        return (
            self.delivery_mode == 'own_rider'
            and self.rider_id is not None
            and self.status in {'assigned', 'accepted', 'picked_up', 'in_transit', 'arrived'}
        )

    def __str__(self) -> str:
        return f'{self.id} ({self.delivery_mode} · {self.status})'


class RiderCurrentLocation(models.Model):
    """Stores strictly the latest validated GPS point for an active delivery assignment."""
    assignment = models.OneToOneField(
        DeliveryAssignment,
        on_delete=models.CASCADE,
        primary_key=True,
        related_name='current_location',
    )
    rider = models.ForeignKey(
        RiderProfile,
        on_delete=models.CASCADE,
        related_name='latest_locations',
    )
    latitude = models.FloatField()
    longitude = models.FloatField()
    accuracy_meters = models.FloatField(null=True, blank=True)
    speed_mps = models.FloatField(null=True, blank=True)
    heading_deg = models.FloatField(null=True, blank=True)
    client_timestamp = models.DateTimeField()
    updated_at = models.DateTimeField(auto_now=True)
    last_sequence = models.PositiveBigIntegerField(default=0)

    def __str__(self) -> str:
        return f'{self.assignment_id} @ ({self.latitude:.5f}, {self.longitude:.5f})'


class DeliveryStatusHistory(models.Model):
    assignment = models.ForeignKey(
        DeliveryAssignment,
        on_delete=models.CASCADE,
        related_name='history_entries',
    )
    status = models.CharField(max_length=32)
    actor_role = models.CharField(max_length=24, default='system')
    actor_id = models.CharField(max_length=120, blank=True, default='')
    note = models.TextField(blank=True, default='')
    timestamp = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['timestamp']


class CourierTracking(models.Model):
    PROVIDER_CHOICES = [
        ('tcs', 'TCS Express'),
        ('leopards', 'Leopards Courier'),
        ('trax', 'Trax Logistics'),
        ('postex', 'PostEx'),
        ('manual', 'Manual / Other Courier'),
    ]

    id = models.CharField(max_length=60, primary_key=True)
    assignment = models.OneToOneField(
        DeliveryAssignment,
        on_delete=models.CASCADE,
        related_name='courier_tracking',
    )
    provider_slug = models.CharField(max_length=32, choices=PROVIDER_CHOICES, default='manual')
    courier_name = models.CharField(max_length=100)
    tracking_number = models.CharField(max_length=100, db_index=True)
    tracking_url = models.URLField(max_length=500, blank=True, default='')
    external_status = models.CharField(max_length=120, blank=True, default='')
    normalized_status = models.CharField(max_length=32, default='assigned')
    verified_lat = models.FloatField(null=True, blank=True)
    verified_lng = models.FloatField(null=True, blank=True)
    coordinates_verified = models.BooleanField(default=False)
    estimated_arrival = models.DateTimeField(null=True, blank=True)
    last_synced_at = models.DateTimeField(null=True, blank=True)
    raw_summary = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f'{self.courier_name}: {self.tracking_number}'


class CourierWebhookEvent(models.Model):
    PROCESSING_CHOICES = [
        ('processed', 'Processed'),
        ('ignored_duplicate', 'Ignored Duplicate'),
        ('rejected_invalid_signature', 'Rejected Invalid Signature'),
        ('rejected_unknown_tracking', 'Rejected Unknown Tracking'),
    ]

    id = models.CharField(max_length=80, primary_key=True)
    provider_slug = models.CharField(max_length=32, db_index=True)
    external_event_id = models.CharField(max_length=140)
    tracking_number = models.CharField(max_length=100, blank=True, default='')
    signature_valid = models.BooleanField(default=False)
    payload_hash = models.CharField(max_length=64)
    processing_status = models.CharField(max_length=40, choices=PROCESSING_CHOICES, default='processed')
    raw_payload = models.JSONField(default=dict, blank=True)
    received_at = models.DateTimeField(default=timezone.now)

    class Meta:
        unique_together = ('provider_slug', 'external_event_id')
        ordering = ['-received_at']

