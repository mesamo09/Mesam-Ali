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
  compatibleVehicles?: string[]; // e.g. ["Universal", "Toyota Civic", etc.]
  isFeatured?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus = 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';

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

export type PaymentMethod = 'Cash on Delivery (COD)' | 'Debit / Credit Card' | 'Direct Bank / Digital Transfer';

export interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  totalAmount: number;
  shippingFee: number;
  discountAmount: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: 'Pending' | 'Paid';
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
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  savedOrdersCount: number;
}
