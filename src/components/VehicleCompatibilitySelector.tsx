import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { POPULAR_VEHICLES } from '../data/initialData';
import { Car, CheckCircle2, X, Filter } from 'lucide-react';

export const VehicleCompatibilitySelector: React.FC = () => {
  const { selectedVehicle, setSelectedVehicle, setActiveTab } = useStore();
  const [selectedMake, setSelectedMake] = useState<string>(selectedVehicle?.make || '');
  const [selectedModel, setSelectedModel] = useState<string>(selectedVehicle?.model || '');
  const [selectedYear, setSelectedYear] = useState<string>(selectedVehicle?.year || '2024');

  useEffect(() => {
    if (!selectedVehicle) {
      setSelectedMake('');
      setSelectedModel('');
    } else {
      setSelectedMake(selectedVehicle.make);
      setSelectedModel(selectedVehicle.model);
      setSelectedYear(selectedVehicle.year);
    }
  }, [selectedVehicle]);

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
    <div className="bg-[#171A18] border border-[#2A2F2C] rounded-xl p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-[#262B28]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#0B0D0C] border border-[#2E3430] flex items-center justify-center text-[#75B900] shrink-0">
            <Car className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#FFFFFF]">
              Vehicle Compatibility Selector
            </h2>
            <p className="text-xs text-[#A3ACA6]">
              Select your make, model, and year to filter verified fitment parts
            </p>
          </div>
        </div>

        {selectedVehicle && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#0B0D0C] border border-[#75B900]/50 rounded-md text-xs text-[#75B900] font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#75B900] shrink-0" />
              <span>{selectedVehicle.year} {selectedVehicle.make} {selectedVehicle.model}</span>
            </div>
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 hover:bg-[#242926] rounded-md text-[#A3ACA6] hover:text-[#FFFFFF] transition-colors cursor-pointer"
              aria-label="Clear selected vehicle"
              title="Clear selected vehicle"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleApply} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <label htmlFor="vehicle-make" className="block text-xs font-medium text-[#D5DBD2] mb-1.5">
            Make
          </label>
          <select
            id="vehicle-make"
            value={selectedMake}
            onChange={(e) => {
              setSelectedMake(e.target.value);
              setSelectedModel('');
            }}
            className="w-full bg-[#0B0D0C] border border-[#2F3531] rounded-lg px-3 py-2.5 text-xs text-[#FFFFFF] focus:outline-none focus:border-[#75B900] transition-colors"
          >
            <option value="">Select Make</option>
            {POPULAR_VEHICLES.map(v => (
              <option key={v.make} value={v.make}>{v.make}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="vehicle-model" className="block text-xs font-medium text-[#D5DBD2] mb-1.5">
            Model
          </label>
          <select
            id="vehicle-model"
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            disabled={!selectedMake}
            className="w-full bg-[#0B0D0C] border border-[#2F3531] disabled:opacity-45 rounded-lg px-3 py-2.5 text-xs text-[#FFFFFF] focus:outline-none focus:border-[#75B900] transition-colors"
          >
            <option value="">Select Model</option>
            {availableModels.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="vehicle-year" className="block text-xs font-medium text-[#D5DBD2] mb-1.5">
            Year
          </label>
          <select
            id="vehicle-year"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="w-full bg-[#0B0D0C] border border-[#2F3531] rounded-lg px-3 py-2.5 text-xs text-[#FFFFFF] focus:outline-none focus:border-[#75B900] transition-colors"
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
            className="w-full py-2.5 px-4 bg-[#75B900] hover:bg-[#84CC00] disabled:bg-[#242926] disabled:text-[#727A74] text-[#0B0D0C] font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed min-h-[40px] whitespace-nowrap"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filter Parts</span>
          </button>
        </div>
      </form>
    </div>
  );
};
