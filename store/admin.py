from django.contrib import admin
from .models import (
    CustomerProfile,
    SellerProfile,
    Category,
    Product,
    Order,
    SellerOrder,
    OrderItem,
    PaymentRecord,
    CommissionLedger,
    SellerPayout,
    ContactMessage,
    RiderProfile,
    DeliveryAssignment,
    RiderCurrentLocation,
    DeliveryStatusHistory,
    CourierTracking,
    CourierWebhookEvent,
)


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'description')
    search_fields = ('id', 'name')


@admin.register(SellerProfile)
class SellerProfileAdmin(admin.ModelAdmin):
    list_display = ('id', 'store_name', 'city', 'status', 'rating', 'total_completed_orders')
    list_filter = ('status', 'city')
    search_fields = ('store_name', 'support_email', 'cnic_number')


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'category', 'price', 'stock', 'seller_name', 'is_featured', 'is_approved')
    list_filter = ('category', 'is_featured', 'is_approved')
    search_fields = ('name', 'description', 'seller_name')


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'customer_name', 'city', 'total_amount', 'payment_method', 'payment_status', 'status', 'created_at')
    list_filter = ('status', 'payment_status', 'payment_method')
    search_fields = ('id', 'customer_name', 'customer_email', 'tracking_number')


@admin.register(SellerOrder)
class SellerOrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'parent_order', 'seller_store_name', 'subtotal_amount', 'commission_amount', 'seller_net_amount', 'status')
    list_filter = ('status', 'dispatch_city')


@admin.register(PaymentRecord)
class PaymentRecordAdmin(admin.ModelAdmin):
    list_display = ('id', 'order', 'method', 'amount', 'status', 'transaction_reference', 'submitted_at')
    list_filter = ('status', 'method')


@admin.register(CommissionLedger)
class CommissionLedgerAdmin(admin.ModelAdmin):
    list_display = ('id', 'seller_order', 'seller_store_name', 'subtotal', 'platform_fee', 'seller_payout_amount', 'status')
    list_filter = ('status',)


@admin.register(SellerPayout)
class SellerPayoutAdmin(admin.ModelAdmin):
    list_display = ('id', 'seller_store_name', 'amount', 'bank_name', 'ibft_reference', 'processed_at')


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'email', 'subject', 'resolved', 'created_at')
    list_filter = ('resolved',)


@admin.register(RiderProfile)
class RiderProfileAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'vehicle_type', 'vehicle_plate', 'city', 'is_verified', 'is_available')
    list_filter = ('vehicle_type', 'city', 'is_verified', 'is_available')


@admin.register(DeliveryAssignment)
class DeliveryAssignmentAdmin(admin.ModelAdmin):
    list_display = ('id', 'order', 'seller_order', 'delivery_mode', 'rider', 'status', 'gps_sharing_active', 'updated_at')
    list_filter = ('delivery_mode', 'status', 'gps_sharing_active')


@admin.register(CourierTracking)
class CourierTrackingAdmin(admin.ModelAdmin):
    list_display = ('id', 'assignment', 'provider_slug', 'tracking_number', 'normalized_status', 'coordinates_verified', 'last_synced_at')
    list_filter = ('provider_slug', 'normalized_status', 'coordinates_verified')


@admin.register(CourierWebhookEvent)
class CourierWebhookEventAdmin(admin.ModelAdmin):
    list_display = ('id', 'provider_slug', 'external_event_id', 'tracking_number', 'signature_valid', 'processing_status', 'received_at')
    list_filter = ('provider_slug', 'signature_valid', 'processing_status')


admin.site.register(CustomerProfile)
admin.site.register(OrderItem)
admin.site.register(RiderCurrentLocation)
admin.site.register(DeliveryStatusHistory)
