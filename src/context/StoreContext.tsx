import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  Product,
  Category,
  CartItem,
  Order,
  OrderStatus,
  CustomerUser,
  ShippingAddress,
  PaymentMethod,
  CategoryId,
  SellerProfile,
  SellerOrder,
  CommissionLedger,
  SellerPayout,
  SubOrderStatus,
  UserRole,
  DeliveryAssignment,
  ProductVariation,
} from '../types';
import {
  CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_ORDERS,
  INITIAL_SELLERS,
} from '../data/initialData';
import { resolveImage } from '../assets/images';
import { supabase, isSupabaseConfigured, PER_SELLER_SHIPPING_USD } from '../lib/supabase';
import { djangoApi, setAuthToken } from '../lib/djangoApi';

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
  allCategories: Category[];
  totalProductsCount: number;
  catalogBrands: string[];
  cart: CartItem[];
  orders: Order[];
  currentUser: CustomerUser | null;
  isAdminMode: boolean;
  selectedVehicle: VehicleSelection | null;
  activeTab: 'store' | 'catalog' | 'tracking' | 'account' | 'admin' | 'seller-portal' | 'rider-portal';
  searchQuery: string;
  selectedCategory: CategoryId | 'all';
  selectedProductModal: Product | null;
  isCartDrawerOpen: boolean;
  isCheckoutModalOpen: boolean;
  isAuthModalOpen: boolean;
  isSellerModalOpen: boolean;
  isTrackingModalOpen: boolean;
  isAccountModalOpen: boolean;
  activeTrackingOrderId: string | null;
  cartTotal: number;
  cartItemCount: number;
  appliedPromo: { code: string; discount: number } | null;
  setAppliedPromo: (promo: { code: string; discount: number } | null) => void;
  isSupabaseActive: boolean;
  isDjangoConnected: boolean;
  adminClaimed: boolean;
  envPasscodeConfigured: boolean;

  sellers: SellerProfile[];
  sellerOrders: SellerOrder[];
  commissionLedgers: CommissionLedger[];
  sellerPayouts: SellerPayout[];
  currentSellerProfile: SellerProfile | null;

  setActiveTab: (tab: 'store' | 'catalog' | 'tracking' | 'account' | 'admin' | 'seller-portal' | 'rider-portal') => void;
  setIsAdminMode: (isAdmin: boolean) => void;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (cat: CategoryId | 'all') => void;
  setSelectedVehicle: (vehicle: VehicleSelection | null) => void;
  setSelectedProductModal: (prod: Product | null) => void;
  setIsCartDrawerOpen: (open: boolean) => void;
  setIsCheckoutModalOpen: (open: boolean) => void;
  setIsAuthModalOpen: (open: boolean) => void;
  setIsSellerModalOpen: (open: boolean) => void;
  setIsTrackingModalOpen: (open: boolean) => void;
  setIsAccountModalOpen: (open: boolean) => void;
  setActiveTrackingOrderId: (id: string | null) => void;
  scrollToSection: (sectionId: string) => void;

  signIn: (email: string, password: string) => Promise<AuthResponse>;
  signUp: (email: string, password: string, fullName: string, phone?: string) => Promise<AuthResponse>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<AuthResponse>;
  claimAdminAccount: (email: string, password: string, fullName?: string) => Promise<AuthResponse>;
  updateUserProfile: (updated: Partial<CustomerUser>) => Promise<void>;
  switchUserRole: (role: UserRole) => void;

  applyForSeller: (data: Omit<SellerProfile, 'id' | 'status' | 'rating' | 'totalCompletedOrders' | 'createdAt'>) => Promise<{ success: boolean; message: string }>;
  updateSubOrderStatus: (subOrderId: string, status: SubOrderStatus, courierName?: string, trackingNumber?: string) => Promise<{ success: boolean; message: string }>;

  approveSellerKYC: (sellerId: string) => Promise<{ success: boolean; error?: string }>;
  rejectSellerKYC: (sellerId: string, reason: string) => Promise<{ success: boolean; error?: string }>;
  recordSellerPayout: (sellerId: string, amount: number, ibftReference: string, notes?: string) => Promise<{ success: boolean; error?: string }>;
  matureEscrowLedgers: () => Promise<{ success: boolean; maturedCount?: number; error?: string }>;

  addToCart: (product: Product, quantity?: number, variation?: ProductVariation) => { success: boolean; message?: string };
  updateCartQuantity: (productId: string, quantity: number, variationId?: string) => void;
  removeFromCart: (productId: string, variationId?: string) => void;
  clearCart: () => void;
  refreshCatalog: () => Promise<boolean>;

  placeOrder: (
    address: ShippingAddress,
    paymentMethod: PaymentMethod,
    promoDiscount?: number,
    paymentDetails?: { transactionReference?: string; senderAccount?: string; notes?: string }
  ) => Promise<Order>;
  trackOrderById: (orderId: string) => Promise<{ order?: Order; error?: string }>;
  submitPaymentProof: (orderId: string, transactionReference: string, senderAccount?: string, notes?: string) => Promise<{ success: boolean; message: string }>;
  verifyPaymentRecord: (orderId: string, isApproved: boolean, adminNotes?: string) => Promise<{ success: boolean; error?: string }>;
  updateOrderStatus: (orderId: string, newStatus: OrderStatus, note?: string) => Promise<{ success: boolean; error?: string }>;
  mergeOrderDeliveryAssignments: (orderId: string, assignments: DeliveryAssignment[]) => void;
  submitContactInquiry: (payload: {
    name: string;
    email: string;
    phone?: string;
    vehicleInfo?: string;
    subject: string;
    message: string;
  }) => Promise<{ success: boolean; message?: string; error?: string; inquiryId?: string }>;

  addProduct: (newProduct: Omit<Product, 'id'>) => Promise<{ success: boolean; error?: string }>;
  editProduct: (productId: string, updatedFields: Partial<Product>) => Promise<{ success: boolean; error?: string }>;
  deleteProduct: (productId: string) => Promise<{ success: boolean; error?: string }>;
  updateInventoryStock: (productId: string, newStock: number, newPrice?: number) => Promise<{ success: boolean; error?: string }>;
  addCategory: (name: string, description: string, parentId?: string | null) => Promise<{ success: boolean; error?: string }>;

  resetAllDemoData: () => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

