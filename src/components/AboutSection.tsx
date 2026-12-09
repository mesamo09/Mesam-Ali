import React from 'react';
import { useStore } from '../context/StoreContext';
import { Building2, ShieldCheck, Layers, ArrowRight, CheckCircle2 } from 'lucide-react';

export const AboutSection: React.FC = () => {
  const { scrollToSection, setIsSellerModalOpen, products, categories, sellers } = useStore();

  const approvedSellerCount = sellers.filter(s => s.status === 'approved').length || 3;

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="border-b border-[#E3E7E0] bg-[#F3F5F2] py-14 sm:py-20 scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Narrative */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-[#4A7700] tracking-wide uppercase">
              <Building2 className="w-4 h-4" />
              <span>About Mesam Enterprises</span>
            </div>

            <h2
              id="about-heading"
              className="font-display text-2xl sm:text-4xl font-bold text-[#0B0D0C] tracking-tight leading-tight text-balance"
            >
              Pakistan’s Dedicated Multi-Vendor Marketplace for Verified Automotive Accessories.
            </h2>

            <p className="text-sm sm:text-base text-[#373D39] leading-relaxed">
              Mesam Enterprises connects vehicle owners across Pakistan directly with vetted automotive accessory suppliers in Lahore, Karachi, and Islamabad. Rather than holding anonymous inventory, every item is fulfilled by verified independent dealers whose fitment specifications, pricing, and stock levels are validated on our Django backend.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              <div className="flex items-start gap-2.5 text-xs text-[#2B312D]">
                <CheckCircle2 className="w-4 h-4 text-[#4A7700] shrink-0 mt-0.5" />
                <span>Direct hub fulfillment from verified sellers with Rs. 250 per-parcel nationwide dispatch.</span>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-[#2B312D]">
                <CheckCircle2 className="w-4 h-4 text-[#4A7700] shrink-0 mt-0.5" />
                <span>5% transparent marketplace commission and 7-day post-delivery escrow protection.</span>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-[#2B312D]">
                <CheckCircle2 className="w-4 h-4 text-[#4A7700] shrink-0 mt-0.5" />
                <span>Compatible across leading Pakistani sedans, hatchbacks, SUVs, and 4x4 pickups.</span>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-[#2B312D]">
                <CheckCircle2 className="w-4 h-4 text-[#4A7700] shrink-0 mt-0.5" />
                <span>Supports Cash on Delivery, Meezan Bank IBFT, JazzCash, and Easypaisa verification.</span>
              </div>
            </div>

            <div className="pt-3 flex flex-wrap items-center gap-3">
              <a
                href="#categories"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('categories');
                }}
                className="px-4 py-2.5 bg-[#0B0D0C] hover:bg-[#171A18] text-[#FFFFFF] text-xs font-semibold rounded-lg inline-flex items-center gap-2 transition-colors"
              >
                <span>Browse Categories</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#75B900]" />
              </a>
              <button
                type="button"
                onClick={() => setIsSellerModalOpen(true)}
                className="px-4 py-2.5 bg-[#FFFFFF] hover:bg-[#EAEFEA] border border-[#D7DDD3] text-[#0B0D0C] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Partner as a Verified Seller
              </button>
            </div>
          </div>

          {/* Factual Marketplace Architecture Cards */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs space-y-2">
              <p className="text-xs font-mono text-[#5B635E] uppercase">Catalog Breadth</p>
              <p className="font-display text-3xl font-bold text-[#0B0D0C] tabular-nums">{products.length}</p>
              <p className="text-xs text-[#4E5550] leading-relaxed">
                Curated automotive gear items across {categories.length} specialized categories.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs space-y-2">
              <p className="text-xs font-mono text-[#5B635E] uppercase">Active Vendors</p>
              <p className="font-display text-3xl font-bold text-[#4A7700] tabular-nums">{approvedSellerCount}</p>
              <p className="text-xs text-[#4E5550] leading-relaxed">
                CNIC and IBAN verified automotive accessory dispatchers.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs space-y-2">
              <div className="flex items-center gap-2 text-[#4A7700]">
                <ShieldCheck className="w-4 h-4" />
                <p className="text-xs font-mono font-semibold uppercase">Platform Rate</p>
              </div>
              <p className="font-display text-2xl font-bold text-[#0B0D0C] tabular-nums">5% Fee</p>
              <p className="text-xs text-[#4E5550] leading-relaxed">
                Flat commission calculated server-side with 95% net seller payout.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E3E7E0] shadow-xs space-y-2">
              <div className="flex items-center gap-2 text-[#4A7700]">
                <Layers className="w-4 h-4" />
                <p className="text-xs font-mono font-semibold uppercase">Escrow Window</p>
              </div>
              <p className="font-display text-2xl font-bold text-[#0B0D0C] tabular-nums">7 Days</p>
              <p className="text-xs text-[#4E5550] leading-relaxed">
                Post-delivery inspection hold safeguarding buyer & merchant trust.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
