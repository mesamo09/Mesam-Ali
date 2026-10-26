export type CategoryId = 
  | 'interior'
  | 'exterior'
  | 'cleaning'
  | 'safety'
  | 'electronics'
  | 'storage'
  | 'lighting'
  | 'car-care';

export interface Category {
  id: CategoryId;
  name: string;
  description: string;
  itemCount?: number;
}

export interface Product {
  id: string;
  name: string;
  category: CategoryId;
  price: number;
  originalPrice?: number;
  stock: number;
  image: string;
  rating: number;
  reviewCount: number;
  description: string;
  features: string[];
  specifications: Record<string, string>;
  compatibleVehicles?: string[];
  isFeatured?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus = 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';

export type PaymentStatus = 'Pending Verification' | 'Paid' | 'Failed' | 'Refunded';

export interface OrderItem {
  productId: string;
  productName: string;
  productImage: string;
  price: number;
  quantity: number;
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
}

export interface CustomerUser {
  id: string;
  email: string;
  name: string;
  phone?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  isAdmin?: boolean;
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
