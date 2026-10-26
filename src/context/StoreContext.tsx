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
  CategoryId 
} from '../types';
import { 
  CATEGORIES, 
  INITIAL_PRODUCTS, 
  INITIAL_ORDERS, 
  INITIAL_USER 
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
  activeTab: 'store' | 'catalog' | 'tracking' | 'account' | 'admin';
  searchQuery: string;
  selectedCategory: CategoryId | 'all';
  selectedProductModal: Product | null;
  isCartDrawerOpen: boolean;
  isCheckoutModalOpen: boolean;
  isAuthModalOpen: boolean;
  activeTrackingOrderId: string | null;
  cartTotal: number;
  cartItemCount: number;
  isSupabaseActive: boolean;

  // Setters & Navigation
  setActiveTab: (tab: 'store' | 'catalog' | 'tracking' | 'account' | 'admin') => void;
  setIsAdminMode: (isAdmin: boolean) => void;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (cat: CategoryId | 'all') => void;
  setSelectedVehicle: (vehicle: VehicleSelection | null) => void;
  setSelectedProductModal: (prod: Product | null) => void;
  setIsCartDrawerOpen: (open: boolean) => void;
  setIsCheckoutModalOpen: (open: boolean) => void;
  setIsAuthModalOpen: (open: boolean) => void;
  setActiveTrackingOrderId: (id: string | null) => void;

  // Authentication
  signIn: (email: string, password: string) => Promise<AuthResponse>;
  signUp: (email: string, password: string, fullName: string, phone?: string) => Promise<AuthResponse>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<AuthResponse>;
  updateUserProfile: (updated: Partial<CustomerUser>) => Promise<void>;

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

  // UI state
  const [isAdminMode, setIsAdminMode] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'store' | 'catalog' | 'tracking' | 'account' | 'admin'>('store');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleSelection | null>(null);
  const [selectedProductModal, setSelectedProductModal] = useState<Product | null>(null);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState<boolean>(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [activeTrackingOrderId, setActiveTrackingOrderId] = useState<string | null>('ME-8492');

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

  // Checkout & Order Placement
  const placeOrder = async (
    address: ShippingAddress, 
    paymentMethod: PaymentMethod,
    promoDiscount = 0,
    paymentDetails?: { transactionReference?: string; senderAccount?: string; notes?: string }
  ): Promise<Order> => {
    const rawTotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const shippingFee = rawTotal > 99 ? 0 : 9.99;
    const finalTotal = Math.max(0, rawTotal + shippingFee - promoDiscount);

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

    // Determine initial payment status
    let initialPaymentStatus: PaymentStatus = 'Pending Verification';
    if (paymentMethod === 'Cash on Delivery (COD)') {
      initialPaymentStatus = 'Pending Verification';
    }

    const initialHistory = [
      {
        status: 'Pending' as OrderStatus,
        timestamp: new Date().toLocaleString([], { hour12: false }),
        note: `Order placed via ${paymentMethod}.`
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

    const newOrder: Order = {
      id: orderId,
      userId,
      items: cart.map(item => ({
        productId: item.product.id,
        productName: item.product.name,
        productImage: item.product.image,
        price: item.product.price,
        quantity: item.quantity
      })),
      totalAmount: Number(finalTotal.toFixed(2)),
      shippingFee,
      discountAmount: promoDiscount,
      status: 'Pending',
      paymentMethod,
      paymentStatus: initialPaymentStatus,
      paymentRecord,
      shippingAddress: address,
      createdAt: new Date().toISOString(),
      trackingNumber: `TCS-${Math.floor(10000000 + Math.random() * 90000000)}PK`,
      estimatedDelivery: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      statusHistory: initialHistory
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
          quantity: item.quantity
        }));
        await supabase.from('order_items').insert(dbItems);

        // If manual transfer submitted, insert payment record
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
        console.warn('Supabase order insert fallback:', err);
      }
    }

    setOrders(prev => [newOrder, ...prev]);
    clearCart();
    setIsCheckoutModalOpen(false);
    setActiveTrackingOrderId(newOrder.id);
    setActiveTab('tracking');

    return newOrder;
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
        activeTrackingOrderId,
        cartTotal,
        cartItemCount,
        isSupabaseActive,
        setActiveTab,
        setIsAdminMode,
        setSearchQuery,
        setSelectedCategory,
        setSelectedVehicle,
        setSelectedProductModal,
        setIsCartDrawerOpen,
        setIsCheckoutModalOpen,
        setIsAuthModalOpen,
        setActiveTrackingOrderId,
        signIn,
        signUp,
        signOut,
        resetPassword,
        updateUserProfile,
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
