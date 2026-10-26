/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { FeaturedShowcase } from './components/FeaturedShowcase';
import { ProductCatalog } from './components/ProductCatalog';
import { OrderTrackingView } from './components/OrderTrackingView';
import { CustomerAccountView } from './components/CustomerAccountView';
import { AdminDashboard } from './components/AdminDashboard';
import { SellerDashboardView } from './components/SellerDashboardView';
import { SellerApplicationModal } from './components/SellerApplicationModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { AuthModal } from './components/AuthModal';
import { Footer } from './components/Footer';

const AppContent: React.FC = () => {
  const { activeTab, isAdminMode } = useStore();

  return (
    <div className="min-h-screen flex flex-col bg-neutral-950 text-neutral-100 selection:bg-cyan-500 selection:text-black">
      {/* Top Bar Navigation (Strict 3-Zone Top Bar Contract) */}
      <Navbar />

      {/* Main Content Router */}
      <main className="flex-1">
        {isAdminMode || activeTab === 'admin' ? (
          <AdminDashboard />
        ) : activeTab === 'seller-portal' ? (
          <SellerDashboardView />
        ) : activeTab === 'catalog' ? (
          <ProductCatalog />
        ) : activeTab === 'tracking' ? (
          <OrderTrackingView />
        ) : activeTab === 'account' ? (
          <CustomerAccountView />
        ) : (
          /* Default Storefront Home */
          <div>
            <Hero />
            <FeaturedShowcase />
          </div>
        )}
      </main>

      {/* Floating Drawers & Overlays */}
      <ProductDetailModal />
      <CartDrawer />
      <CheckoutModal />
      <AuthModal />
      <SellerApplicationModal />

      {/* Comprehensive Footer with PRD Acknowledgement */}
      <Footer />
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <AppContent />
    </StoreProvider>
  );
}

