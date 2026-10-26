import React from 'react';
import { useStore } from '../context/StoreContext';
import { ShoppingBag, ShieldCheck, Car, Search, User, Compass, LogIn, LogOut, Database, Store } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { 
    activeTab, 
    setActiveTab, 
    cartItemCount, 
    setIsCartDrawerOpen, 
    isAdminMode, 
    setIsAdminMode,
    orders,
    currentUser,
    setIsAuthModalOpen,
    signOut,
    isSupabaseActive,
    currentSellerProfile
  } = useStore();

  const pendingOrdersCount = orders.filter(o => o.status === 'Pending' || o.status === 'Processing').length;

  return (
    <header className="sticky top-0 z-40 w-full bg-neutral-950/90 backdrop-blur-md border-b border-neutral-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        
        {/* Zone 1: Single text element wordmark */}
        <button
          onClick={() => {
            setActiveTab('store');
            setIsAdminMode(false);
          }}
          className="text-left group cursor-pointer focus:outline-none shrink-0"
        >
          <span className="font-display text-xl font-bold tracking-tight text-white group-hover:text-cyan-400 transition-colors">
            MESAM ENTERPRISES
          </span>
        </button>

        {/* Zone 2: 4-5 clean text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-neutral-300">
          <button
            onClick={() => {
              setActiveTab('store');
              setIsAdminMode(false);
            }}
            className={`transition-colors hover:text-white cursor-pointer ${
              activeTab === 'store' && !isAdminMode ? 'text-cyan-400 font-semibold border-b-2 border-cyan-400 py-1' : ''
            }`}
          >
            Storefront
          </button>
          
          <button
            onClick={() => {
              setActiveTab('catalog');
              setIsAdminMode(false);
            }}
            className={`transition-colors hover:text-white cursor-pointer ${
              activeTab === 'catalog' && !isAdminMode ? 'text-cyan-400 font-semibold border-b-2 border-cyan-400 py-1' : ''
            }`}
          >
            All Accessories
          </button>

          <button
            onClick={() => {
              setActiveTab('tracking');
              setIsAdminMode(false);
            }}
            className={`transition-colors hover:text-white cursor-pointer ${
              activeTab === 'tracking' && !isAdminMode ? 'text-cyan-400 font-semibold border-b-2 border-cyan-400 py-1' : ''
            }`}
          >
            Track Order
          </button>

          <button
            onClick={() => {
              setActiveTab('seller-portal');
              setIsAdminMode(false);
            }}
            className={`transition-colors hover:text-white cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'seller-portal' && !isAdminMode ? 'text-cyan-400 font-semibold border-b-2 border-cyan-400 py-1' : ''
            }`}
          >
            <span>Seller Hub</span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-neutral-850 text-neutral-400 border border-neutral-750">
              5%
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab('account');
              setIsAdminMode(false);
            }}
            className={`transition-colors hover:text-white cursor-pointer ${
              activeTab === 'account' && !isAdminMode ? 'text-cyan-400 font-semibold border-b-2 border-cyan-400 py-1' : ''
            }`}
          >
            My Account
          </button>
        </nav>

        {/* Zone 3: Actions & Account */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Supabase status badge */}
          {isSupabaseActive && (
            <div 
              title="PostgreSQL Database Connected via Supabase" 
              className="hidden xl:flex items-center gap-1.5 px-2 py-1 rounded bg-emerald-950/60 border border-emerald-800 text-[10px] font-mono text-emerald-400"
            >
              <Database className="w-3 h-3" />
              <span>PostgreSQL RLS</span>
            </div>
          )}

          {/* Customer Auth Button */}
          {currentUser ? (
            <div className="flex items-center gap-1 bg-neutral-900 border border-neutral-800 rounded-lg p-0.5">
              <button
                onClick={() => {
                  setActiveTab('account');
                  setIsAdminMode(false);
                }}
                className="px-2.5 py-1 text-xs text-neutral-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
                title={`Logged in as ${currentUser.email}`}
              >
                <div className="w-4 h-4 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 flex items-center justify-center text-[10px] font-bold">
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
                <span className="max-w-[70px] sm:max-w-[110px] truncate font-medium text-xs">
                  {currentUser.name.split(' ')[0]}
                </span>
                {currentUser.isAdmin && (
                  <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1 rounded font-mono">ADM</span>
                )}
              </button>
              <button
                onClick={() => signOut()}
                className="p-1.5 text-neutral-500 hover:text-rose-400 rounded transition-colors cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="px-2.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 hover:text-white rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          )}

          {/* Seller Portal Quick Toggle */}
          <button
            onClick={() => {
              if (activeTab === 'seller-portal') {
                setActiveTab('store');
              } else {
                setActiveTab('seller-portal');
                setIsAdminMode(false);
              }
            }}
            className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'seller-portal' && !isAdminMode
                ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                : 'bg-neutral-900 text-neutral-300 border border-neutral-700 hover:text-white hover:border-neutral-600'
            }`}
            title="Independent Seller Portal & Order Dispatch"
          >
            <Store className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Seller Portal</span>
            <span className="sm:hidden">Seller</span>
          </button>

          {/* Admin Switcher */}
          <button
            onClick={() => {
              setIsAdminMode(!isAdminMode);
              if (!isAdminMode) setActiveTab('admin');
              else setActiveTab('store');
            }}
            className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              isAdminMode 
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30' 
                : 'bg-neutral-900 text-neutral-300 border border-neutral-700 hover:text-white hover:border-neutral-600'
            }`}
            title="Toggle between Customer Storefront and Store Administrator Portal"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">{isAdminMode ? 'Exit Admin' : 'Admin Portal'}</span>
            <span className="sm:hidden">{isAdminMode ? 'Exit' : 'Admin'}</span>
            {pendingOrdersCount > 0 && !isAdminMode && (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse ml-0.5" />
            )}
          </button>

          {/* Cart Trigger */}
          <button
            onClick={() => setIsCartDrawerOpen(true)}
            className="relative px-2.5 sm:px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-neutral-600 text-white rounded-md text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
            aria-label="View shopping cart"
          >
            <ShoppingBag className="w-4 h-4 text-cyan-400" />
            <span className="hidden sm:inline">Cart</span>
            <span className="bg-cyan-500 text-neutral-950 font-bold px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums">
              {cartItemCount}
            </span>
          </button>
        </div>

      </div>
    </header>
  );
};

