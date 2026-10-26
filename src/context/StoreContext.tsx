import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  Product, 
  Category, 
  CartItem, 
  Order, 
  OrderStatus, 
  CustomerUser, 
  ShippingAddress, 
  PaymentMethod, 
  CategoryId 
} from '../types';
import { 
  CATEGORIES, 
  INITIAL_PRODUCTS, 
  INITIAL_ORDERS, 
  INITIAL_USER 
} from '../data/initialData';
import { resolveImage } from '../assets/images';

interface VehicleSelection {
  make: string;
  model: string;
  year: string;
}

interface StoreContextType {
  products: Product[];
  categories: Category[];
  cart: CartItem[];
  orders: Order[];
  currentUser: CustomerUser;
  isAdminMode: boolean;
  selectedVehicle: VehicleSelection | null;
  activeTab: 'store' | 'catalog' | 'tracking' | 'account' | 'admin';
  searchQuery: string;
  selectedCategory: CategoryId | 'all';
  selectedProductModal: Product | null;
  isCartDrawerOpen: boolean;
  isCheckoutModalOpen: boolean;
  activeTrackingOrderId: string | null;
  cartTotal: number;
  cartItemCount: number;

  // Setters & Navigation
  setActiveTab: (tab: 'store' | 'catalog' | 'tracking' | 'account' | 'admin') => void;
  setIsAdminMode: (isAdmin: boolean) => void;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (cat: CategoryId | 'all') => void;
  setSelectedVehicle: (vehicle: VehicleSelection | null) => void;
  setSelectedProductModal: (prod: Product | null) => void;
  setIsCartDrawerOpen: (open: boolean) => void;
  setIsCheckoutModalOpen: (open: boolean) => void;
  setActiveTrackingOrderId: (id: string | null) => void;

  // Cart operations
  addToCart: (product: Product, quantity?: number) => { success: boolean; message?: string };
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;

  // Checkout & Orders
  placeOrder: (address: ShippingAddress, paymentMethod: PaymentMethod, promoDiscount?: number) => Order;
  updateOrderStatus: (orderId: string, newStatus: OrderStatus, note?: string) => void;

  // Admin Product & Inventory Operations
  addProduct: (newProduct: Omit<Product, 'id'>) => void;
  editProduct: (productId: string, updatedFields: Partial<Product>) => void;
  deleteProduct: (productId: string) => void;
  updateInventoryStock: (productId: string, newStock: number, newPrice?: number) => void;
  addCategory: (name: string, description: string) => void;

  // User Profile
  updateUserProfile: (updated: Partial<CustomerUser>) => void;

  // Reset demo data
  resetAllDemoData: () => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Products
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('mesam_products');
    if (saved) {
      try { 
        const parsed: Product[] = JSON.parse(saved);
        // Ensure all product image URLs are resolved to Vite-bundled assets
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
  const [currentUser, setCurrentUser] = useState<CustomerUser>(() => {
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
  const [activeTrackingOrderId, setActiveTrackingOrderId] = useState<string | null>('ME-8492');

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
    localStorage.setItem('mesam_user', JSON.stringify(currentUser));
  }, [currentUser]);

  // Derived values
  const cartTotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const cartItemCount = cart.reduce((count, item) => count + item.quantity, 0);

  // Cart Handlers
  const addToCart = (product: Product, quantity = 1): { success: boolean; message?: string } => {
    // Check stock rule FR-12 / Section 17: "A product cannot be ordered when available stock is zero"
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
  const placeOrder = (
    address: ShippingAddress, 
    paymentMethod: PaymentMethod,
    promoDiscount = 0
  ): Order => {
    const rawTotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const shippingFee = rawTotal > 99 ? 0 : 9.99; // Free delivery over $99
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

    const newOrder: Order = {
      id: orderId,
      userId: currentUser.id,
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
      paymentStatus: paymentMethod === 'Cash on Delivery (COD)' ? 'Pending' : 'Paid',
      shippingAddress: address,
      createdAt: new Date().toISOString(),
      trackingNumber: `TCS-${Math.floor(10000000 + Math.random() * 90000000)}PK`,
      estimatedDelivery: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      statusHistory: [
        {
          status: 'Pending',
          timestamp: new Date().toLocaleString([], { hour12: false }),
          note: `Order placed successfully via ${paymentMethod}`
        }
      ]
    };

    setOrders(prev => [newOrder, ...prev]);
    clearCart();
    setIsCheckoutModalOpen(false);
    setActiveTrackingOrderId(newOrder.id);
    setActiveTab('tracking');

    setCurrentUser(prev => ({
      ...prev,
      name: address.fullName || prev.name,
      phone: address.phone || prev.phone,
      address: address.address || prev.address,
      city: address.city || prev.city,
      savedOrdersCount: prev.savedOrdersCount + 1
    }));

    return newOrder;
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
            paymentStatus: newStatus === 'Delivered' ? 'Paid' : ord.paymentStatus,
            statusHistory: [
              ...ord.statusHistory,
              { status: newStatus, timestamp, note: statusNote }
            ]
          };
        }
        return ord;
      })
    );
  };

  // Admin Product Operations
  const addProduct = (newProduct: Omit<Product, 'id'>) => {
    const id = `prod-${Date.now().toString().slice(-5)}`;
    const fullProduct: Product = {
      ...newProduct,
      id
    };
    setProducts(prev => [fullProduct, ...prev]);
  };

  const editProduct = (productId: string, updatedFields: Partial<Product>) => {
    setProducts(prev => 
      prev.map(p => p.id === productId ? { ...p, ...updatedFields } : p)
    );
  };

  const deleteProduct = (productId: string) => {
    setProducts(prev => prev.filter(p => p.id !== productId));
    setCart(prev => prev.filter(item => item.product.id !== productId));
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
  };

  const addCategory = (name: string, description: string) => {
    const id = name.toLowerCase().replace(/[^a-z0-9]/g, '-') as CategoryId;
    const newCat: Category = { id, name, description };
    setCategories(prev => [...prev, newCat]);
  };

  const updateUserProfile = (updated: Partial<CustomerUser>) => {
    setCurrentUser(prev => ({ ...prev, ...updated }));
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
        activeTrackingOrderId,
        cartTotal,
        cartItemCount,
        setActiveTab,
        setIsAdminMode,
        setSearchQuery,
        setSelectedCategory,
        setSelectedVehicle,
        setSelectedProductModal,
        setIsCartDrawerOpen,
        setIsCheckoutModalOpen,
        setActiveTrackingOrderId,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        placeOrder,
        updateOrderStatus,
        addProduct,
        editProduct,
        deleteProduct,
        updateInventoryStock,
        addCategory,
        updateUserProfile,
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
