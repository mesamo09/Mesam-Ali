import React, { useState, useMemo } from 'react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';
import { CategoryId } from '../types';
import { Search, SlidersHorizontal, X, Sparkles, AlertCircle } from 'lucide-react';

export const ProductCatalog: React.FC = () => {
  const { 
    products, 
    categories, 
    selectedCategory, 
    setSelectedCategory, 
    searchQuery, 
    setSearchQuery,
    selectedVehicle,
    setSelectedVehicle
  } = useStore();

  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');

  // Filter products
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      // Category filter
      if (selectedCategory !== 'all' && p.category !== selectedCategory) {
        return false;
      }

      // Search query filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(query);
        const matchesDesc = p.description.toLowerCase().includes(query);
        const matchesFeatures = p.features.some(f => f.toLowerCase().includes(query));
        if (!matchesName && !matchesDesc && !matchesFeatures) return false;
      }

      // In-stock only filter
      if (inStockOnly && p.stock <= 0) {
        return false;
      }

      // Vehicle filter
      if (selectedVehicle) {
        const isUniversal = p.compatibleVehicles?.includes('Universal') || p.compatibleVehicles?.includes('All Vehicles');
        const matchesModel = p.compatibleVehicles?.some(v => 
          v.toLowerCase().includes(selectedVehicle.model.toLowerCase())
        );
        if (!isUniversal && !matchesModel) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'rating') return b.rating - a.rating;
      // Default: featured first
      if (a.isFeatured && !b.isFeatured) return -1;
      if (!a.isFeatured && b.isFeatured) return 1;
      return 0;
    });
  }, [products, selectedCategory, searchQuery, inStockOnly, selectedVehicle, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="text-xs font-mono text-cyan-400 uppercase tracking-wider mb-1">
            MESAM ENTERPRISES CATALOG
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Explore Automotive Accessories
          </h2>
          <p className="text-sm text-neutral-400 mt-1">
            Carefully curated, tested for durability, and engineered for high compatibility.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search parts, LED, wax, covers..."
            className="w-full bg-neutral-900 border border-neutral-700 rounded-lg pl-10 pr-9 py-2 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-500 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category Navigation Pills/Tabs (Interactive filter controls) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-6 no-scrollbar border-b border-neutral-800">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-cyan-500 text-neutral-950 font-bold'
              : 'bg-neutral-900 text-neutral-300 hover:text-white hover:bg-neutral-800 border border-neutral-800'
          }`}
        >
          All Accessories ({products.length})
        </button>

        {categories.map(cat => {
          const count = products.filter(p => p.category === cat.id).length;
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-cyan-500 text-neutral-950 font-bold'
                  : 'bg-neutral-900 text-neutral-300 hover:text-white hover:bg-neutral-800 border border-neutral-800'
              }`}
            >
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Filter and Sort Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 text-xs text-neutral-300">
        <div className="flex items-center gap-4">
          <span className="font-mono text-neutral-400">
            Showing <strong className="text-white">{filteredProducts.length}</strong> items
          </span>

          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="rounded bg-neutral-900 border-neutral-700 text-cyan-500 focus:ring-0 w-3.5 h-3.5"
            />
            <span>In-stock only</span>
          </label>

          {selectedVehicle && (
            <div className="flex items-center gap-1.5 text-cyan-400 bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-800/50">
              <span>Filtered for: {selectedVehicle.make} {selectedVehicle.model}</span>
              <button 
                onClick={() => setSelectedVehicle(null)} 
                className="hover:text-white"
                title="Remove vehicle filter"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Sort selector */}
        <div className="flex items-center gap-2">
          <span className="text-neutral-400">Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-neutral-900 border border-neutral-700 rounded-md px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-500"
          >
            <option value="featured">Featured First</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      {/* Products Grid */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="p-12 text-center rounded-2xl bg-neutral-900/50 border border-neutral-800 my-8">
          <AlertCircle className="w-10 h-10 text-neutral-500 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-white mb-1">
            No matching car accessories found
          </h3>
          <p className="text-xs text-neutral-400 max-w-md mx-auto mb-4">
            Try adjusting your search keywords, clearing vehicle filters, or viewing all categories.
          </p>
          <button
            onClick={() => {
              setSelectedCategory('all');
              setSearchQuery('');
              setInStockOnly(false);
              setSelectedVehicle(null);
            }}
            className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      )}
    </div>
  );
};
