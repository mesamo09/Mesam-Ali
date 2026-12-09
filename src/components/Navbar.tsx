import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import {
  ShoppingBag,
  Menu,
  X,
  User,
  ShieldCheck,
  LogIn,
  LogOut,
  PackageSearch,
  Store,
  Truck,
  Navigation
} from 'lucide-react';

const SECTION_LINKS: { id: string; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'categories', label: 'Categories' },
  { id: 'products', label: 'Products' },
  { id: 'why-choose-us', label: 'Why Us' },
  { id: 'contact', label: 'Contact' },
];

export const Navbar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    scrollToSection,
    cartItemCount,
    setIsCartDrawerOpen,
    isAdminMode,
    setIsAdminMode,
    currentUser,
    setIsAuthModalOpen,
    setIsTrackingModalOpen,
    setIsAccountModalOpen,
    signOut,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('home');

  useEffect(() => {
    if (isAdminMode || activeTab === 'admin' || activeTab === 'seller-portal' || activeTab === 'rider-portal') {
      return;
    }

    const handleScroll = () => {
      const scrollY = window.scrollY + 130;
      let current = 'home';
      for (const link of SECTION_LINKS) {
        const el = document.getElementById(link.id);
        if (el && el.offsetTop <= scrollY) {
          current = link.id;
        }
      }
      setActiveSection(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isAdminMode, activeTab]);

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    e.preventDefault();
    setActiveSection(sectionId);
    scrollToSection(sectionId);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full shadow-xs">
      {/* Black Utility Bar (#0B0D0C) */}
      <div className="bg-[#0B0D0C] text-[#FFFFFF] border-b border-[#1E221F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4 text-[11px]">
          <div className="flex items-center gap-2 text-[#D5DBD2] truncate">
            <Truck className="w-3.5 h-3.5 text-[#75B900] shrink-0" />
            <span className="truncate">
              Nationwide Pakistan Dispatch <span className="hidden sm:inline text-[#8B948D]">·</span>{' '}
              <span className="hidden sm:inline font-mono text-[#75B900]">Use code MESAM10 or BUITEMS15</span>
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsTrackingModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 text-[#E5EAE2] hover:text-[#75B900] transition-colors whitespace-nowrap cursor-pointer"
            >
              <PackageSearch className="w-3.5 h-3.5 text-[#75B900]" />
              <span>Track Order</span>
            </button>

            <span className="text-[#2D332E]" aria-hidden="true">|</span>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsAdminMode(false);
                setActiveTab(activeTab === 'seller-portal' ? 'store' : 'seller-portal');
              }}
              className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'seller-portal' && !isAdminMode
                  ? 'text-[#75B900] font-semibold'
                  : 'text-[#E5EAE2] hover:text-[#75B900]'
              }`}
            >
              <Store className="w-3.5 h-3.5 text-[#75B900]" />
              <span>Seller Portal</span>
            </button>

            <span className="text-[#2D332E]" aria-hidden="true">|</span>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsAdminMode(false);
                setActiveTab(activeTab === 'rider-portal' ? 'store' : 'rider-portal');
              }}
              className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'rider-portal' && !isAdminMode
                  ? 'text-[#75B900] font-semibold'
                  : 'text-[#E5EAE2] hover:text-[#75B900]'
              }`}
            >
              <Navigation className="w-3.5 h-3.5 text-[#75B900]" />
              <span>Rider Portal</span>
            </button>

            <span className="text-[#2D332E]" aria-hidden="true">|</span>

            {currentUser ? (
              <div className="flex items-center gap-3">
                {currentUser.isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextAdmin = !(isAdminMode || activeTab === 'admin');
                      setIsAdminMode(nextAdmin);
                      setActiveTab(nextAdmin ? 'admin' : 'store');
                    }}
                    className={`inline-flex items-center gap-1 font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      isAdminMode || activeTab === 'admin'
                        ? 'text-[#75B900]'
                        : 'text-[#E5EAE2] hover:text-[#75B900]'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#75B900]" />
                    <span>{isAdminMode || activeTab === 'admin' ? 'Exit Admin' : 'Admin'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsAccountModalOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[#FFFFFF] hover:text-[#75B900] transition-colors whitespace-nowrap cursor-pointer"
                  title={`Signed in as ${currentUser.email}`}
                >
                  <User className="w-3.5 h-3.5 text-[#75B900]" />
                  <span className="max-w-[90px] truncate">{currentUser.name.split(' ')[0]}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-[#FFFFFF] hover:text-[#75B900] transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-[#75B900]" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Clean White Main Navigation Bar (#FFFFFF) */}
      <div className="bg-[#FFFFFF]/98 backdrop-blur-md border-b border-[#E3E7E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="#home"
            onClick={(e) => handleAnchorClick(e, 'home')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0 whitespace-nowrap py-2 group"
          >
            <span className="w-2.5 h-6 rounded-xs bg-[#75B900] shrink-0" aria-hidden="true" />
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0B0D0C] group-hover:text-[#171A18] transition-colors">
              Mesam Enterprises
            </span>
          </a>

          <nav aria-label="Primary sections" className="hidden lg:flex items-center gap-7 text-sm font-medium">
            {SECTION_LINKS.map((item) => {
              const isActive = !isAdminMode && activeTab !== 'seller-portal' && activeTab !== 'rider-portal' && activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => handleAnchorClick(e, item.id)}
                  className={`whitespace-nowrap shrink-0 py-5 border-b-2 transition-colors ${
                    isActive
                      ? 'text-[#0B0D0C] font-semibold border-[#75B900]'
                      : 'text-[#4E5550] hover:text-[#0B0D0C] border-transparent hover:border-[#75B900]/45'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsCartDrawerOpen(true)}
              className="px-4 py-2 bg-[#75B900] hover:bg-[#66A300] text-[#0B0D0C] rounded-lg text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
              aria-label={`Open shopping cart with ${cartItemCount} items`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Cart</span>
              <span className="bg-[#0B0D0C] text-[#FFFFFF] px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums">
                {cartItemCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#F3F5F2] border border-[#D7DDD3] text-[#0B0D0C] hover:bg-[#E7ECE4] transition-colors cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile sections"
          className="lg:hidden border-b border-[#E3E7E0] bg-[#FFFFFF] px-4 py-4 space-y-1.5 shadow-lg"
        >
          {SECTION_LINKS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleAnchorClick(e, item.id)}
                className={`block w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#F3F5F2] text-[#0B0D0C] font-semibold border-l-4 border-[#75B900]'
                    : 'text-[#4E5550] hover:bg-[#F3F5F2] hover:text-[#0B0D0C]'
                }`}
              >
                {item.label}
              </a>
            );
          })}

          <div className="pt-3 mt-3 border-t border-[#E3E7E0] space-y-1.5">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsTrackingModalOpen(true);
              }}
              className="w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#0B0D0C] hover:bg-[#F3F5F2] flex items-center gap-2 cursor-pointer"
            >
              <PackageSearch className="w-4 h-4 text-[#4A7700]" />
              <span>Track Order</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsAdminMode(false);
                setActiveTab('seller-portal');
              }}
              className="w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#0B0D0C] hover:bg-[#F3F5F2] flex items-center gap-2 cursor-pointer"
            >
              <Store className="w-4 h-4 text-[#4A7700]" />
              <span>Seller Portal</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsAdminMode(false);
                setActiveTab('rider-portal');
              }}
              className="w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#0B0D0C] hover:bg-[#F3F5F2] flex items-center gap-2 cursor-pointer"
            >
              <Navigation className="w-4 h-4 text-[#4A7700]" />
              <span>Rider Portal</span>
            </button>

            {currentUser ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIsAccountModalOpen(true);
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#0B0D0C] hover:bg-[#F3F5F2] flex items-center gap-2 cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#4A7700]" />
                  <span>My Account ({currentUser.name.split(' ')[0]})</span>
                </button>
                {currentUser.isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      const nextAdmin = !isAdminMode;
                      setIsAdminMode(nextAdmin);
                      setActiveTab(nextAdmin ? 'admin' : 'store');
                    }}
                    className="w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#0B0D0C] hover:bg-[#F3F5F2] flex items-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#4A7700]" />
                    <span>{isAdminMode ? 'Exit Admin Portal' : 'Admin Portal'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    signOut();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsAuthModalOpen(true);
                }}
                className="w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-semibold text-[#0B0D0C] bg-[#75B900] hover:bg-[#66A300] flex items-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In / Register</span>
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
};
