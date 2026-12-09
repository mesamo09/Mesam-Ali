export type CategoryId = string;

export interface Category {
  id: CategoryId;
  name: string;
  description: string;
  parentId?: string | null;
  displayOrder?: number;
  isActive?: boolean;
  itemCount?: number | null;
  subcategories?: Category[];
}

export interface VehicleCompatibilityRow {
  id?: number;
  make: string;
  model: string;
  yearFrom?: number | null;
  yearTo?: number | null;
  isUniversal?: boolean;
  notes?: string;
}

export interface ProductVariation {
  id: string;
  sku: string;
  name: string;
  attributes: Record<string, string>;
  price: number;
  originalPrice?: number | null;
  stock: number;
  image?: string;
  isActive?: boolean;
}

export type SellerStatus = 'pending_approval' | 'approved' | 'suspended' | 'rejected';

export interface SellerProfile {
  id: string; // matches auth user ID or UUID
  storeName: string;
  storeSlug: string;
  storePhone: string;
  supportEmail: string;
  city: string;
  dispatchAddress: string;
  cnicNumber: string;
  bankName: string;
  bankAccountTitle: string;
  bankIban: string;
  status: SellerStatus;
  rejectionReason?: string;
  rating: number;
  totalCompletedOrders: number;
  createdAt: string;
}

export interface Product {
  id: string;
  sku?: string;
  name: string;
  brand?: string;
  category: CategoryId;
  categoryName?: string;
  subcategory?: string | null;
  subcategoryName?: string | null;
  price: number;
  originalPrice?: number | null;
  stock: number;
  image: string;
  images?: string[];
  rating: number;
  reviewCount: number;
  description: string;
  features: string[];
  specifications: Record<string, string>;
  compatibleVehicles?: string[];
  vehicleCompatibilities?: VehicleCompatibilityRow[];
  hasVariations?: boolean;
  variations?: ProductVariation[];
  isFeatured?: boolean;
  sellerId?: string;
  sellerName?: string;
  dispatchCity?: string;
  isApproved?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
  variation?: ProductVariation;
}

export type OrderStatus = 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';

export type SubOrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned';

export type EscrowStatus = 'held_escrow' | 'available_for_payout' | 'settled_paid' | 'refunded_cancelled';

export type PaymentStatus = 'Pending Verification' | 'Paid' | 'Failed' | 'Refunded';

export interface OrderItem {
  productId: string;
  productName: string;
  productImage: string;
  variationId?: string | null;
  variationName?: string | null;
  sku?: string;
  price: number;
  quantity: number;
  sellerId?: string;
  sellerName?: string;
  sellerOrderId?: string;
  commissionRate?: number; // 0.05
  commissionAmount?: number;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  notes?: string;
}

export type PaymentMethod = 
  | 'Cash on Delivery (COD)' 
  | 'Meezan Bank Transfer' 
  | 'JazzCash' 
  | 'Easypaisa' 
  | 'Debit / Credit Card';

export interface PaymentRecord {
  id: string;
  orderId: string;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  transactionReference?: string; // TRX ID or Bank Reference
  senderAccount?: string; // Sender phone or account
  notes?: string;
  submittedAt: string;
  verifiedAt?: string;
  verifiedBy?: string;
}

export interface SellerOrder {
  id: string; // e.g. ME-8492-S1
  parentOrderId: string;
  sellerId: string;
  sellerStoreName: string;
  dispatchCity: string;
  items: OrderItem[];
  subtotalAmount: number;
  shippingFee: number;
  commissionRate: number; // 0.05
  commissionAmount: number; // subtotal * 0.05
  sellerNetAmount: number; // (subtotal * 0.95) + shippingFee
  status: SubOrderStatus;
  courierName?: string; // TCS, Leopard, Trax, Call Courier, PostEx
  trackingNumber?: string;
  dispatchedAt?: string;
  deliveredAt?: string;
  escrowReleaseDate?: string; // deliveredAt + 7 days
  createdAt: string;
  updatedAt?: string;
}

export interface CommissionLedger {
  id: string;
  sellerOrderId: string;
  sellerId: string;
  sellerStoreName: string;
  subtotal: number;
  commissionRate: number; // 0.05
  platformFee: number; // 5%
  sellerPayoutAmount: number; // 95% + shipping
  status: EscrowStatus;
  availableAt?: string;
  settledAt?: string;
  payoutReference?: string;
  createdAt: string;
}

