import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  Product, 
  Category, 
  CartItem, 
  Order, 
  OrderStatus, 
  PaymentStatus,
  CustomerUser, 
  ShippingAddress, 
  PaymentMethod, 
  PaymentRecord,
  CategoryId,
  SellerProfile,
  SellerOrder,
  CommissionLedger,
  SellerPayout,
  SubOrderStatus,
  UserRole
} from '../types';
import { 
  CATEGORIES, 
  INITIAL_PRODUCTS, 
  INITIAL_ORDERS, 
  INITIAL_USER,
  INITIAL_SELLERS,
  INITIAL_COMMISSION_LEDGERS,
  INITIAL_SELLER_PAYOUTS
} from '../data/initialData';
import { resolveImage } from '../assets/images';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface VehicleSelection {
  make: string;
  model: string;
  year: string;
}

interface AuthResponse {
  success: boolean;
  message?: string;
  error?: string;
}

interface StoreContextType {
  products: Product[];
  categories: Category[];
  cart: CartItem[];
  orders: Order[];
  currentUser: CustomerUser | null;
  isAdminMode: boolean;
  selectedVehicle: VehicleSelection | null;
  activeTab: 'store' | 'catalog' | 'tracking' | 'account' | 'admin' | 'seller-portal';
  searchQuery: string;
  selectedCategory: CategoryId | 'all';
  selectedProductModal: Product | null;
  isCartDrawerOpen: boolean;
  isCheckoutModalOpen: boolean;
  isAuthModalOpen: boolean;
  isSellerModalOpen: boolean;
  activeTrackingOrderId: string | null;
  cartTotal: number;
  cartItemCount: number;
  isSupabaseActive: boolean;

  // Multi-vendor state
  sellers: SellerProfile[];
  sellerOrders: SellerOrder[];
  commissionLedgers: CommissionLedger[];
  sellerPayouts: SellerPayout[];
  currentSellerProfile: SellerProfile | null;

  // Setters & Navigation
  setActiveTab: (tab: 'store' | 'catalog' | 'tracking' | 'account' | 'admin' | 'seller-portal') => void;
  setIsAdminMode: (isAdmin: boolean) => void;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (cat: CategoryId | 'all') => void;
  setSelectedVehicle: (vehicle: VehicleSelection | null) => void;
  setSelectedProductModal: (prod: Product | null) => void;
  setIsCartDrawerOpen: (open: boolean) => void;
  setIsCheckoutModalOpen: (open: boolean) => void;
  setIsAuthModalOpen: (open: boolean) => void;
  setIsSellerModalOpen: (open: boolean) => void;
  setActiveTrackingOrderId: (id: string | null) => void;

  // Authentication & Roles
  signIn: (email: string, password: string) => Promise<AuthResponse>;
  signUp: (email: string, password: string, fullName: string, phone?: string) => Promise<AuthResponse>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<AuthResponse>;
  updateUserProfile: (updated: Partial<CustomerUser>) => Promise<void>;
  switchUserRole: (role: UserRole) => void;

  // Multi-vendor seller actions
  applyForSeller: (data: Omit<SellerProfile, 'id' | 'status' | 'rating' | 'totalCompletedOrders' | 'createdAt'>) => Promise<{ success: boolean; message: string }>;
  updateSubOrderStatus: (subOrderId: string, status: SubOrderStatus, courierName?: string, trackingNumber?: string) => Promise<{ success: boolean; message: string }>;
  
  // Platform admin marketplace actions
  approveSellerKYC: (sellerId: string) => Promise<{ success: boolean }>;
  rejectSellerKYC: (sellerId: string, reason: string) => Promise<{ success: boolean }>;
  recordSellerPayout: (sellerId: string, amount: number, ibftReference: string, notes?: string) => Promise<{ success: boolean }>;
  matureEscrowLedgers: () => void;

  // Cart operations
  addToCart: (product: Product, quantity?: number) => { success: boolean; message?: string };
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;

  // Checkout & Orders
  placeOrder: (
    address: ShippingAddress, 
    paymentMethod: PaymentMethod, 
    promoDiscount?: number, 
    paymentDetails?: { transactionReference?: string; senderAccount?: string; notes?: string }
  ) => Promise<Order>;
  
  submitPaymentProof: (orderId: string, transactionReference: string, senderAccount?: string, notes?: string) => Promise<{ success: boolean; message: string }>;
  verifyPaymentRecord: (orderId: string, isApproved: boolean, adminNotes?: string) => Promise<{ success: boolean }>;
  updateOrderStatus: (orderId: string, newStatus: OrderStatus, note?: string) => void;

  // Admin Product & Inventory Operations
  addProduct: (newProduct: Omit<Product, 'id'>) => void;
  editProduct: (productId: string, updatedFields: Partial<Product>) => void;
  deleteProduct: (productId: string) => void;
  updateInventoryStock: (productId: string, newStock: number, newPrice?: number) => void;
  addCategory: (name: string, description: string) => void;

  // Reset demo data
  resetAllDemoData: () => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isSupabaseActive = isSupabaseConfigured;

