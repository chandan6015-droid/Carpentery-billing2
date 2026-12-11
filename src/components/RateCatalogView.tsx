import React, { useState } from 'react';
import { Plus, Trash2, RotateCcw } from 'lucide-react';
import { RatePreset } from '../types/bill';

interface RateCatalogViewProps {
  presets: RatePreset[];
  onChangePresets: (next: RatePreset[]) => void;
  onResetDefaults: () => void;
  onInsertIntoActiveBill: (preset: RatePreset) => void;
}

export const RateCatalogView: React.FC<RateCatalogViewProps> = ({
  presets,
  onChangePresets,
  onResetDefaults,
  onInsertIntoActiveBill,
}) => {
  const [filterCategory, setFilterCategory] = useState('All');

  const categories = ['All', ...Array.from(new Set(presets.map((p) => p.category)))];
  const visible = filterCategory === 'All' ? presets : presets.filter((p) => p.category === filterCategory);

  const updatePreset = (id: string, patch: Partial<RatePreset>) => {
    onChangePresets(presets.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const addPreset = () => {
    const item: RatePreset = {
      id: `preset_${Date.now().toString(36)}`,
      category: 'Custom',
      particulars: 'new item',
      defaultWidth: '1200',
      defaultHeight: '750',
      defaultRate: '90',
      isLumpsum: false,
      defaultAmount: '',
    };
    onChangePresets([...presets, item]);
  };

  const removePreset = (id: string) => {
    onChangePresets(presets.filter((p) => p.id !== id));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 font-display">Carpentry Rate Catalog</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Customize default dimensions and per-sq.ft rates used by quick-add presets.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {presets.length > 0 && (
            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </button>
          )}
          <button
            type="button"
            onClick={addPreset}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Item Rate</span>
          </button>
        </div>
      </div>

      {categories.length > 1 && (
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filterCategory === cat
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
          <p className="text-sm font-medium text-slate-900">No saved rate items yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Add your own frequently used items and rates here for quick insertion into bills.
          </p>
          <button
            type="button"
            onClick={addPreset}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add First Rate Item</span>
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <th className="py-2.5 px-3 text-left font-semibold w-28">Category</th>
              <th className="py-2.5 px-3 text-left font-semibold min-w-[180px]">Particulars</th>
              <th className="py-2.5 px-3 text-center font-semibold w-24">Pricing</th>
              <th className="py-2.5 px-3 text-right font-semibold w-24">Def. Width</th>
              <th className="py-2.5 px-3 text-right font-semibold w-24">Def. Height</th>
              <th className="py-2.5 px-3 text-right font-semibold w-28">Rate / Fixed</th>
              <th className="py-2.5 px-3 text-right font-semibold w-36">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {visible.map((preset) => (
              <tr key={preset.id} className="hover:bg-slate-50/70">
                <td className="py-2 px-3">
                  <input
                    type="text"
                    value={preset.category}
                    onChange={(e) => updatePreset(preset.id, { category: e.target.value })}
                    className="w-full px-2 py-1 text-xs border border-transparent hover:border-slate-200 focus:border-blue-600 rounded focus:outline-none"
                  />
                </td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    value={preset.particulars}
                    onChange={(e) => updatePreset(preset.id, { particulars: e.target.value })}
                    className="w-full px-2 py-1 text-xs font-medium text-slate-900 border border-transparent hover:border-slate-200 focus:border-blue-600 rounded focus:outline-none"
                  />
                </td>
                <td className="py-2 px-3 text-center">
                  <button
                    type="button"
                    onClick={() => updatePreset(preset.id, { isLumpsum: !preset.isLumpsum })}
                    className={`px-2 py-1 text-[11px] font-medium rounded border cursor-pointer ${
                      preset.isLumpsum
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {preset.isLumpsum ? 'Fixed' : 'Per Sqft'}
                  </button>
                </td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    value={preset.defaultWidth}
                    onChange={(e) => updatePreset(preset.id, { defaultWidth: e.target.value })}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums text-right border border-slate-300 bg-white focus:border-blue-600 rounded focus:outline-none"
                  />
                </td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    value={preset.defaultHeight}
                    onChange={(e) => updatePreset(preset.id, { defaultHeight: e.target.value })}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums text-right border border-slate-300 bg-white focus:border-blue-600 rounded focus:outline-none"
                  />
                </td>
                <td className="py-2 px-3">
                  {preset.isLumpsum ? (
                    <input
                      type="text"
                      value={preset.defaultAmount}
                      onChange={(e) => updatePreset(preset.id, { defaultAmount: e.target.value })}
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums text-right border border-transparent hover:border-slate-200 focus:border-blue-600 rounded focus:outline-none"
                    />
                  ) : (
                    <input
                      type="text"
                      value={preset.defaultRate}
                      onChange={(e) => updatePreset(preset.id, { defaultRate: e.target.value })}
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums text-right border border-transparent hover:border-slate-200 focus:border-blue-600 rounded focus:outline-none"
                    />
                  )}
                </td>
                <td className="py-2 px-3">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onInsertIntoActiveBill(preset)}
                      className="px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded transition-colors whitespace-nowrap cursor-pointer"
                    >
                      + Add to Bill
                    </button>
                    <button
                      type="button"
                      onClick={() => removePreset(preset.id)}
                      aria-label="Delete preset"
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </div>
  );
};
