/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { AboutSection } from './components/AboutSection';
import { FeaturedShowcase } from './components/FeaturedShowcase';
import { ContactSection } from './components/ContactSection';
import { OrderTrackingView } from './components/OrderTrackingView';
import { CustomerAccountView } from './components/CustomerAccountView';
import { AdminDashboard } from './components/AdminDashboard';
import { SellerDashboardView } from './components/SellerDashboardView';
import { RiderDashboardView } from './components/RiderDashboardView';
import { SellerApplicationModal } from './components/SellerApplicationModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { AuthModal } from './components/AuthModal';
import { Footer } from './components/Footer';

const AppContent: React.FC = () => {
  const {
    activeTab,
    isAdminMode,
    setIsAdminMode,
    setActiveTab,
    isTrackingModalOpen,
    setIsTrackingModalOpen,
    isAccountModalOpen,
    setIsAccountModalOpen,
  } = useStore();

  useEffect(() => {
    if (isAdminMode || activeTab === 'admin' || activeTab === 'seller-portal' || activeTab === 'rider-portal') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [activeTab, isAdminMode]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isTrackingModalOpen) setIsTrackingModalOpen(false);
        if (isAccountModalOpen) setIsAccountModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isTrackingModalOpen, isAccountModalOpen, setIsTrackingModalOpen, setIsAccountModalOpen]);

  const showProtectedWorkspace =
    isAdminMode || activeTab === 'admin' || activeTab === 'seller-portal' || activeTab === 'rider-portal';

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#0B0D0C] selection:bg-[#75B900] selection:text-[#0B0D0C]">
      <Navbar />

      <main className="flex-1">
        {showProtectedWorkspace ? (
          <div className="bg-[#F3F5F2] min-h-[calc(100vh-7rem)]">
            <div className="bg-[#FFFFFF] border-b border-[#E3E7E0]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4">
                <span className="text-xs font-mono text-[#4E5550]">
                  {isAdminMode || activeTab === 'admin'
                    ? 'Protected Interface: Administrator Control Center'
                    : activeTab === 'rider-portal'
                    ? 'Protected Interface: Delivery Rider GPS Console'
                    : 'Protected Interface: Seller Fulfillment Portal'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsAdminMode(false);
                    setActiveTab('store');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0D0C] hover:bg-[#171A18] text-xs font-semibold text-[#FFFFFF] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#75B900]" />
                  <span>Back to One-Page Storefront</span>
                </button>
              </div>
            </div>
            {isAdminMode || activeTab === 'admin' ? (
              <AdminDashboard />
            ) : activeTab === 'rider-portal' ? (
              <RiderDashboardView />
            ) : (
              <SellerDashboardView />
            )}
          </div>
        ) : (
          <div>
            <Hero />
            <AboutSection />
            <FeaturedShowcase />
            <ContactSection />
          </div>
        )}
      </main>

      {isTrackingModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0B0D0C]/75 backdrop-blur-sm overflow-y-auto p-3 sm:p-6 flex items-start justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Order Tracking and Payment Verification"
          onClick={() => setIsTrackingModalOpen(false)}
        >
          <div
            className="relative w-full max-w-4xl bg-[#FFFFFF] text-[#0B0D0C] border border-[#E3E7E0] rounded-2xl shadow-2xl my-4 sm:my-8 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsTrackingModalOpen(false)}
              className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-[#F3F5F2] border border-[#D7DDD3] text-[#0B0D0C] hover:bg-[#E7ECE4] transition-colors cursor-pointer"
              aria-label="Close Order Tracking Modal"
            >
              <X className="w-4 h-4" />
            </button>
            <OrderTrackingView />
          </div>
        </div>
      )}

      {isAccountModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0B0D0C]/75 backdrop-blur-sm overflow-y-auto p-3 sm:p-6 flex items-start justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Customer Account and Order History"
          onClick={() => setIsAccountModalOpen(false)}
        >
          <div
            className="relative w-full max-w-5xl bg-[#FFFFFF] text-[#0B0D0C] border border-[#E3E7E0] rounded-2xl shadow-2xl my-4 sm:my-8 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsAccountModalOpen(false)}
              className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-[#F3F5F2] border border-[#D7DDD3] text-[#0B0D0C] hover:bg-[#E7ECE4] transition-colors cursor-pointer"
              aria-label="Close Customer Account Modal"
            >
              <X className="w-4 h-4" />
            </button>
            <CustomerAccountView />
          </div>
        </div>
      )}

      <ProductDetailModal />
      <CartDrawer />
      <CheckoutModal />
      <AuthModal />
      <SellerApplicationModal />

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
