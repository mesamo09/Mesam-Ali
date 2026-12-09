import React from 'react';
import { useStore } from '../context/StoreContext';
import { ShieldCheck, Truck, RotateCcw, Headphones, Mail, Phone, MapPin } from 'lucide-react';

export const Footer: React.FC = () => {
  const {
    setActiveTab,
    setIsAdminMode,
    setSelectedCategory,
    setIsSellerModalOpen,
    setIsTrackingModalOpen,
    setIsAccountModalOpen,
    scrollToSection,
  } = useStore();

  const handleSectionLink = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    e.preventDefault();
    scrollToSection(sectionId);
  };

  return (
    <footer id="footer" className="bg-[#0B0D0C] border-t border-[#1E221F] text-[#B5BEB7] text-xs">
      <div className="border-b border-[#1E221F] py-8 bg-[#171A18]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#75B900] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-[#FFFFFF] font-semibold text-xs mb-0.5">Vehicle Fitment Guarantee</h2>
              <p className="text-xs text-[#A3ACA6] leading-relaxed">Verified compatibility specifications for sedans, SUVs, and hatchbacks.</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-[#75B900] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-[#FFFFFF] font-semibold text-xs mb-0.5">Direct Parcel Dispatch</h2>
              <p className="text-xs text-[#A3ACA6] leading-relaxed">Tracked courier delivery from verified city hubs at Rs. 250 per seller parcel.</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <RotateCcw className="w-5 h-5 text-[#75B900] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-[#FFFFFF] font-semibold text-xs mb-0.5">Cash on Delivery & Digital Pay</h2>
              <p className="text-xs text-[#A3ACA6] leading-relaxed">Pay via COD, Meezan Bank IBFT, JazzCash, or Easypaisa with verification.</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Headphones className="w-5 h-5 text-[#75B900] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-[#FFFFFF] font-semibold text-xs mb-0.5">Customer & Fitment Support</h2>
              <p className="text-xs text-[#A3ACA6] leading-relaxed">Guidance on accessory specifications, installation, and order status.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-8">
        <div className="sm:col-span-2 md:col-span-4 space-y-3">
          <a
            href="#home"
            onClick={(e) => handleSectionLink(e, 'home')}
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#FFFFFF] hover:text-[#75B900] transition-colors"
          >
            <span className="w-2 h-5 rounded-xs bg-[#75B900] shrink-0" aria-hidden="true" />
            <span>Mesam Enterprises</span>
          </a>
          <p className="text-xs text-[#A3ACA6] leading-relaxed max-w-sm">
            Automotive accessories marketplace for interior styling, exterior protection, ceramic car care, lighting, and smart driving electronics.
          </p>

          <div className="pt-2 space-y-2 text-xs text-[#D5DBD2]">
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[#75B900] shrink-0" />
              <a href="mailto:support@mesamenterprises.pk" className="hover:text-[#75B900] transition-colors">
                support@mesamenterprises.pk
              </a>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-[#75B900] shrink-0" />
              <a href="tel:+923001234567" className="hover:text-[#75B900] transition-colors font-mono">
                +92 300 1234567
              </a>
            </div>
            <div className="flex items-center gap-2 text-[#A3ACA6]">
              <MapPin className="w-3.5 h-3.5 text-[#75B900] shrink-0" />
              <span>Quetta & Lahore Dispatch Hubs, Pakistan</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-2 space-y-3">
          <h3 className="text-xs font-mono font-semibold text-[#FFFFFF] uppercase tracking-wider">
            Sections
          </h3>
          <ul className="space-y-2">
            <li>
              <a href="#home" onClick={(e) => handleSectionLink(e, 'home')} className="hover:text-[#75B900] transition-colors">
                Home
              </a>
            </li>
            <li>
              <a href="#about" onClick={(e) => handleSectionLink(e, 'about')} className="hover:text-[#75B900] transition-colors">
                About Us
              </a>
            </li>
            <li>
              <a href="#products" onClick={(e) => handleSectionLink(e, 'products')} className="hover:text-[#75B900] transition-colors">
                Featured Gear
              </a>
            </li>
            <li>
              <a href="#why-choose-us" onClick={(e) => handleSectionLink(e, 'why-choose-us')} className="hover:text-[#75B900] transition-colors">
                Why Choose Us
              </a>
            </li>
            <li>
              <a href="#contact" onClick={(e) => handleSectionLink(e, 'contact')} className="hover:text-[#75B900] transition-colors">
                Contact
              </a>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3">
          <h3 className="text-xs font-mono font-semibold text-[#FFFFFF] uppercase tracking-wider">
            Categories
          </h3>
          <ul className="space-y-2">
            <li>
              <button
                type="button"
                onClick={() => { setSelectedCategory('interior'); scrollToSection('catalog'); }}
                className="hover:text-[#75B900] transition-colors cursor-pointer"
              >
                Interior Accessories
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => { setSelectedCategory('exterior'); scrollToSection('catalog'); }}
                className="hover:text-[#75B900] transition-colors cursor-pointer"
              >
                Exterior Accessories
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => { setSelectedCategory('cleaning'); scrollToSection('catalog'); }}
                className="hover:text-[#75B900] transition-colors cursor-pointer"
              >
                Cleaning & Detailing
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => { setSelectedCategory('electronics'); scrollToSection('catalog'); }}
                className="hover:text-[#75B900] transition-colors cursor-pointer"
              >
                Electronics & Gadgets
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => { setSelectedCategory('lighting'); scrollToSection('catalog'); }}
                className="hover:text-[#75B900] transition-colors cursor-pointer"
              >
                Lighting & Headlights
              </button>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3">
          <h3 className="text-xs font-mono font-semibold text-[#FFFFFF] uppercase tracking-wider">
            Marketplace Portals
          </h3>
          <p className="text-xs text-[#A3ACA6] leading-relaxed">
            Independent automotive accessory retailers can register to sell nationwide with a 5% sales commission and 7-day escrow settlement.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsSellerModalOpen(true)}
              className="px-3.5 py-2 bg-[#75B900] hover:bg-[#84CC00] text-[#0B0D0C] text-xs font-bold rounded-lg transition-colors cursor-pointer"
            >
              Become a Seller
            </button>
            <button
              type="button"
              onClick={() => { setActiveTab('seller-portal'); setIsAdminMode(false); }}
              className="px-3.5 py-2 bg-[#171A18] hover:bg-[#222624] border border-[#2F3531] text-[#FFFFFF] text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              Seller Portal
            </button>
            <button
              type="button"
              onClick={() => setIsTrackingModalOpen(true)}
              className="px-3.5 py-2 bg-[#171A18] hover:bg-[#222624] border border-[#2F3531] text-[#FFFFFF] text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => setIsAccountModalOpen(true)}
              className="px-3.5 py-2 bg-[#171A18] hover:bg-[#222624] border border-[#2F3531] text-[#FFFFFF] text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              My Account
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-[#1E221F] py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#8B948D]">
          <p>© {new Date().getFullYear()} Mesam Enterprises. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>Pakistan Car Accessories Marketplace</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                setIsAdminMode(true);
                setActiveTab('admin');
              }}
              className="text-[#D5DBD2] hover:text-[#75B900] transition-colors cursor-pointer"
            >
              Admin Portal
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
