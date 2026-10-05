import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { POPULAR_VEHICLES } from '../data/initialData';
import { Car, CheckCircle2, X, Filter } from 'lucide-react';

export const VehicleCompatibilitySelector: React.FC = () => {
  const { selectedVehicle, setSelectedVehicle, setActiveTab } = useStore();
  const [selectedMake, setSelectedMake] = useState<string>(selectedVehicle?.make || '');
  const [selectedModel, setSelectedModel] = useState<string>(selectedVehicle?.model || '');
  const [selectedYear, setSelectedYear] = useState<string>(selectedVehicle?.year || '2024');

  const availableModels = POPULAR_VEHICLES.find(v => v.make === selectedMake)?.models || [];

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMake && selectedModel) {
      setSelectedVehicle({
        make: selectedMake,
        model: selectedModel,
        year: selectedYear
      });
      setActiveTab('catalog');
    }
  };

  const handleClear = () => {
    setSelectedVehicle(null);
    setSelectedMake('');
    setSelectedModel('');
  };

  return (
    <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl p-4 sm:p-5 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5 pb-3 border-b border-neutral-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <Car className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">
              Vehicle Fitment Checker
            </h3>
            <p className="text-xs text-neutral-400">
              Select your vehicle to filter 100% guaranteed compatible accessories
            </p>
          </div>
        </div>

        {selectedVehicle && (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-cyan-950/60 border border-cyan-800/60 rounded-md text-xs text-cyan-300 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>{selectedVehicle.year} {selectedVehicle.make} {selectedVehicle.model}</span>
            </div>
            <button
              onClick={handleClear}
              className="p-1 hover:bg-neutral-800 rounded text-neutral-400 hover:text-white transition-colors cursor-pointer"
              title="Clear selected vehicle"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleApply} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <div>
          <label className="block text-[11px] font-medium text-neutral-400 mb-1">1. Make</label>
          <select
            value={selectedMake}
            onChange={(e) => {
              setSelectedMake(e.target.value);
              setSelectedModel('');
            }}
            className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
          >
            <option value="">Select Make</option>
            {POPULAR_VEHICLES.map(v => (
              <option key={v.make} value={v.make}>{v.make}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-neutral-400 mb-1">2. Model</label>
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            disabled={!selectedMake}
            className="w-full bg-neutral-950 border border-neutral-700 disabled:opacity-40 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
          >
            <option value="">Select Model</option>
            {availableModels.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-neutral-400 mb-1">3. Year</label>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
          >
            {['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018', '2015', '2010'].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={!selectedMake || !selectedModel}
            className="w-full py-2 px-4 bg-cyan-500 hover:bg-cyan-400 disabled:bg-neutral-800 disabled:text-neutral-500 text-neutral-950 font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filter Parts</span>
          </button>
        </div>
      </form>
    </div>
  );
};
