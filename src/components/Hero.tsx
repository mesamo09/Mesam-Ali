import React from 'react';
import { useStore } from '../context/StoreContext';
import { VehicleCompatibilitySelector } from './VehicleCompatibilitySelector';
import { heroCockpitImg, onImageErrorFallback } from '../assets/images';
import { ArrowRight, ShieldCheck, Truck, CreditCard, RotateCcw, Tag } from 'lucide-react';

export const Hero: React.FC = () => {
  const { setSelectedCategory, scrollToSection, setIsTrackingModalOpen } = useStore();

  return (
    <section id="home" className="relative bg-[#0B0D0C] text-[#FFFFFF] border-b border-[#1E221F] scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-10 sm:pt-14 sm:pb-12">
        {/* Balanced 2-Column Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">

          {/* Left Column: Heading, Offer, CTAs & Vehicle Fitment Selector */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono tracking-wide uppercase">
                <span className="text-[#75B900] font-semibold">Mesam Enterprises</span>
                <span aria-hidden="true" className="text-[#4F5651]">·</span>
                <span className="text-[#B5BEB7]">Premium Automotive Marketplace</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight text-[#FFFFFF] text-balance leading-[1.08]">
                Precision Car Accessories for Every Drive.
              </h1>

              <p className="text-sm sm:text-base text-[#C5CCC7] max-w-2xl leading-relaxed">
                Upgrade your cockpit and exterior with tailored interior styling, 9H ceramic paint protection, 4K smart dashcams, and LED headlights—backed by verified vehicle fitment and direct dispatch across Pakistan.
              </p>

              {/* Promotional Offer Bar */}
              <div className="inline-flex flex-wrap items-center gap-2.5 px-3.5 py-2 rounded-lg bg-[#171A18] border border-[#2A2F2C] text-xs">
                <Tag className="w-3.5 h-3.5 text-[#75B900] shrink-0" />
                <span className="text-[#E6EBE7]">
                  Save <strong className="text-[#75B900] font-mono">15%</strong> with code{' '}
                  <strong className="font-mono text-[#FFFFFF]">BUITEMS15</strong> or{' '}
                  <strong className="text-[#75B900] font-mono">$10 OFF</strong> with{' '}
                  <strong className="font-mono text-[#FFFFFF]">MESAM10</strong>
                </span>
              </div>

              {/* Primary & Secondary Calls to Action */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#catalog"
                  onClick={(e) => {
                    e.preventDefault();
                    setSelectedCategory('all');
                    scrollToSection('catalog');
                  }}
                  className="px-6 py-3 bg-[#75B900] hover:bg-[#84CC00] text-[#0B0D0C] font-bold text-sm rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>Explore Catalog</span>
                  <ArrowRight className="w-4 h-4" />
                </a>

                <button
                  type="button"
                  onClick={() => setIsTrackingModalOpen(true)}
                  className="px-5 py-3 bg-[#171A18] hover:bg-[#222624] border border-[#2F3531] text-[#FFFFFF] text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Track Live Order
                </button>
              </div>
            </div>

            {/* Integrated Vehicle Selector */}
            <VehicleCompatibilitySelector />
          </div>

          {/* Right Column: Editorial Cockpit Showcase */}
          <div className="lg:col-span-5 flex">
            <div className="relative w-full min-h-[280px] sm:min-h-[380px] lg:min-h-full rounded-2xl overflow-hidden border border-[#242926] bg-[#171A18] group">
              <img
                src={heroCockpitImg}
                alt="Luxury vehicle cockpit equipped with tailored leather seats and precision automotive accessories"
                onError={onImageErrorFallback}
                fetchPriority="high"
                decoding="async"
                className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D0C]/95 via-[#0B0D0C]/30 to-transparent pointer-events-none" />

              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#75B900] uppercase tracking-wider mb-1">Featured Collection</p>
                  <p className="text-base font-semibold text-[#FFFFFF]">Cockpit & Interior Styling</p>
                </div>
                <a
                  href="#catalog"
                  onClick={(e) => {
                    e.preventDefault();
                    setSelectedCategory('interior');
                    scrollToSection('catalog');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#75B900] hover:bg-[#84CC00] text-xs font-bold text-[#0B0D0C] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Shop Interior</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

        </div>

        {/* Full-Width Trust Strip below Hero Split */}
        <div className="mt-8 pt-6 border-t border-[#1E221F] grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#75B900] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#FFFFFF]">Verified Fitment</p>
              <p className="text-xs text-[#A3ACA6] mt-0.5">Checked for sedans, SUVs, and hatchbacks.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-[#75B900] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#FFFFFF]">Nationwide Dispatch</p>
              <p className="text-xs text-[#A3ACA6] mt-0.5">Direct seller shipping via TCS & Trax.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CreditCard className="w-5 h-5 text-[#75B900] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#FFFFFF]">Flexible Payments</p>
              <p className="text-xs text-[#A3ACA6] mt-0.5">COD, Meezan Bank, JazzCash & Easypaisa.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <RotateCcw className="w-5 h-5 text-[#75B900] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#FFFFFF]">7-Day Inspection</p>
              <p className="text-xs text-[#A3ACA6] mt-0.5">Escrow protection until delivery clears.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