function normalizeOrderImages(order: Order): Order {
  return {
    ...order,
    items: (order.items || []).map(i => ({
      ...i,
      productImage: resolveImage(i.productImage, i.productId),
    })),
    sellerOrders: order.sellerOrders?.map(so => ({
      ...so,
      items: (so.items || []).map(i => ({
        ...i,
        productImage: resolveImage(i.productImage, i.productId),
      })),
    })),
  };
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isSupabaseActive = isSupabaseConfigured;

  const [isDjangoConnected, setIsDjangoConnected] = useState<boolean>(false);
  const [adminClaimed, setAdminClaimed] = useState<boolean>(true);
  const [envPasscodeConfigured, setEnvPasscodeConfigured] = useState<boolean>(false);

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(CATEGORIES);
  const [allCategories, setAllCategories] = useState<Category[]>(CATEGORIES);
  const [totalProductsCount, setTotalProductsCount] = useState<number>(INITIAL_PRODUCTS.length);
  const [catalogBrands, setCatalogBrands] = useState<string[]>([]);

  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('mesam_cart');
    if (saved) {
      try {
        const parsed: CartItem[] = JSON.parse(saved);
        return parsed.map(item => ({
          ...item,
          product: {
            ...item.product,
            image: resolveImage(item.product.image, item.product.id),
          },
        }));
      } catch (e) {
        console.error(e);
      }
    }
    return [];
  });

  const [orders, setOrders] = useState<Order[]>([]);
  const [currentUser, setCurrentUser] = useState<CustomerUser | null>(null);
  const [sellers, setSellers] = useState<SellerProfile[]>(INITIAL_SELLERS.filter(s => s.status === 'approved'));
  const [sellerOrders, setSellerOrders] = useState<SellerOrder[]>([]);
  const [commissionLedgers, setCommissionLedgers] = useState<CommissionLedger[]>([]);
  const [sellerPayouts, setSellerPayouts] = useState<SellerPayout[]>([]);

  const [isAdminMode, setIsAdminMode] = useState<boolean>(false);
  const [activeTab, setActiveTabState] = useState<'store' | 'catalog' | 'tracking' | 'account' | 'admin' | 'seller-portal' | 'rider-portal'>('store');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleSelection | null>(null);
  const [selectedProductModal, setSelectedProductModal] = useState<Product | null>(null);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState<boolean>(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isSellerModalOpen, setIsSellerModalOpen] = useState<boolean>(false);
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState<boolean>(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState<boolean>(false);
  const [activeTrackingOrderId, setActiveTrackingOrderId] = useState<string | null>('ME-8492');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discount: number } | null>(null);

  const refreshFromDjango = useCallback(async () => {
    try {
      const res = await djangoApi.bootstrap();
      if (!res.ok || !res.data) return false;

      setIsDjangoConnected(true);
      setAdminClaimed(Boolean(res.data.adminClaimed));
      setEnvPasscodeConfigured(Boolean(res.data.envPasscodeConfigured));

      if (Array.isArray(res.data.categories) && res.data.categories.length > 0) {
        setCategories(res.data.categories);
      }
      if (Array.isArray(res.data.allCategories) && res.data.allCategories.length > 0) {
        setAllCategories(res.data.allCategories);
      } else if (Array.isArray(res.data.categories) && res.data.categories.length > 0) {
        setAllCategories(res.data.categories);
      }
      if (typeof res.data.totalProductsCount === 'number') {
        setTotalProductsCount(res.data.totalProductsCount);
      }
      if (Array.isArray(res.data.brands)) {
        setCatalogBrands(res.data.brands);
      }
      if (Array.isArray(res.data.products) && res.data.products.length > 0) {
        setProducts(
          res.data.products.map(p => ({
            ...p,
            image: resolveImage(p.image, p.id),
          }))
        );
      }
      if (Array.isArray(res.data.sellers)) {
        setSellers(res.data.sellers);
      }
      if (Array.isArray(res.data.orders)) {
        setOrders(res.data.orders.map(normalizeOrderImages));
      }
      if (Array.isArray(res.data.sellerOrders)) {
        setSellerOrders(res.data.sellerOrders);
      }
      if (Array.isArray(res.data.commissionLedgers)) {
        setCommissionLedgers(res.data.commissionLedgers);
      }
      if (Array.isArray(res.data.sellerPayouts)) {
        setSellerPayouts(res.data.sellerPayouts);
      }
      if (res.data.user !== undefined) {
        setCurrentUser(res.data.user);
      }
      return true;
    } catch (err) {
      console.warn('Django bootstrap offline fallback:', err);
      setIsDjangoConnected(false);
      return false;
    }
  }, []);

  useEffect(() => {
    refreshFromDjango();
  }, [refreshFromDjango]);

  const scrollToSection = useCallback((sectionId: string) => {
    setIsAdminMode(false);
    setActiveTabState('store');
    setIsTrackingModalOpen(false);
    setIsAccountModalOpen(false);

    const cleanId = sectionId.replace(/^#/, '');
    const performScroll = () => {
      const el = document.getElementById(cleanId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (cleanId === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    requestAnimationFrame(() => {
      setTimeout(performScroll, 60);
    });
  }, []);

  const setActiveTab = useCallback((tab: 'store' | 'catalog' | 'tracking' | 'account' | 'admin' | 'seller-portal' | 'rider-portal') => {
    if (tab === 'catalog') {
      scrollToSection('catalog');
      return;
    }
    if (tab === 'tracking') {
      setIsAccountModalOpen(false);
      setIsTrackingModalOpen(true);
      return;
    }
    if (tab === 'account') {
      setIsTrackingModalOpen(false);
      setIsAccountModalOpen(true);
      return;
    }
    setIsTrackingModalOpen(false);
    setIsAccountModalOpen(false);
    setActiveTabState(tab);
  }, [scrollToSection]);

  const currentSellerProfile: SellerProfile | null = React.useMemo(() => {
    if (!currentUser) return null;
    if (currentUser.sellerProfile) return currentUser.sellerProfile;
    const match = sellers.find(s => s.id === currentUser.id || s.supportEmail.toLowerCase() === currentUser.email.toLowerCase());
    if (match) return match;
    if (currentUser.isAdmin || currentUser.role === 'seller' || currentUser.isSeller) {
      return sellers[0] || null;
    }
    return null;
  }, [currentUser, sellers]);

  useEffect(() => {
    if (!supabase || isDjangoConnected) return;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const u = session.user;
        setCurrentUser(prev =>
          prev || {
            id: u.id,
            email: u.email || '',
            name: u.user_metadata?.full_name || u.email?.split('@')[0] || 'Customer',
            phone: u.user_metadata?.phone || '',
            isAdmin: false,
            role: 'customer',
            isSeller: false,
            savedOrdersCount: 0,
          }
        );
      }
    });
  }, [isDjangoConnected]);

  useEffect(() => {
    localStorage.setItem('mesam_cart', JSON.stringify(cart));
  }, [cart]);

  const cartTotal = cart.reduce((sum, item) => sum + (item.variation?.price ?? item.product.price) * item.quantity, 0);
  const cartItemCount = cart.reduce((count, item) => count + item.quantity, 0);

  const signIn = async (email: string, pass: string): Promise<AuthResponse> => {
    const res = await djangoApi.login({ email, password: pass });
    if (res.ok && res.data.success && res.data.token && res.data.user) {
      setAuthToken(res.data.token);
      setCurrentUser(res.data.user);
      await refreshFromDjango();
      return { success: true };
    }
    if (res.status >= 400 && res.data.error) {
      return { success: false, error: res.data.error };
    }

    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass });
      if (error) return { success: false, error: error.message };
      if (data.user) {
        const u = data.user;
        setCurrentUser({
          id: u.id,
          email: u.email || email,
          name: u.user_metadata?.full_name || email.split('@')[0],
          phone: u.user_metadata?.phone || '',
          isAdmin: Boolean(u.user_metadata?.is_admin),
          savedOrdersCount: 0,
        });
        return { success: true };
      }
    }

    return { success: false, error: res.data.error || 'Unable to sign in. Verify your credentials.' };
  };

  const signUp = async (email: string, pass: string, fullName: string, phone?: string): Promise<AuthResponse> => {
    const res = await djangoApi.register({ email, password: pass, fullName, phone });
    if (res.ok && res.data.success && res.data.token && res.data.user) {
      setAuthToken(res.data.token);
      setCurrentUser(res.data.user);
      await refreshFromDjango();
      return { success: true, message: res.data.message || 'Account registered successfully!' };
    }
    if (res.status >= 400 && res.data.error) {
      return { success: false, error: res.data.error };
    }

    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: pass,
        options: { data: { full_name: fullName, phone: phone || '', is_admin: false } },
      });
      if (error) return { success: false, error: error.message };
      if (data.user) {
        setCurrentUser({
          id: data.user.id,
          email,
          name: fullName,
          phone: phone || '',
          isAdmin: false,
          savedOrdersCount: 0,
        });
        return { success: true, message: 'Account registered successfully!' };
      }
    }

    return { success: false, error: res.data.error || 'Registration failed.' };
  };

  const signOut = async () => {
    await djangoApi.logout().catch(() => undefined);
    setAuthToken(null);
    if (supabase) {
      await supabase.auth.signOut().catch(() => undefined);
    }
    setCurrentUser(null);
    setIsAdminMode(false);
    setIsAccountModalOpen(false);
    setActiveTabState('store');
    await refreshFromDjango();
  };

  const resetPassword = async (email: string): Promise<AuthResponse> => {
    const res = await djangoApi.resetPassword(email);
    let supabaseError: string | undefined;
    if (supabase) {
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email);
        if (error) supabaseError = error.message;
      } catch {
        // Optional Supabase Auth fallback should not block primary Django reset flow.
      }
    }
    if (res.ok) {
      return { success: true, message: res.data.message || 'Password reset link dispatched.' };
    }
    if (supabase && !supabaseError) {
      return { success: true, message: 'Password reset link dispatched.' };
    }
    return { success: false, error: res.data.error || supabaseError || 'Unable to send reset request.' };
  };

  const claimAdminAccount = async (email: string, password: string, fullName?: string): Promise<AuthResponse> => {
    const res = await djangoApi.claimAdmin({ email, password, fullName });
    if (res.ok && res.data.success && res.data.token && res.data.user) {
      setAuthToken(res.data.token);
      setCurrentUser(res.data.user);
      setAdminClaimed(true);
      await refreshFromDjango();
      return { success: true, message: 'Administrator account activated.' };
    }
    return { success: false, error: res.data.error || 'Could not activate administrator account.' };
  };

  const updateUserProfile = async (updated: Partial<CustomerUser>) => {
    if (!currentUser) return;
    const res = await djangoApi.updateProfile(updated);
    if (res.ok && res.data.user) {
      setCurrentUser(res.data.user);
    } else {
      setCurrentUser({ ...currentUser, ...updated });
    }
    if (supabase) {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.id) {
        await supabase.from('profiles').upsert({
          id: session.user.id,
          email: updated.email || currentUser.email,
          full_name: updated.name || currentUser.name,
          phone: updated.phone || currentUser.phone,
          address: updated.address || currentUser.address,
          city: updated.city || currentUser.city,
          postal_code: updated.postalCode || currentUser.postalCode,
          updated_at: new Date().toISOString(),
        });
      }
    }
  };

  const addToCart = (product: Product, quantity = 1, variation?: ProductVariation): { success: boolean; message?: string } => {
    const activeVariations = (product.variations || []).filter(v => v.isActive !== false);
    let chosenVariation = variation;
    if (!chosenVariation && activeVariations.length > 0) {
      chosenVariation = activeVariations.find(v => v.stock > 0) || activeVariations[0];
    }

    const currentStock = chosenVariation ? chosenVariation.stock : product.stock;
    if (currentStock <= 0) {
      return { success: false, message: 'This item or selected option is currently out of stock.' };
    }

    const targetVarId = chosenVariation?.id;
    const existing = cart.find(item => item.product.id === product.id && item.variation?.id === targetVarId);
    const existingQty = existing ? existing.quantity : 0;
    if (existingQty + quantity > currentStock) {
      return {
        success: false,
        message: `Only ${currentStock} units available in stock. You already have ${existingQty} in your cart.`,
      };
    }

    setCart(prev => {
      const idx = prev.findIndex(item => item.product.id === product.id && item.variation?.id === targetVarId);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + quantity, variation: chosenVariation };
        return copy;
      }
      return [...prev, { product, quantity, variation: chosenVariation }];
    });

    setIsCartDrawerOpen(true);
    return { success: true };
  };

  const updateCartQuantity = (productId: string, quantity: number, variationId?: string) => {
    if (quantity <= 0) {
      removeFromCart(productId, variationId);
      return;
    }
    const existingItem = cart.find(item => item.product.id === productId && (variationId ? item.variation?.id === variationId : !item.variation?.id || item.variation?.id === variationId));
    const product = products.find(p => p.id === productId) || existingItem?.product;
    if (!product) return;
    const variation = variationId
      ? product.variations?.find(v => v.id === variationId) || existingItem?.variation
      : existingItem?.variation;
    const maxStock = variation ? variation.stock : product.stock;
    const clamped = Math.min(quantity, Math.max(1, maxStock));
    setCart(prev =>
      prev.map(item =>
        item.product.id === productId && item.variation?.id === (variationId ?? item.variation?.id)
          ? { ...item, quantity: clamped }
          : item
      )
    );
  };

  const removeFromCart = (productId: string, variationId?: string) => {
    setCart(prev =>
      prev.filter(item => {
        if (item.product.id !== productId) return true;
        if (variationId !== undefined) return item.variation?.id !== variationId;
        return false;
      })
    );
  };

  const clearCart = () => {
    setCart([]);
    setAppliedPromo(null);
  };

  const placeOrder = async (
    address: ShippingAddress,
    paymentMethod: PaymentMethod,
    promoDiscount = 0,
    paymentDetails?: { transactionReference?: string; senderAccount?: string; notes?: string }
  ): Promise<Order> => {
    const res = await djangoApi.createOrder({
      items: cart.map(ci => ({
        productId: ci.product.id,
        variationId: ci.variation?.id || null,
        quantity: ci.quantity,
      })),
      shippingAddress: address,
      paymentMethod,
      promoCode: appliedPromo?.code || '',
      paymentDetails,
    });

    if (res.ok && res.data.order) {
      const createdOrder = normalizeOrderImages(res.data.order);
      setOrders(prev => [createdOrder, ...prev.filter(o => o.id !== createdOrder.id)]);
      if (createdOrder.sellerOrders) {
        setSellerOrders(prev => [...createdOrder.sellerOrders!, ...prev]);
      }
      await refreshFromDjango();
      clearCart();
      setIsCheckoutModalOpen(false);
      setActiveTrackingOrderId(createdOrder.id);
      setIsTrackingModalOpen(true);
      return createdOrder;
    }

    if (res.status >= 400 && res.data.error) {
      throw new Error(res.data.error);
    }

    const sellerGroups: Record<string, CartItem[]> = {};
    cart.forEach(item => {
      const sId = item.product.sellerId || 'seller-mesam-direct';
      if (!sellerGroups[sId]) sellerGroups[sId] = [];
      sellerGroups[sId].push(item);
    });
    const uniqueSellerIds = Object.keys(sellerGroups);
    const perSellerShippingFee = PER_SELLER_SHIPPING_USD;
    const effectiveDiscount = promoDiscount > 0 ? promoDiscount : (appliedPromo?.discount || 0);
    const totalShippingFee = Number((Math.max(1, uniqueSellerIds.length) * perSellerShippingFee).toFixed(2));
    const rawTotal = cart.reduce((sum, item) => sum + (item.variation?.price ?? item.product.price) * item.quantity, 0);
    const finalTotal = Math.max(0, rawTotal + totalShippingFee - effectiveDiscount);

    const orderId = `ME-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: Order = {
      id: orderId,
      userId: currentUser ? currentUser.id : `guest-${Date.now()}`,
      items: cart.map(item => {
        const unitPrice = item.variation?.price ?? item.product.price;
        return {
          productId: item.product.id,
          productName: item.product.name,
          productImage: item.variation?.image || item.product.image,
          variationId: item.variation?.id || null,
          variationName: item.variation?.name || null,
          sku: item.variation?.sku || item.product.sku || '',
          price: unitPrice,
          quantity: item.quantity,
          sellerId: item.product.sellerId,
          sellerName: item.product.sellerName,
          commissionRate: 0.05,
          commissionAmount: Number((unitPrice * item.quantity * 0.05).toFixed(2)),
        };
      }),
      totalAmount: Number(finalTotal.toFixed(2)),
      shippingFee: totalShippingFee,
      discountAmount: effectiveDiscount,
      status: 'Pending',
      paymentMethod,
      paymentStatus: 'Pending Verification',
      shippingAddress: address,
      createdAt: new Date().toISOString(),
      trackingNumber: `TCS-${Math.floor(10000000 + Math.random() * 90000000)}PK`,
      estimatedDelivery: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      statusHistory: [{ status: 'Pending', timestamp: new Date().toLocaleString(), note: `Order placed via ${paymentMethod}` }],
    };

    setOrders(prev => [newOrder, ...prev]);
    clearCart();
    setIsCheckoutModalOpen(false);
    setActiveTrackingOrderId(newOrder.id);
    setIsTrackingModalOpen(true);
    return newOrder;
  };

  const trackOrderById = async (orderId: string): Promise<{ order?: Order; error?: string }> => {
    const cleanId = orderId.trim();
    if (!cleanId) return { error: 'Please enter an Order ID.' };

    const res = await djangoApi.trackOrder(cleanId);
    if (res.ok && res.data.order) {
      const normalized = normalizeOrderImages(res.data.order);
      setOrders(prev => {
        const exists = prev.some(o => o.id === normalized.id);
        return exists ? prev.map(o => (o.id === normalized.id ? normalized : o)) : [normalized, ...prev];
      });
      setActiveTrackingOrderId(normalized.id);
      return { order: normalized };
    }

    const localMatch = orders.find(o => o.id.toLowerCase() === cleanId.toLowerCase()) ||
      INITIAL_ORDERS.find(o => o.id.toLowerCase() === cleanId.toLowerCase());
    if (localMatch && !isDjangoConnected) {
      return { order: localMatch };
    }

    return { error: res.data.error || `No order found matching "${cleanId}".` };
  };

  const applyForSeller = async (
    data: Omit<SellerProfile, 'id' | 'status' | 'rating' | 'totalCompletedOrders' | 'createdAt'>
  ): Promise<{ success: boolean; message: string }> => {
    const res = await djangoApi.applySeller(data);
    if (res.ok && res.data.seller) {
      const createdSeller = res.data.seller;
      setSellers(prev => [createdSeller, ...prev]);
      if (currentUser) {
        setCurrentUser(prev =>
          prev
            ? {
                ...prev,
                role: prev.isAdmin ? 'admin' : 'seller',
                isSeller: true,
                sellerProfile: createdSeller,
              }
            : null
        );
      }
      setIsSellerModalOpen(false);
      setActiveTabState('seller-portal');
      return { success: true, message: res.data.message || 'Seller application submitted for review.' };
    }
    return {
      success: false,
      message: res.data.error || 'Could not submit seller application. Please check all required fields.',
    };
  };

  const updateSubOrderStatus = async (
    subOrderId: string,
    status: SubOrderStatus,
    courierName?: string,
    trackingNumber?: string
  ): Promise<{ success: boolean; message: string }> => {
    const res = await djangoApi.updateSubOrderStatus(subOrderId, { status, courierName, trackingNumber });
    if (res.ok && res.data.sellerOrder) {
      await refreshFromDjango();
      return { success: true, message: `Sub-order ${subOrderId} status updated to ${status}.` };
    }
    return { success: false, message: res.data.error || 'Not authorized or unable to update parcel status.' };
  };

  const approveSellerKYC = async (sellerId: string): Promise<{ success: boolean; error?: string }> => {
    const res = await djangoApi.adminSellerKyc(sellerId, { status: 'approved' });
    if (res.ok) {
      await refreshFromDjango();
      return { success: true };
    }
    return { success: false, error: res.data.error || 'Failed to approve seller.' };
  };

  const rejectSellerKYC = async (sellerId: string, reason: string): Promise<{ success: boolean; error?: string }> => {
    const res = await djangoApi.adminSellerKyc(sellerId, { status: 'rejected', reason });
    if (res.ok) {
      await refreshFromDjango();
      return { success: true };
    }
    return { success: false, error: res.data.error || 'Failed to reject seller.' };
  };

  const recordSellerPayout = async (
    sellerId: string,
    amount: number,
    ibftReference: string,
    notes?: string
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await djangoApi.adminRecordPayout({ sellerId, amount, ibftReference, notes });
    if (res.ok) {
      await refreshFromDjango();
      return { success: true };
    }
    return { success: false, error: res.data.error || 'Failed to record seller payout.' };
  };

  const matureEscrowLedgers = async (): Promise<{ success: boolean; maturedCount?: number; error?: string }> => {
    const res = await djangoApi.adminMatureEscrow();
    if (res.ok) {
      await refreshFromDjango();
      return { success: true, maturedCount: res.data.maturedCount ?? 0 };
    }
    return { success: false, error: res.data.error || 'Unable to check escrow maturation.' };
  };

  const switchUserRole = (role: UserRole) => {
    if (role === 'admin') {
      setIsAdminMode(true);
      setActiveTabState('admin');
    } else if (role === 'rider') {
      setIsAdminMode(false);
      setActiveTabState('rider-portal');
    } else if (role === 'seller') {
      setIsAdminMode(false);
      setActiveTabState('seller-portal');
    } else {
      setIsAdminMode(false);
      setActiveTabState('store');
    }
  };

  const mergeOrderDeliveryAssignments = useCallback((orderId: string, assignments: DeliveryAssignment[]) => {
    setOrders(prev =>
      prev.map(o => (o.id.toLowerCase() === orderId.toLowerCase() ? { ...o, deliveryAssignments: assignments } : o))
    );
  }, []);

  const submitPaymentProof = async (
    orderId: string,
    transactionReference: string,
    senderAccount?: string,
    notes?: string
  ): Promise<{ success: boolean; message: string }> => {
    const res = await djangoApi.submitPaymentProof(orderId, { transactionReference, senderAccount, notes });
    if (res.ok && res.data.order) {
      const updated = normalizeOrderImages(res.data.order);
      setOrders(prev => prev.map(o => (o.id === updated.id ? updated : o)));
      return { success: true, message: res.data.message || 'Transaction reference submitted for verification.' };
    }
    return { success: false, message: res.data.error || 'Failed to submit transaction reference.' };
  };

  const verifyPaymentRecord = async (orderId: string, isApproved: boolean, adminNotes?: string): Promise<{ success: boolean; error?: string }> => {
    const res = await djangoApi.adminVerifyPayment(orderId, { isApproved, adminNotes });
    if (res.ok) {
      await refreshFromDjango();
      return { success: true };
    }
    return { success: false, error: res.data.error || 'Unable to verify payment record.' };
  };

  const updateOrderStatus = async (orderId: string, newStatus: OrderStatus, note?: string): Promise<{ success: boolean; error?: string }> => {
    const res = await djangoApi.adminUpdateOrderStatus(orderId, { status: newStatus, note });
    if (res.ok) {
      await refreshFromDjango();
      return { success: true };
    }
    return { success: false, error: res.data.error || 'Unable to update order status.' };
  };

  const addProduct = async (newProduct: Omit<Product, 'id'>): Promise<{ success: boolean; error?: string }> => {
    const res = await djangoApi.adminCreateProduct(newProduct);
    if (res.ok) {
      await refreshFromDjango();
      return { success: true };
    }
    return { success: false, error: res.data.error || 'Unable to add product.' };
  };

  const editProduct = async (productId: string, updatedFields: Partial<Product>): Promise<{ success: boolean; error?: string }> => {
    const res = await djangoApi.adminEditProduct(productId, updatedFields);
    if (res.ok) {
      await refreshFromDjango();
      return { success: true };
    }
    return { success: false, error: res.data.error || 'Unable to update product.' };
  };

  const deleteProduct = async (productId: string): Promise<{ success: boolean; error?: string }> => {
    const res = await djangoApi.adminDeleteProduct(productId);
    if (res.ok) {
      setCart(prev => prev.filter(item => item.product.id !== productId));
      await refreshFromDjango();
      return { success: true };
    }
    return { success: false, error: res.data.error || 'Unable to delete product.' };
  };

  const updateInventoryStock = async (productId: string, newStock: number, newPrice?: number): Promise<{ success: boolean; error?: string }> => {
    const res = await djangoApi.adminEditProduct(productId, {
      stock: Math.max(0, newStock),
      ...(newPrice !== undefined ? { price: newPrice } : {}),
    });
    if (res.ok) {
      await refreshFromDjango();
      return { success: true };
    }
    return { success: false, error: res.data.error || 'Unable to update inventory stock.' };
  };

  const addCategory = async (
    name: string,
    description: string,
    parentId?: string | null
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await djangoApi.adminCreateCategory({ name, description, parentId });
    if (res.ok) {
      await refreshFromDjango();
      return { success: true };
    }
    return { success: false, error: res.data.error || 'Unable to create category.' };
  };

  const submitContactInquiry = async (payload: {
    name: string;
    email: string;
    phone?: string;
    vehicleInfo?: string;
    subject: string;
    message: string;
  }) => {
    const res = await djangoApi.submitContact(payload);
    if (res.ok && res.data.success) {
      return {
        success: true,
        message: res.data.message,
        inquiryId: res.data.inquiry?.id,
      };
    }
    return {
      success: false,
      error: res.data.error || 'Could not submit inquiry right now. Please try again.',
    };
  };

  const resetAllDemoData = () => {
    djangoApi.adminResetDemo().then(() => {
      localStorage.removeItem('mesam_cart');
      setCart([]);
      refreshFromDjango();
    });
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        categories,
        allCategories,
        totalProductsCount,
        catalogBrands,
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
        isTrackingModalOpen,
        isAccountModalOpen,
        activeTrackingOrderId,
        cartTotal,
        cartItemCount,
        appliedPromo,
        setAppliedPromo,
        isSupabaseActive,
        isDjangoConnected,
        adminClaimed,
        envPasscodeConfigured,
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
        setIsTrackingModalOpen,
        setIsAccountModalOpen,
        setActiveTrackingOrderId,
        scrollToSection,
        signIn,
        signUp,
        signOut,
        resetPassword,
        claimAdminAccount,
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
        refreshCatalog: refreshFromDjango,
        placeOrder,
        trackOrderById,
        submitPaymentProof,
        verifyPaymentRecord,
        updateOrderStatus,
        mergeOrderDeliveryAssignments,
        submitContactInquiry,
        addProduct,
        editProduct,
        deleteProduct,
        updateInventoryStock,
        addCategory,
        resetAllDemoData,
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
