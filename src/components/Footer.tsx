import React from 'react';
import { useStore } from '../context/StoreContext';
import { Shield, Truck, RotateCcw, Headphones, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  const { setActiveTab, setIsAdminMode, setSelectedCategory } = useStore();

  return (
    <footer className="bg-neutral-950 border-t border-neutral-800 text-neutral-400 text-xs">
      {/* Guarantees Ribbon */}
      <div className="border-b border-neutral-850 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-white font-semibold text-xs mb-0.5">OEM Fit Guarantee</h4>
              <p className="text-[11px] text-neutral-400">Tested and verified compatibility for sedans, SUVs, and trucks.</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-white font-semibold text-xs mb-0.5">Free Express Shipping</h4>
              <p className="text-[11px] text-neutral-400">Complimentary priority delivery on all orders over $99.</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <RotateCcw className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-white font-semibold text-xs mb-0.5">Cash on Delivery (COD)</h4>
              <p className="text-[11px] text-neutral-400">Pay safely upon receipt right at your doorstep.</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Headphones className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-white font-semibold text-xs mb-0.5">Automotive Support</h4>
              <p className="text-[11px] text-neutral-400">Expert guidance on part installations and specifications.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-12 gap-8">
        
        {/* Brand & Project Metadata */}
        <div className="md:col-span-4 space-y-3">
          <span className="font-display text-lg font-bold tracking-tight text-white block">
            MESAM ENTERPRISES
          </span>
          <p className="text-xs text-neutral-400 leading-relaxed">
            The premier digital destination for automotive interior styling, exterior protection, 9H ceramic detailing, and smart electronic accessories.
          </p>

          <div className="p-3 bg-neutral-900 rounded-xl border border-neutral-800 text-[11px] text-neutral-300 space-y-1">
            <div className="flex justify-between">
              <span className="text-neutral-500">Student Developer:</span>
              <span className="font-medium text-white">Mesam Ali</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Department:</span>
              <span className="text-neutral-300">Information Technology</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">University:</span>
              <span className="text-cyan-400 font-semibold">BUITEMS</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Academic Semester:</span>
              <span className="text-neutral-300">4th Semester</span>
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div className="md:col-span-2 space-y-2.5">
          <h4 className="text-xs font-mono font-semibold text-white uppercase tracking-wider">
            Storefront
          </h4>
          <ul className="space-y-1.5">
            <li>
              <button 
                onClick={() => { setActiveTab('store'); setIsAdminMode(false); }}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Featured Home
              </button>
            </li>
            <li>
              <button 
                onClick={() => { setSelectedCategory('all'); setActiveTab('catalog'); setIsAdminMode(false); }}
                className="hover:text-white transition-colors cursor-pointer"
              >
                All Accessories
              </button>
            </li>
            <li>
              <button 
                onClick={() => { setActiveTab('tracking'); setIsAdminMode(false); }}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Track Live Order
              </button>
            </li>
            <li>
              <button 
                onClick={() => { setActiveTab('account'); setIsAdminMode(false); }}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Customer Profile
              </button>
            </li>
          </ul>
        </div>

        {/* Categories */}
        <div className="md:col-span-3 space-y-2.5">
          <h4 className="text-xs font-mono font-semibold text-white uppercase tracking-wider">
            Categories (PRD Sec 6)
          </h4>
          <ul className="space-y-1.5 grid grid-cols-1">
            <li>
              <button 
                onClick={() => { setSelectedCategory('interior'); setActiveTab('catalog'); setIsAdminMode(false); }}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Interior Accessories
              </button>
            </li>
            <li>
              <button 
                onClick={() => { setSelectedCategory('exterior'); setActiveTab('catalog'); setIsAdminMode(false); }}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Exterior Accessories
              </button>
            </li>
            <li>
              <button 
                onClick={() => { setSelectedCategory('cleaning'); setActiveTab('catalog'); setIsAdminMode(false); }}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Cleaning & Detailing
              </button>
            </li>
            <li>
              <button 
                onClick={() => { setSelectedCategory('electronics'); setActiveTab('catalog'); setIsAdminMode(false); }}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Electronics & Gadgets
              </button>
            </li>
            <li>
              <button 
                onClick={() => { setSelectedCategory('lighting'); setActiveTab('catalog'); setIsAdminMode(false); }}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Lighting & Fog Lamps
              </button>
            </li>
          </ul>
        </div>

        {/* Administration Portal Access */}
        <div className="md:col-span-3 space-y-3">
          <h4 className="text-xs font-mono font-semibold text-white uppercase tracking-wider">
            Administration
          </h4>
          <p className="text-xs text-neutral-400">
            Store administrators can manage products, stock counts, order dispatches, and sales reports.
          </p>
          <button
            onClick={() => {
              setIsAdminMode(true);
              setActiveTab('admin');
            }}
            className="px-3.5 py-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-neutral-600 text-amber-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-2"
          >
            <Shield className="w-4 h-4 text-amber-400" />
            <span>Launch Admin Portal</span>
          </button>
        </div>

      </div>

      {/* Copyright Bar */}
      <div className="border-t border-neutral-900 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-neutral-500">
          <p>© 2026 Mesam Enterprises. All rights reserved. Built according to PRD Specifications.</p>
          <div className="flex items-center gap-4">
            <span>BUITEMS IT 4th Semester</span>
            <span>·</span>
            <span>Mesam Ali</span>
            <span>·</span>
            <span>Car Accessories E-Commerce</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
