import React from 'react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';
import { CategoryId } from '../types';
import { 
  ArrowRight, 
  Sparkles, 
  Wrench, 
  ShieldCheck, 
  Cpu, 
  Car, 
  Sun, 
  Layers, 
  Droplet 
} from 'lucide-react';

const CATEGORY_ICONS: Record<CategoryId, React.ComponentType<{ className?: string }>> = {
  'interior': Car,
  'exterior': ShieldCheck,
  'cleaning': Droplet,
  'safety': Wrench,
  'electronics': Cpu,
  'storage': Layers,
  'lighting': Sun,
  'car-care': Sparkles,
};

export const FeaturedShowcase: React.FC = () => {
  const { products, categories, setSelectedCategory, setActiveTab } = useStore();

  const featuredProducts = products.filter(p => p.isFeatured).slice(0, 4);

  const handleCategoryClick = (catId: CategoryId) => {
    setSelectedCategory(catId);
    setActiveTab('catalog');
  };

  return (
    <div className="space-y-16 py-12">
      {/* 1. Category Explorer Grid (PRD Section 6) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider mb-1 block">
              TAXONOMY & SCOPE (PRD SECTION 6)
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Shop by Accessory Category
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Select a specialized category to outfit, protect, and enhance your vehicle.
            </p>
          </div>

          <button
            onClick={() => {
              setSelectedCategory('all');
              setActiveTab('catalog');
            }}
            className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5 cursor-pointer"
          >
            <span>View All Categories</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
          {categories.map(cat => {
            const Icon = CATEGORY_ICONS[cat.id] || Car;
            const count = products.filter(p => p.category === cat.id).length;
            return (
              <button
                key={cat.id}
                onClick={() => handleCategoryClick(cat.id)}
                className="group p-4 rounded-xl bg-neutral-900/80 hover:bg-neutral-900 border border-neutral-800 hover:border-cyan-500/50 text-left transition-all hover:-translate-y-0.5 hover:shadow-lg cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-neutral-950 border border-neutral-800 text-cyan-400 flex items-center justify-center mb-3 group-hover:bg-cyan-500/10 group-hover:border-cyan-500/30 transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-xs sm:text-sm font-semibold text-white group-hover:text-cyan-300 transition-colors">
                  {cat.name}
                </h3>
                <p className="text-[11px] text-neutral-500 font-mono mt-1">
                  {count} accessories
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Featured Flagship Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider mb-1 block">
              CURATED SELECTION
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Featured Flagship Accessories
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Top customer favorites tested for high durability and performance.
            </p>
          </div>

          <button
            onClick={() => {
              setSelectedCategory('all');
              setActiveTab('catalog');
            }}
            className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <span>See Full Store</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 3. Craftsmanship & Value Proposition Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-neutral-800 bg-gradient-to-r from-neutral-900 via-neutral-900/90 to-neutral-950 p-8 sm:p-12 relative overflow-hidden">
          <div className="max-w-2xl space-y-4">
            <span className="text-xs font-mono text-cyan-400 tracking-wider uppercase">
              ABOUT MESAM ENTERPRISES
            </span>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-white leading-snug">
              Eliminating the Hassle of Sourcing Auto Parts.
            </h3>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              Buying car accessories from physical retail stores can be time-consuming and confusing. Customers struggle with comparing specifications, verifying stock, and checking vehicle fitment. Mesam Enterprises solves this by providing a unified online platform with guaranteed fitment, clear pricing, and reliable nationwide delivery.
            </p>
            <div className="pt-2 flex flex-wrap gap-4 text-xs font-mono text-neutral-400">
              <span className="text-cyan-400">✓ 100% Fitment Verification</span>
              <span className="text-cyan-400">✓ Cash on Delivery Support</span>
              <span className="text-cyan-400">✓ Real-time Order Tracking</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