export interface SellerPayout {
  id: string;
  sellerId: string;
  sellerStoreName: string;
  amount: number;
  bankName: string;
  bankAccountTitle: string;
  bankIban: string;
  ibftReference: string; // 1Link or Bank Reference
  processedAt: string;
  notes?: string;
}

export type DeliveryMode = 'unassigned' | 'own_rider' | 'third_party_courier';

export type DeliveryAssignmentStatus =
  | 'assigned'
  | 'accepted'
  | 'picked_up'
  | 'in_transit'
  | 'arrived'
  | 'delivered'
  | 'cancelled'
  | 'reassigned';

export type CourierProviderSlug = 'tcs' | 'leopards' | 'trax' | 'postex' | 'manual';

export interface RiderProfile {
  id: string;
  userId: string;
  name: string;
  email?: string;
  phone: string;
  vehicleType: 'bike' | 'car' | 'van';
  vehiclePlate: string;
  city: string;
  isVerified: boolean;
  isAvailable: boolean;
  createdAt: string;
}

export interface RiderLocationPoint {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  speedMps: number | null;
  headingDeg: number | null;
  clientTimestamp: string;
  updatedAt: string;
  sequence: number;
}

export interface DeliveryHistoryEntry {
  id: number;
  status: string;
  actorRole: string;
  note: string;
  timestamp: string;
}

export interface CourierTrackingInfo {
  id: string;
  providerSlug: CourierProviderSlug;
  courierName: string;
  trackingNumber: string;
  trackingUrl: string;
  externalStatus: string;
  normalizedStatus: string;
  verifiedLat: number | null;
  verifiedLng: number | null;
  coordinatesVerified: boolean;
  estimatedArrival: string | null;
  lastSyncedAt: string | null;
  rawSummary?: Record<string, any>;
}

export interface DeliveryCustomerDetails {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode?: string;
  notes?: string;
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number;
  itemsSummary: { productName: string; quantity: number }[];
}

export interface DeliveryAssignment {
  id: string;
  orderId: string;
  sellerOrderId: string | null;
  deliveryMode: DeliveryMode;
  status: DeliveryAssignmentStatus;
  gpsSharingActive: boolean;
  isActiveForRider: boolean;
  rider: RiderProfile | null;
  currentLocation: RiderLocationPoint | null;
  destination: {
    lat: number | null;
    lng: number | null;
    label: string;
  };
  estimatedArrival: string | null;
  startedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  courierTracking: CourierTrackingInfo | null;
  history: DeliveryHistoryEntry[];
  customer: DeliveryCustomerDetails | null;
}

export interface CourierWebhookEventLog {
  id: string;
  providerSlug: string;
  externalEventId: string;
  trackingNumber: string;
  signatureValid: boolean;
  processingStatus: string;
  receivedAt: string;
}

export interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  totalAmount: number;
  shippingFee: number;
  discountAmount: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRecord?: PaymentRecord;
  shippingAddress: ShippingAddress;
  createdAt: string;
  statusHistory: {
    status: OrderStatus;
    timestamp: string;
    note: string;
  }[];
  trackingNumber?: string;
  estimatedDelivery?: string;
  sellerOrders?: SellerOrder[];
  deliveryAssignments?: DeliveryAssignment[];
}

export type UserRole = 'customer' | 'seller' | 'rider' | 'admin';

export interface CustomerUser {
  id: string;
  email: string;
  name: string;
  phone?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  isAdmin?: boolean;
  role?: UserRole;
  isSeller?: boolean;
  isRider?: boolean;
  sellerProfile?: SellerProfile;
  riderProfile?: RiderProfile | null;
  savedOrdersCount?: number;
}

export interface PakistanPaymentDetails {
  meezanBank: {
    bankName: string;
    accountTitle: string;
    accountNumber: string;
    iban: string;
    branch: string;
    instructions: string;
  };
  jazzCash: {
    accountTitle: string;
    mobileNumber: string;
    tillNumber?: string;
    instructions: string;
  };
  easypaisa: {
    accountTitle: string;
    mobileNumber: string;
    instructions: string;
  };
}