  // Products
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('mesam_products');
    if (saved) {
      try { 
        const parsed: Product[] = JSON.parse(saved);
        return parsed.map(p => ({
          ...p,
          image: resolveImage(p.image)
        }));
      } catch (e) { 
        console.error(e); 
      }
    }
    return INITIAL_PRODUCTS;
  });

  // Categories
  const [categories, setCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem('mesam_categories');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return CATEGORIES;
  });

  // Cart
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('mesam_cart');
    if (saved) {
      try { 
        const parsed: CartItem[] = JSON.parse(saved);
        return parsed.map(item => ({
          ...item,
          product: {
            ...item.product,
            image: resolveImage(item.product.image)
          }
        }));
      } catch (e) { 
        console.error(e); 
      }
    }
    return [];
  });

  // Orders
  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('mesam_orders');
    if (saved) {
      try { 
        const parsed: Order[] = JSON.parse(saved);
        return parsed.map(order => ({
          ...order,
          items: order.items.map(i => ({
            ...i,
            productImage: resolveImage(i.productImage)
          }))
        }));
      } catch (e) { 
        console.error(e); 
      }
    }
    return INITIAL_ORDERS;
  });

  // Customer User Profile
  const [currentUser, setCurrentUser] = useState<CustomerUser | null>(() => {
    const saved = localStorage.getItem('mesam_user');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return INITIAL_USER;
  });

  // Multi-vendor Marketplace State
  const [sellers, setSellers] = useState<SellerProfile[]>(() => {
    const saved = localStorage.getItem('mesam_sellers');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return INITIAL_SELLERS;
  });

  const [sellerOrders, setSellerOrders] = useState<SellerOrder[]>(() => {
    const saved = localStorage.getItem('mesam_seller_orders');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return INITIAL_ORDERS.flatMap(o => o.sellerOrders || []);
  });

  const [commissionLedgers, setCommissionLedgers] = useState<CommissionLedger[]>(() => {
    const saved = localStorage.getItem('mesam_commission_ledgers');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return INITIAL_COMMISSION_LEDGERS;
  });

  const [sellerPayouts, setSellerPayouts] = useState<SellerPayout[]>(() => {
    const saved = localStorage.getItem('mesam_seller_payouts');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return INITIAL_SELLER_PAYOUTS;
  });

  // UI state
  const [isAdminMode, setIsAdminMode] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'store' | 'catalog' | 'tracking' | 'account' | 'admin' | 'seller-portal'>('store');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleSelection | null>(null);
  const [selectedProductModal, setSelectedProductModal] = useState<Product | null>(null);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState<boolean>(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isSellerModalOpen, setIsSellerModalOpen] = useState<boolean>(false);
  const [activeTrackingOrderId, setActiveTrackingOrderId] = useState<string | null>('ME-8492');

  // Active seller profile if current user is a seller
  const currentSellerProfile: SellerProfile | null = React.useMemo(() => {
    if (!currentUser) return null;
    if (currentUser.sellerProfile) return currentUser.sellerProfile;
    const match = sellers.find(s => s.id === currentUser.id || s.supportEmail === currentUser.email);
    if (match) return match;
    // For testing/admin persona, allow fallback to first approved seller
    if (currentUser.isAdmin || currentUser.role === 'seller' || currentUser.isSeller) {
      return sellers[0];
    }
    return null;
  }, [currentUser, sellers]);

  // Supabase Auth Listener & State Sync
  useEffect(() => {
    if (!supabase) return;

    // Check existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const u = session.user;
        const profileUser: CustomerUser = {
          id: u.id,
          email: u.email || '',
          name: u.user_metadata?.full_name || u.email?.split('@')[0] || 'Customer',
          phone: u.user_metadata?.phone || '',
          isAdmin: Boolean(u.user_metadata?.is_admin || u.email?.includes('admin@')),
          role: u.user_metadata?.role || (u.email?.includes('admin@') ? 'admin' : 'customer'),
          isSeller: Boolean(u.user_metadata?.is_seller),
          savedOrdersCount: 0
        };
        setCurrentUser(profileUser);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const u = session.user;
        const profileUser: CustomerUser = {
          id: u.id,
          email: u.email || '',
          name: u.user_metadata?.full_name || u.email?.split('@')[0] || 'Customer',
          phone: u.user_metadata?.phone || '',
          isAdmin: Boolean(u.user_metadata?.is_admin || u.email?.includes('admin@')),
          role: u.user_metadata?.role || (u.email?.includes('admin@') ? 'admin' : 'customer'),
          isSeller: Boolean(u.user_metadata?.is_seller),
          savedOrdersCount: 0
        };
        setCurrentUser(profileUser);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('mesam_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('mesam_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('mesam_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('mesam_orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('mesam_sellers', JSON.stringify(sellers));
  }, [sellers]);

  useEffect(() => {
    localStorage.setItem('mesam_seller_orders', JSON.stringify(sellerOrders));
  }, [sellerOrders]);

  useEffect(() => {
    localStorage.setItem('mesam_commission_ledgers', JSON.stringify(commissionLedgers));
  }, [commissionLedgers]);

  useEffect(() => {
    localStorage.setItem('mesam_seller_payouts', JSON.stringify(sellerPayouts));
  }, [sellerPayouts]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('mesam_user', JSON.stringify(currentUser));
    }
  }, [currentUser]);

  // Derived values
  const cartTotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const cartItemCount = cart.reduce((count, item) => count + item.quantity, 0);

  // Authentication Handlers
  const signIn = async (email: string, pass: string): Promise<AuthResponse> => {
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass });
      if (error) {
        return { success: false, error: error.message };
      }
      if (data.user) {
        const u = data.user;
        const loggedUser: CustomerUser = {
          id: u.id,
          email: u.email || email,
          name: u.user_metadata?.full_name || email.split('@')[0],
          phone: u.user_metadata?.phone || '',
          isAdmin: Boolean(u.user_metadata?.is_admin || email.includes('admin@')),
          savedOrdersCount: 0
        };
        setCurrentUser(loggedUser);
        return { success: true };
      }
    }

    // Local / Offline demo authentication fallback
    const isAdmin = email.toLowerCase().includes('admin') || pass === 'admin123';
    const demoUser: CustomerUser = {
      id: `user-${Date.now().toString().slice(-4)}`,
      email,
      name: email.split('@')[0].toUpperCase(),
      phone: '+92 300 1234567',
      address: 'House #42, IT Campus Boulevard',
      city: 'Quetta',
      postalCode: '87300',
      isAdmin,
      savedOrdersCount: 1
    };
    setCurrentUser(demoUser);
    return { success: true };
  };

  const signUp = async (email: string, pass: string, fullName: string, phone?: string): Promise<AuthResponse> => {
    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: pass,
        options: {
          data: {
            full_name: fullName,
            phone: phone || '',
            is_admin: false,
          }
        }
      });
      if (error) {
        return { success: false, error: error.message };
      }
      if (data.user) {
        const newUser: CustomerUser = {
          id: data.user.id,
          email,
          name: fullName,
          phone: phone || '',
          isAdmin: false,
          savedOrdersCount: 0
        };
        setCurrentUser(newUser);
        return { success: true, message: 'Account registered successfully!' };
      }
    }

    // Local demo signup fallback
    const newUser: CustomerUser = {
      id: `user-${Date.now().toString().slice(-4)}`,
      email,
      name: fullName,
      phone: phone || '+92 300 1234567',
      address: '',
      city: 'Quetta',
      postalCode: '87300',
      isAdmin: false,
      savedOrdersCount: 0
    };
    setCurrentUser(newUser);
    return { success: true, message: 'Account created successfully in local session.' };
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
    localStorage.removeItem('mesam_user');
    setIsAdminMode(false);
    setActiveTab('store');
  };

  const resetPassword = async (email: string): Promise<AuthResponse> => {
    if (supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) return { success: false, error: error.message };
    }
    return { success: true, message: 'Password reset link dispatched.' };
  };

  const updateUserProfile = async (updated: Partial<CustomerUser>) => {
    if (!currentUser) return;
    const updatedUser = { ...currentUser, ...updated };
    setCurrentUser(updatedUser);

    if (supabase && currentUser.id) {
      await supabase.from('profiles').upsert({
        id: currentUser.id,
        email: updatedUser.email,
        full_name: updatedUser.name,
        phone: updatedUser.phone,
        address: updatedUser.address,
        city: updatedUser.city,
        postal_code: updatedUser.postalCode,
        updated_at: new Date().toISOString()
      });
    }
  };

  // Cart Handlers
  const addToCart = (product: Product, quantity = 1): { success: boolean; message?: string } => {
    const currentStock = product.stock;
    if (currentStock <= 0) {
      return { success: false, message: 'This item is currently out of stock.' };
    }

    const existing = cart.find(item => item.product.id === product.id);
    const existingQty = existing ? existing.quantity : 0;
    
    if (existingQty + quantity > currentStock) {
      return { 
        success: false, 
        message: `Only ${currentStock} units available in stock. You already have ${existingQty} in your cart.` 
      };
    }

    setCart(prev => {
      const idx = prev.findIndex(item => item.product.id === product.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + quantity };
        return copy;
      }
      return [...prev, { product, quantity }];
    });

    setIsCartDrawerOpen(true);
    return { success: true };
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }

    const product = products.find(p => p.id === productId);
    if (!product) return;

    if (quantity > product.stock) {
      quantity = product.stock;
    }

    setCart(prev => 
      prev.map(item => 
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
  };

  // Checkout & Multi-Vendor Order Placement
  const placeOrder = async (
    address: ShippingAddress, 
    paymentMethod: PaymentMethod,
    promoDiscount = 0,
    paymentDetails?: { transactionReference?: string; senderAccount?: string; notes?: string }
  ): Promise<Order> => {
    // 1. Group cart items by vendor/seller
    const sellerGroups: { [sellerId: string]: CartItem[] } = {};
    cart.forEach(item => {
      const sId = item.product.sellerId || 'seller-mesam-direct';
      if (!sellerGroups[sId]) sellerGroups[sId] = [];
      sellerGroups[sId].push(item);
    });

    const uniqueSellerIds = Object.keys(sellerGroups);
    // User Confirmed Decision: Per-seller shipping fee for each dispatched parcel (Rs. 250 per parcel)
    const perSellerShippingFee = 250;
    const totalShippingFee = Math.max(perSellerShippingFee, uniqueSellerIds.length * perSellerShippingFee);
    const rawTotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const finalTotal = Math.max(0, rawTotal + totalShippingFee - promoDiscount);

    // Deduct stock for each purchased item
    setProducts(prevProducts => 
      prevProducts.map(p => {
        const cartMatch = cart.find(ci => ci.product.id === p.id);
        if (cartMatch) {
          return {
            ...p,
            stock: Math.max(0, p.stock - cartMatch.quantity)
          };
        }
        return p;
      })
    );

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderId = `ME-${randomSuffix}`;
    const userId = currentUser ? currentUser.id : `guest-${Date.now()}`;

    let initialPaymentStatus: PaymentStatus = 'Pending Verification';
    if (paymentMethod === 'Cash on Delivery (COD)') {
      initialPaymentStatus = 'Pending Verification';
    }

    const initialHistory = [
      {
        status: 'Pending' as OrderStatus,
        timestamp: new Date().toLocaleString([], { hour12: false }),
        note: `Order placed via ${paymentMethod} across ${uniqueSellerIds.length} vendor parcels.`
      }
    ];

    if (paymentDetails?.transactionReference) {
      initialHistory.push({
        status: 'Pending' as OrderStatus,
        timestamp: new Date().toLocaleString([], { hour12: false }),
        note: `Customer submitted payment reference: ${paymentDetails.transactionReference} (Pending Admin Verification)`
      });
    }

    const paymentRecord: PaymentRecord | undefined = (paymentMethod !== 'Cash on Delivery (COD)' || paymentDetails?.transactionReference) ? {
      id: `pay-${Date.now().toString().slice(-6)}`,
      orderId,
      method: paymentMethod,
      amount: Number(finalTotal.toFixed(2)),
      status: 'Pending Verification',
      transactionReference: paymentDetails?.transactionReference || '',
      senderAccount: paymentDetails?.senderAccount || '',
      notes: paymentDetails?.notes || '',
      submittedAt: new Date().toISOString()
    } : undefined;

    // 2. Generate Seller Sub-Orders with 5% Platform Commission & 95% Seller Net Payout
    const generatedSellerOrders: SellerOrder[] = uniqueSellerIds.map((sId, index) => {
      const itemsInGroup = sellerGroups[sId];
      const sProfile = sellers.find(s => s.id === sId);
      const storeName = sProfile?.storeName || itemsInGroup[0]?.product.sellerName || 'Mesam Enterprises Direct';
      const dispatchCity = sProfile?.city || itemsInGroup[0]?.product.dispatchCity || 'Lahore';
      const groupSubtotal = itemsInGroup.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
      const commissionRate = 0.05; // 5% marketplace commission
      const commissionAmount = Number((groupSubtotal * commissionRate).toFixed(2));
      const sellerNetAmount = Number(((groupSubtotal * (1 - commissionRate)) + perSellerShippingFee).toFixed(2));
      const subOrderId = `${orderId}-S${index + 1}`;

      return {
        id: subOrderId,
        parentOrderId: orderId,
        sellerId: sId,
        sellerStoreName: storeName,
        dispatchCity: dispatchCity,
        items: itemsInGroup.map(item => ({
          productId: item.product.id,
          productName: item.product.name,
          productImage: item.product.image,
          price: item.product.price,
          quantity: item.quantity,
          sellerId: sId,
          sellerName: storeName,
          sellerOrderId: subOrderId,
          commissionRate,
          commissionAmount: Number((item.product.price * item.quantity * commissionRate).toFixed(2))
        })),
        subtotalAmount: Number(groupSubtotal.toFixed(2)),
        shippingFee: perSellerShippingFee,
        commissionRate,
        commissionAmount,
        sellerNetAmount,
        status: 'pending' as SubOrderStatus,
        createdAt: new Date().toISOString()
      };
    });

    // 3. Generate Commission Escrow Ledger (7-Day Return Window Hold)
    const generatedLedgers: CommissionLedger[] = generatedSellerOrders.map(so => ({
      id: `comm-${Date.now()}-${so.id}`,
      sellerOrderId: so.id,
      sellerId: so.sellerId,
      sellerStoreName: so.sellerStoreName,
      subtotal: so.subtotalAmount,
      commissionRate: 0.05,
      platformFee: so.commissionAmount,
      sellerPayoutAmount: so.sellerNetAmount,
      status: 'held_escrow',
      createdAt: new Date().toISOString()
    }));

    const newOrder: Order = {
      id: orderId,
      userId,
      items: cart.map(item => {
        const sId = item.product.sellerId || 'seller-mesam-direct';
        const matchingSub = generatedSellerOrders.find(so => so.sellerId === sId);
        return {
          productId: item.product.id,
          productName: item.product.name,
          productImage: item.product.image,
          price: item.product.price,
          quantity: item.quantity,
          sellerId: sId,
          sellerName: matchingSub?.sellerStoreName || item.product.sellerName || 'Mesam Enterprises Direct',
          sellerOrderId: matchingSub?.id,
          commissionRate: 0.05,
          commissionAmount: Number((item.product.price * item.quantity * 0.05).toFixed(2))
        };
      }),
      totalAmount: Number(finalTotal.toFixed(2)),
      shippingFee: totalShippingFee,
      discountAmount: promoDiscount,
      status: 'Pending',
      paymentMethod,
      paymentStatus: initialPaymentStatus,
      paymentRecord,
      shippingAddress: address,
      createdAt: new Date().toISOString(),
      trackingNumber: `TCS-${Math.floor(10000000 + Math.random() * 90000000)}PK`,
      estimatedDelivery: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      statusHistory: initialHistory,
      sellerOrders: generatedSellerOrders
    };

    // If Supabase is active, persist to PostgreSQL
    if (supabase) {
      try {
        await supabase.from('orders').insert({
          id: newOrder.id,
          user_id: currentUser?.id || null,
          customer_name: address.fullName,
          customer_email: address.email,
          customer_phone: address.phone,
          shipping_address: address.address,
          city: address.city,
          postal_code: address.postalCode,
          total_amount: newOrder.totalAmount,
          shipping_fee: newOrder.shippingFee,
          discount_amount: newOrder.discountAmount,
          status: newOrder.status,
          payment_method: newOrder.paymentMethod,
          payment_status: newOrder.paymentStatus,
          tracking_number: newOrder.trackingNumber,
          estimated_delivery: newOrder.estimatedDelivery,
          status_history: newOrder.statusHistory
        });

        // Insert order items
        const dbItems = newOrder.items.map(item => ({
          order_id: newOrder.id,
          product_id: item.productId,
          product_name: item.productName,
          product_image: item.productImage,
          price: item.price,
          quantity: item.quantity,
          seller_id: item.sellerId,
          seller_name: item.sellerName,
          seller_order_id: item.sellerOrderId,
          commission_rate: item.commissionRate,
          commission_amount: item.commissionAmount
        }));
        await supabase.from('order_items').insert(dbItems);

        // Insert seller sub-orders
        for (const so of generatedSellerOrders) {
          await supabase.from('seller_orders').insert({
            id: so.id,
            parent_order_id: so.parentOrderId,
            seller_id: so.sellerId,
            seller_store_name: so.sellerStoreName,
            dispatch_city: so.dispatchCity,
            subtotal_amount: so.subtotalAmount,
            shipping_fee: so.shippingFee,
            commission_rate: so.commissionRate,
            commission_amount: so.commissionAmount,
            seller_net_amount: so.sellerNetAmount,
            status: so.status
          });
        }

        // Insert commission ledgers
        for (const cl of generatedLedgers) {
          await supabase.from('commission_ledgers').insert({
            seller_order_id: cl.sellerOrderId,
            seller_id: cl.sellerId,
            seller_store_name: cl.sellerStoreName,
            subtotal: cl.subtotal,
            commission_rate: cl.commissionRate,
            platform_fee: cl.platformFee,
            seller_payout_amount: cl.sellerPayoutAmount,
            status: cl.status
          });
        }

        if (paymentRecord) {
          await supabase.from('payment_records').insert({
            order_id: newOrder.id,
            user_id: currentUser?.id || null,
            method: paymentRecord.method,
            amount: paymentRecord.amount,
            status: paymentRecord.status,
            transaction_reference: paymentRecord.transactionReference,
            sender_account: paymentRecord.senderAccount,
            customer_notes: paymentRecord.notes
          });
        }
      } catch (err) {
        console.warn('Supabase multi-vendor order insert fallback:', err);
      }
    }

    setOrders(prev => [newOrder, ...prev]);
    setSellerOrders(prev => [...generatedSellerOrders, ...prev]);
    setCommissionLedgers(prev => [...generatedLedgers, ...prev]);
    clearCart();
    setIsCheckoutModalOpen(false);
    setActiveTrackingOrderId(newOrder.id);
    setActiveTab('tracking');

    return newOrder;
  };

  // Vendor KYC Application
  const applyForSeller = async (data: Omit<SellerProfile, 'id' | 'status' | 'rating' | 'totalCompletedOrders' | 'createdAt'>): Promise<{ success: boolean; message: string }> => {
    const sellerId = currentUser?.id || `seller-${Date.now()}`;
    const newSellerProfile: SellerProfile = {
      ...data,
      id: sellerId,
      status: 'pending_approval',
      rating: 5.0,
      totalCompletedOrders: 0,
      createdAt: new Date().toISOString()
    };

    setSellers(prev => [newSellerProfile, ...prev]);
    if (currentUser) {
      setCurrentUser(prev => prev ? {
        ...prev,
        role: 'seller',
        isSeller: true,
        sellerProfile: newSellerProfile
      } : null);
    }

    if (supabase) {
      try {
        await supabase.from('seller_profiles').insert({
          id: sellerId,
          store_name: newSellerProfile.storeName,
          store_slug: newSellerProfile.storeSlug,
          store_phone: newSellerProfile.storePhone,
          support_email: newSellerProfile.supportEmail,
          city: newSellerProfile.city,
          dispatch_address: newSellerProfile.dispatchAddress,
          cnic_number: newSellerProfile.cnicNumber,
          bank_name: newSellerProfile.bankName,
          bank_account_title: newSellerProfile.bankAccountTitle,
          bank_iban: newSellerProfile.bankIban,
          status: 'pending_approval'
        });
      } catch (err) {
        console.warn('Supabase seller profile insert fallback:', err);
      }
    }

    setIsSellerModalOpen(false);
    setActiveTab('seller-portal');
    return { 
      success: true, 
      message: 'Seller application submitted! Our administrator is verifying your CNIC and bank details.' 
    };
  };

  // Seller Updates Sub-Order Status & Courier Tracking
  const updateSubOrderStatus = async (
    subOrderId: string, 
    status: SubOrderStatus, 
    courierName?: string, 
    trackingNumber?: string
  ): Promise<{ success: boolean; message: string }> => {
    const now = new Date().toISOString();
    // Escrow clearance: 7 days post-delivery
    const escrowDate = status === 'delivered' ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() : undefined;

    setSellerOrders(prev => prev.map(so => {
      if (so.id === subOrderId) {
        return {
          ...so,
          status,
          courierName: courierName || so.courierName,
          trackingNumber: trackingNumber || so.trackingNumber,
          dispatchedAt: status === 'shipped' ? now : so.dispatchedAt,
          deliveredAt: status === 'delivered' ? now : so.deliveredAt,
          escrowReleaseDate: escrowDate || so.escrowReleaseDate,
          updatedAt: now
        };
      }
      return so;
    }));

    // Sync sub-order change back into parent order
    setOrders(prev => prev.map(ord => {
      if (ord.sellerOrders?.some(so => so.id === subOrderId)) {
        const updatedSubs = ord.sellerOrders.map(so => {
          if (so.id === subOrderId) {
            return {
              ...so,
              status,
              courierName: courierName || so.courierName,
              trackingNumber: trackingNumber || so.trackingNumber,
              dispatchedAt: status === 'shipped' ? now : so.dispatchedAt,
              deliveredAt: status === 'delivered' ? now : so.deliveredAt,
              escrowReleaseDate: escrowDate || so.escrowReleaseDate,
              updatedAt: now
            };
          }
          return so;
        });

        // If all sub-orders are delivered, flip parent order to Delivered
        const allDelivered = updatedSubs.every(so => so.status === 'delivered');
        const anyShipped = updatedSubs.some(so => so.status === 'shipped' || so.status === 'delivered');

        return {
          ...ord,
          status: allDelivered ? 'Delivered' : anyShipped ? 'Shipped' : ord.status,
          sellerOrders: updatedSubs
        };
      }
      return ord;
    }));

    // If delivered, update commission ledger availability date
    if (status === 'delivered' && escrowDate) {
      setCommissionLedgers(prev => prev.map(cl => {
        if (cl.sellerOrderId === subOrderId) {
          return {
            ...cl,
            availableAt: escrowDate
          };
        }
        return cl;
      }));
    }

    if (supabase) {
      try {
        await supabase.from('seller_orders').update({
          status,
          courier_name: courierName || undefined,
          tracking_number: trackingNumber || undefined,
          dispatched_at: status === 'shipped' ? now : undefined,
          delivered_at: status === 'delivered' ? now : undefined,
          escrow_release_date: escrowDate || undefined,
          updated_at: now
        }).eq('id', subOrderId);
      } catch (err) {
        console.warn('Supabase sub-order update fallback:', err);
      }
    }

    return { success: true, message: `Sub-order ${subOrderId} status updated to ${status}.` };
  };

  // Admin Approves Seller Application
  const approveSellerKYC = async (sellerId: string): Promise<{ success: boolean }> => {
    setSellers(prev => prev.map(s => s.id === sellerId ? { ...s, status: 'approved' } : s));
    if (supabase) {
      supabase.from('seller_profiles').update({ status: 'approved' }).eq('id', sellerId).then();
    }
    return { success: true };
  };

  // Admin Rejects Seller Application
  const rejectSellerKYC = async (sellerId: string, reason: string): Promise<{ success: boolean }> => {
    setSellers(prev => prev.map(s => s.id === sellerId ? { ...s, status: 'rejected', rejectionReason: reason } : s));
    if (supabase) {
      supabase.from('seller_profiles').update({ status: 'rejected', rejection_reason: reason }).eq('id', sellerId).then();
    }
    return { success: true };
  };

  // Admin Records 1Link / IBFT Payout to Seller
  const recordSellerPayout = async (sellerId: string, amount: number, ibftReference: string, notes?: string): Promise<{ success: boolean }> => {
    const seller = sellers.find(s => s.id === sellerId);
    if (!seller) return { success: false };

    const newPayout: SellerPayout = {
      id: `payout-${Date.now()}`,
      sellerId,
      sellerStoreName: seller.storeName,
      amount,
      bankName: seller.bankName,
      bankAccountTitle: seller.bankAccountTitle,
      bankIban: seller.bankIban,
      ibftReference,
      processedAt: new Date().toISOString(),
      notes: notes || 'Settlement via 1Link IBFT'
    };

    setSellerPayouts(prev => [newPayout, ...prev]);

    // Mark matched available ledgers as settled_paid
    setCommissionLedgers(prev => prev.map(cl => {
      if (cl.sellerId === sellerId && cl.status === 'available_for_payout') {
        return {
          ...cl,
          status: 'settled_paid',
          settledAt: new Date().toISOString(),
          payoutReference: ibftReference
        };
      }
      return cl;
    }));

    if (supabase) {
      supabase.from('seller_payouts').insert({
        seller_id: sellerId,
        seller_store_name: seller.storeName,
        amount,
        bank_name: seller.bankName,
        bank_account_title: seller.bankAccountTitle,
        bank_iban: seller.bankIban,
        ibft_reference: ibftReference,
        notes: notes || 'Settlement via 1Link IBFT'
      }).then();
    }

    return { success: true };
  };

  // Auto-mature escrow ledgers where 7 days have passed post-delivery
  const matureEscrowLedgers = () => {
    const now = new Date();
    setCommissionLedgers(prev => prev.map(cl => {
      if (cl.status === 'held_escrow' && cl.availableAt && new Date(cl.availableAt) <= now) {
        return {
          ...cl,
          status: 'available_for_payout'
        };
      }
      return cl;
    }));
  };

  // Quick switch role for testing
  const switchUserRole = (role: UserRole) => {
    setCurrentUser(prev => {
      if (!prev) return null;
      return {
        ...prev,
        role,
        isAdmin: role === 'admin',
        isSeller: role === 'seller',
        sellerProfile: role === 'seller' ? (prev.sellerProfile || sellers[0]) : prev.sellerProfile
      };
    });
    if (role === 'admin') {
      setIsAdminMode(true);
      setActiveTab('admin');
    } else if (role === 'seller') {
      setIsAdminMode(false);
      setActiveTab('seller-portal');
    } else {
      setIsAdminMode(false);
      setActiveTab('store');
    }
  };

  // Submit manual payment transaction reference (TRX ID)
  const submitPaymentProof = async (
    orderId: string, 
    transactionReference: string, 
    senderAccount?: string, 
    notes?: string
  ): Promise<{ success: boolean; message: string }> => {
    const timestamp = new Date().toLocaleString([], { hour12: false });
    
    setOrders(prev => prev.map(ord => {
      if (ord.id === orderId) {
        const updatedRecord: PaymentRecord = {
          id: ord.paymentRecord?.id || `pay-${Date.now().toString().slice(-6)}`,
          orderId,
          method: ord.paymentMethod,
          amount: ord.totalAmount,
          status: 'Pending Verification',
          transactionReference,
          senderAccount: senderAccount || '',
          notes: notes || '',
          submittedAt: new Date().toISOString()
        };

        return {
          ...ord,
          paymentRecord: updatedRecord,
          paymentStatus: 'Pending Verification',
          statusHistory: [
            ...ord.statusHistory,
            {
              status: ord.status,
              timestamp,
              note: `Customer submitted transaction reference (${transactionReference}) for verification.`
            }
          ]
        };
      }
      return ord;
    }));

    // If Supabase active, update database
    if (supabase) {
      try {
        await supabase.from('payment_records').upsert({
          order_id: orderId,
          user_id: currentUser?.id || null,
          method: 'Bank / Wallet Transfer',
          amount: orders.find(o => o.id === orderId)?.totalAmount || 0,
          status: 'Pending Verification',
          transaction_reference: transactionReference,
          sender_account: senderAccount || null,
          customer_notes: notes || null,
          submitted_at: new Date().toISOString()
        });
      } catch (e) {
        console.warn('Error updating payment in Supabase:', e);
      }
    }

    return { 
      success: true, 
      message: 'Transaction reference submitted successfully. Our accounting team will verify it shortly.' 
    };
  };

  // Admin verifies payment record
  const verifyPaymentRecord = async (orderId: string, isApproved: boolean, adminNotes?: string) => {
    const timestamp = new Date().toLocaleString([], { hour12: false });
    const newStatus: PaymentStatus = isApproved ? 'Paid' : 'Failed';
    const newOrderStatus: OrderStatus = isApproved ? 'Confirmed' : 'Pending';

    setOrders(prev => prev.map(ord => {
      if (ord.id === orderId) {
        const updatedRecord: PaymentRecord = {
          id: ord.paymentRecord?.id || `pay-${Date.now().toString().slice(-6)}`,
          orderId,
          method: ord.paymentMethod,
          amount: ord.totalAmount,
          status: newStatus,
          transactionReference: ord.paymentRecord?.transactionReference,
          senderAccount: ord.paymentRecord?.senderAccount,
          notes: adminNotes || ord.paymentRecord?.notes,
          submittedAt: ord.paymentRecord?.submittedAt || new Date().toISOString(),
          verifiedAt: new Date().toISOString(),
          verifiedBy: currentUser?.name || 'Administrator'
        };

        return {
          ...ord,
          status: isApproved ? newOrderStatus : ord.status,
          paymentStatus: newStatus,
          paymentRecord: updatedRecord,
          statusHistory: [
            ...ord.statusHistory,
            {
              status: isApproved ? newOrderStatus : ord.status,
              timestamp,
              note: isApproved 
                ? `Payment verified & approved by store admin (${adminNotes || 'Funds verified in business account'}).`
                : `Payment proof rejected: ${adminNotes || 'Invalid transaction ID or mismatch'}. Action required.`
            }
          ]
        };
      }
      return ord;
    }));

    if (supabase) {
      try {
        await supabase.from('orders').update({
          payment_status: newStatus,
          status: isApproved ? newOrderStatus : undefined
        }).eq('id', orderId);

        await supabase.from('payment_records').update({
          status: newStatus,
          admin_notes: adminNotes || null,
          verified_at: new Date().toISOString(),
          verified_by: currentUser?.name || 'Store Administrator'
        }).eq('order_id', orderId);
      } catch (e) {
        console.warn('Supabase payment verification update:', e);
      }
    }

    return { success: true };
  };

  // Admin Order Status Update
  const updateOrderStatus = (orderId: string, newStatus: OrderStatus, note?: string) => {
    setOrders(prev => 
      prev.map(ord => {
        if (ord.id === orderId) {
          const timestamp = new Date().toLocaleString([], { hour12: false });
          const statusNote = note || `Order status updated to ${newStatus} by store administrator`;
          return {
            ...ord,
            status: newStatus,
            paymentStatus: newStatus === 'Delivered' && ord.paymentMethod === 'Cash on Delivery (COD)' 
              ? 'Paid' 
              : ord.paymentStatus,
            statusHistory: [
              ...ord.statusHistory,
              { status: newStatus, timestamp, note: statusNote }
            ]
          };
        }
        return ord;
      })
    );

    if (supabase) {
      supabase.from('orders').update({
        status: newStatus,
        updated_at: new Date().toISOString()
      }).eq('id', orderId).then();
    }
  };

  // Admin Product Operations
  const addProduct = (newProduct: Omit<Product, 'id'>) => {
    const id = `prod-${Date.now().toString().slice(-5)}`;
    const fullProduct: Product = {
      ...newProduct,
      id
    };
    setProducts(prev => [fullProduct, ...prev]);

    if (supabase) {
      supabase.from('products').insert({
        id,
        name: fullProduct.name,
        category_id: fullProduct.category,
        price: fullProduct.price,
        original_price: fullProduct.originalPrice,
        stock: fullProduct.stock,
        image: fullProduct.image,
        description: fullProduct.description,
        features: fullProduct.features,
        specifications: fullProduct.specifications,
        compatible_vehicles: fullProduct.compatibleVehicles
      }).then();
    }
  };

  const editProduct = (productId: string, updatedFields: Partial<Product>) => {
    setProducts(prev => 
      prev.map(p => p.id === productId ? { ...p, ...updatedFields } : p)
    );

    if (supabase) {
      supabase.from('products').update({
        name: updatedFields.name,
        price: updatedFields.price,
        stock: updatedFields.stock,
        description: updatedFields.description,
        updated_at: new Date().toISOString()
      }).eq('id', productId).then();
    }
  };

  const deleteProduct = (productId: string) => {
    setProducts(prev => prev.filter(p => p.id !== productId));
    setCart(prev => prev.filter(item => item.product.id !== productId));

    if (supabase) {
      supabase.from('products').delete().eq('id', productId).then();
    }
  };

  const updateInventoryStock = (productId: string, newStock: number, newPrice?: number) => {
    setProducts(prev => 
      prev.map(p => {
        if (p.id === productId) {
          return {
            ...p,
            stock: Math.max(0, newStock),
            price: newPrice !== undefined ? newPrice : p.price
          };
        }
        return p;
      })
    );

    if (supabase) {
      supabase.from('products').update({
        stock: Math.max(0, newStock),
        price: newPrice !== undefined ? newPrice : undefined,
        updated_at: new Date().toISOString()
      }).eq('id', productId).then();
    }
  };

  const addCategory = (name: string, description: string) => {
    const id = name.toLowerCase().replace(/[^a-z0-9]/g, '-') as CategoryId;
    const newCat: Category = { id, name, description };
    setCategories(prev => [...prev, newCat]);

    if (supabase) {
      supabase.from('categories').insert({
        id,
        name,
        description
      }).then();
    }
  };

  const resetAllDemoData = () => {
    localStorage.removeItem('mesam_products');
    localStorage.removeItem('mesam_categories');
    localStorage.removeItem('mesam_cart');
    localStorage.removeItem('mesam_orders');
    localStorage.removeItem('mesam_user');
    setProducts(INITIAL_PRODUCTS);
    setCategories(CATEGORIES);
    setCart([]);
    setOrders(INITIAL_ORDERS);
    setCurrentUser(INITIAL_USER);
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        categories,
        cart,
        orders,
        currentUser,
        isAdminMode,
        selectedVehicle,
        activeTab,
        searchQuery,
        selectedCategory,
        selectedProductModal,
        isCartDrawerOpen,
        isCheckoutModalOpen,
        isAuthModalOpen,
        isSellerModalOpen,
        activeTrackingOrderId,
        cartTotal,
        cartItemCount,
        isSupabaseActive,
        sellers,
        sellerOrders,
        commissionLedgers,
        sellerPayouts,
        currentSellerProfile,
        setActiveTab,
        setIsAdminMode,
        setSearchQuery,
        setSelectedCategory,
        setSelectedVehicle,
        setSelectedProductModal,
        setIsCartDrawerOpen,
        setIsCheckoutModalOpen,
        setIsAuthModalOpen,
        setIsSellerModalOpen,
        setActiveTrackingOrderId,
        signIn,
        signUp,
        signOut,
        resetPassword,
        updateUserProfile,
        switchUserRole,
        applyForSeller,
        updateSubOrderStatus,
        approveSellerKYC,
        rejectSellerKYC,
        recordSellerPayout,
        matureEscrowLedgers,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        placeOrder,
        submitPaymentProof,
        verifyPaymentRecord,
        updateOrderStatus,
        addProduct,
        editProduct,
        deleteProduct,
        updateInventoryStock,
        addCategory,
        resetAllDemoData
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
