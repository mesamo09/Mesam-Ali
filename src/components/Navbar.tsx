import React from 'react';
import { useStore } from '../context/StoreContext';
import { ShoppingBag, ShieldCheck, Car, Search, User, Compass } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { 
    activeTab, 
    setActiveTab, 
    cartItemCount, 
    setIsCartDrawerOpen, 
    isAdminMode, 
    setIsAdminMode,
    orders
  } = useStore();

  const pendingOrdersCount = orders.filter(o => o.status === 'Pending' || o.status === 'Processing').length;

  return (
    <header className="sticky top-0 z-40 w-full bg-neutral-950/90 backdrop-blur-md border-b border-neutral-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Zone 1: Single text element wordmark */}
        <button
          onClick={() => {
            setActiveTab('store');
            setIsAdminMode(false);
          }}
          className="text-left group cursor-pointer focus:outline-none"
        >
          <span className="font-display text-xl font-bold tracking-tight text-white group-hover:text-cyan-400 transition-colors">
            MESAM ENTERPRISES
          </span>
        </button>

        {/* Zone 2: 4-5 clean text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-300">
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

        {/* Zone 3: 1-2 primary actions */}
        <div className="flex items-center gap-3">
          {/* Admin Switcher */}
          <button
            onClick={() => {
              setIsAdminMode(!isAdminMode);
              if (!isAdminMode) setActiveTab('admin');
              else setActiveTab('store');
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              isAdminMode 
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30' 
                : 'bg-neutral-900 text-neutral-300 border border-neutral-700 hover:text-white hover:border-neutral-600'
            }`}
            title="Toggle between Customer Storefront and Store Administrator Portal (PRD Section 7.2)"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            <span>{isAdminMode ? 'Exit Admin' : 'Admin Portal'}</span>
            {pendingOrdersCount > 0 && !isAdminMode && (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse ml-0.5" />
            )}
          </button>

          {/* Cart Trigger */}
          <button
            onClick={() => setIsCartDrawerOpen(true)}
            className="relative px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-neutral-600 text-white rounded-md text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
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
