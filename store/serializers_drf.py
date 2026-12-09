from rest_framework import serializers


class RiderCreateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=120)
    email = serializers.EmailField()
    password = serializers.CharField(min_length=6, write_only=True, required=False, allow_blank=True)
    phone = serializers.CharField(max_length=40, required=False, allow_blank=True, default='')
    vehicleType = serializers.ChoiceField(choices=['bike', 'car', 'van'], default='bike')
    vehiclePlate = serializers.CharField(max_length=40, required=False, allow_blank=True, default='')
    city = serializers.CharField(max_length=80, default='Lahore')
    isVerified = serializers.BooleanField(default=True)
    isAvailable = serializers.BooleanField(default=True)


class RiderUpdateSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=40, required=False, allow_blank=True)
    vehicleType = serializers.ChoiceField(choices=['bike', 'car', 'van'], required=False)
    vehiclePlate = serializers.CharField(max_length=40, required=False, allow_blank=True)
    city = serializers.CharField(max_length=80, required=False)
    isVerified = serializers.BooleanField(required=False)
    isAvailable = serializers.BooleanField(required=False)


class AssignDeliverySerializer(serializers.Serializer):
    orderId = serializers.CharField(max_length=32)
    sellerOrderId = serializers.CharField(max_length=40, required=False, allow_blank=True, allow_null=True)
    deliveryMode = serializers.ChoiceField(choices=['own_rider', 'third_party_courier'])
    riderId = serializers.CharField(max_length=80, required=False, allow_blank=True, allow_null=True)
    providerSlug = serializers.ChoiceField(
        choices=['tcs', 'leopards', 'trax', 'postex', 'manual'],
        required=False,
        default='manual',
    )
    courierName = serializers.CharField(max_length=100, required=False, allow_blank=True)
    trackingNumber = serializers.CharField(max_length=100, required=False, allow_blank=True)
    trackingUrl = serializers.URLField(max_length=500, required=False, allow_blank=True)
    destinationLat = serializers.FloatField(min_value=-90.0, max_value=90.0, required=False, allow_null=True)
    destinationLng = serializers.FloatField(min_value=-180.0, max_value=180.0, required=False, allow_null=True)
    destinationLabel = serializers.CharField(max_length=255, required=False, allow_blank=True)
    note = serializers.CharField(max_length=300, required=False, allow_blank=True, default='')

    def validate(self, attrs):
        mode = attrs.get('deliveryMode')
        if mode == 'own_rider' and not (attrs.get('riderId') or '').strip():
            raise serializers.ValidationError({'riderId': 'Please select a verified rider for Own Rider dispatch.'})
        if mode == 'third_party_courier':
            if not (attrs.get('trackingNumber') or '').strip():
                raise serializers.ValidationError({'trackingNumber': 'Tracking number is required for third-party courier dispatch.'})
        dlat = attrs.get('destinationLat')
        dlng = attrs.get('destinationLng')
        if (dlat is None) ^ (dlng is None):
            raise serializers.ValidationError('Both destinationLat and destinationLng must be provided together.')
        return attrs


class RiderLocationUpdateSerializer(serializers.Serializer):
    latitude = serializers.FloatField(min_value=-90.0, max_value=90.0)
    longitude = serializers.FloatField(min_value=-180.0, max_value=180.0)
    accuracyMeters = serializers.FloatField(min_value=0.0, max_value=50000.0, required=False, allow_null=True)
    speedMps = serializers.FloatField(min_value=0.0, max_value=120.0, required=False, allow_null=True)
    headingDeg = serializers.FloatField(min_value=0.0, max_value=360.0, required=False, allow_null=True)
    clientTimestamp = serializers.DateTimeField(required=False)
    sequence = serializers.IntegerField(min_value=0, required=False, default=0)
