import React from 'react';
import { useStore } from '../context/StoreContext';
import { VehicleCompatibilitySelector } from './VehicleCompatibilitySelector';
import { heroCockpitImg, onImageErrorFallback } from '../assets/images';
import { ArrowRight, Sparkles, Shield, Truck, RotateCcw, Wrench } from 'lucide-react';

export const Hero: React.FC = () => {
  const { setActiveTab, setSelectedCategory } = useStore();

  return (
    <section className="relative overflow-hidden bg-neutral-950 border-b border-neutral-800">
      {/* Background ambient lighting */}
      <div className="absolute inset-0 bg-radial from-cyan-900/15 via-transparent to-neutral-950 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Column: Heading & Value Proposition */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
                <span>MESAM ENTERPRISES</span>
                <span aria-hidden="true">·</span>
                <span>AUTOMOTIVE ACCREDITED</span>
                <span aria-hidden="true">·</span>
                <span>ONLINE STORE</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white text-balance leading-[1.1]">
                Precision Car Accessories for Every Journey.
              </h1>

              <p className="text-base sm:text-lg text-neutral-300 max-w-2xl leading-relaxed">
                Browse premium interior upgrades, 9H ceramic car care, smart 4K dashcams, and emergency gear with guaranteed vehicle fitment and rapid delivery.
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setActiveTab('catalog');
                }}
                className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-semibold text-sm rounded-lg transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-cyan-950/40"
              >
                <span>Explore Full Catalog</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  setActiveTab('tracking');
                }}
                className="px-5 py-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-neutral-600 text-neutral-200 text-sm font-medium rounded-lg transition-all cursor-pointer"
              >
                Track Live Order
              </button>
            </div>

            {/* Vehicle Selector integrated into hero */}
            <div className="pt-2">
              <VehicleCompatibilitySelector />
            </div>

            {/* Storefront Guarantees from PRD */}
            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-neutral-900 text-xs text-neutral-400">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Verified Compatibility</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Express Doorstep Delivery</span>
              </div>
              <div className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Cash on Delivery (COD)</span>
              </div>
            </div>

          </div>

          {/* Right Column: Hero Visual Asset */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-2xl overflow-hidden border border-neutral-800 bg-neutral-900 shadow-2xl group">
              <img
                src={heroCockpitImg}
                alt="Modern luxury car cockpit interior equipped with high performance accessories"
                onError={onImageErrorFallback}
                className="w-full h-[320px] sm:h-[420px] object-cover transition-transform duration-700 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/20 to-transparent pointer-events-none" />
              
              <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-neutral-950/80 backdrop-blur-md border border-neutral-800">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-cyan-400 font-mono">FEATURED SPOTLIGHT</p>
                    <p className="text-sm font-semibold text-white">Cockpit & Interior Styling Pack</p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedCategory('interior');
                      setActiveTab('catalog');
                    }}
                    className="text-xs text-neutral-300 hover:text-white flex items-center gap-1 underline underline-offset-4 cursor-pointer"
                  >
                    <span>View Pack</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
