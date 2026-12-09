import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  AdvanceEntry,
  BillDocument,
  BillRow,
  RatePreset,
} from '../types/bill';
import {
  BillSummary,
  createRowId,
  formatCurrency,
} from '../utils/calculations';

interface SpreadsheetEditorProps {
  doc: BillDocument;
  summary: BillSummary;
  presets: RatePreset[];
  onChangeDoc: (updater: (prev: BillDocument) => BillDocument) => void;
}

export const SpreadsheetEditor: React.FC<SpreadsheetEditorProps> = ({
  doc,
  summary,
  presets,
  onChangeDoc,
}) => {
  const [showDetails, setShowDetails] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState(presets[0]?.id || '');

  const updateRow = (rowId: string, patch: Partial<BillRow>) => {
    onChangeDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      rows: prev.rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)),
    }));
  };

  const addEmptyRow = (afterIndex?: number, isLumpsum = false) => {
    const newRow: BillRow = {
      id: createRowId(),
      particulars: '',
      width: '',
      height: '',
      quantity: isLumpsum ? '' : '1',
      rate: isLumpsum ? '' : '90',
      isLumpsum,
      lumpsumAmount: '',
    };
    onChangeDoc((prev) => {
      const next = [...prev.rows];
      if (afterIndex !== undefined) {
        next.splice(afterIndex + 1, 0, newRow);
      } else {
        next.push(newRow);
      }
      return { ...prev, updatedAt: new Date().toISOString(), rows: next };
    });
  };

  const duplicateRow = (index: number) => {
    onChangeDoc((prev) => {
      const source = prev.rows[index];
      if (!source) return prev;
      const copy: BillRow = { ...source, id: createRowId() };
      const next = [...prev.rows];
      next.splice(index + 1, 0, copy);
      return { ...prev, updatedAt: new Date().toISOString(), rows: next };
    });
  };

  const moveRow = (index: number, direction: -1 | 1) => {
    onChangeDoc((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.rows.length) return prev;
      const next = [...prev.rows];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...prev, updatedAt: new Date().toISOString(), rows: next };
    });
  };

  const deleteRow = (rowId: string) => {
    onChangeDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      rows: prev.rows.filter((r) => r.id !== rowId),
    }));
  };

  const addPresetRow = () => {
    const preset = presets.find((p) => p.id === selectedPresetId);
    if (!preset) return;
    const newRow: BillRow = {
      id: createRowId(),
      particulars: preset.particulars,
      width: preset.defaultWidth,
      height: preset.defaultHeight,
      quantity: preset.isLumpsum ? '' : '1',
      rate: preset.defaultRate,
      isLumpsum: preset.isLumpsum,
      lumpsumAmount: preset.defaultAmount,
    };
    onChangeDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      rows: [...prev.rows, newRow],
    }));
  };

  const addAdvance = () => {
    const newAdv: AdvanceEntry = {
      id: `adv_${Date.now().toString(36)}`,
      label: `Advance ${doc.advances.length + 1}`,
      amount: 5000,
    };
    onChangeDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      advances: [...prev.advances, newAdv],
    }));
  };

  const updateAdvance = (id: string, patch: Partial<AdvanceEntry>) => {
    onChangeDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      advances: prev.advances.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  };

  const removeAdvance = (id: string) => {
    onChangeDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      advances: prev.advances.filter((a) => a.id !== id),
    }));
  };

  return (
    <div className="space-y-4">
      {/* Always-visible Customer Name & Mobile Number Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
            Customer & Bill Details
          </h2>
          <button
            type="button"
            onClick={() => setShowDetails((s) => !s)}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
          >
            <span>{showDetails ? 'Hide Extra Settings' : 'More Settings (Contractor / GST)'}</span>
            {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">Customer Name</span>
            <input
              type="text"
              value={doc.metadata.clientName}
              onChange={(e) =>
                onChangeDoc((p) => ({
                  ...p,
                  metadata: { ...p.metadata, clientName: e.target.value },
                }))
              }
              placeholder="Customer ka naam..."
              className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">Mobile Number</span>
            <input
              type="tel"
              value={doc.metadata.clientPhone || ''}
              onChange={(e) =>
                onChangeDoc((p) => ({
                  ...p,
                  metadata: { ...p.metadata, clientPhone: e.target.value },
                }))
              }
              placeholder="+91 98XXXXXXXX"
              className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">Site / Address</span>
            <input
              type="text"
              value={doc.metadata.siteAddress}
              onChange={(e) =>
                onChangeDoc((p) => ({
                  ...p,
                  metadata: { ...p.metadata, siteAddress: e.target.value },
                }))
              }
              placeholder="Flat / Sector / City"
              className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">Date</span>
            <input
              type="date"
              value={doc.metadata.date}
              onChange={(e) =>
                onChangeDoc((p) => ({
                  ...p,
                  metadata: { ...p.metadata, date: e.target.value },
                }))
              }
              className="w-full px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
            />
          </label>
        </div>

        {showDetails && (
          <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Sheet Title</span>
              <input
                type="text"
                value={doc.metadata.title}
                onChange={(e) =>
                  onChangeDoc((p) => ({
                    ...p,
                    metadata: { ...p.metadata, title: e.target.value },
                  }))
                }
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Contractor / Shop Name</span>
              <input
                type="text"
                value={doc.metadata.contractorName}
                onChange={(e) =>
                  onChangeDoc((p) => ({
                    ...p,
                    metadata: { ...p.metadata, contractorName: e.target.value },
                  }))
                }
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Contractor Phone</span>
              <input
                type="tel"
                value={doc.metadata.contractorPhone}
                onChange={(e) =>
                  onChangeDoc((p) => ({
                    ...p,
                    metadata: { ...p.metadata, contractorPhone: e.target.value },
                  }))
                }
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Bill Number</span>
              <input
                type="text"
                value={doc.metadata.billNumber}
                onChange={(e) =>
                  onChangeDoc((p) => ({
                    ...p,
                    metadata: { ...p.metadata, billNumber: e.target.value },
                  }))
                }
                className="w-full px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Notes (Footer)</span>
              <input
                type="text"
                value={doc.metadata.notes}
                onChange={(e) =>
                  onChangeDoc((p) => ({
                    ...p,
                    metadata: { ...p.metadata, notes: e.target.value },
                  }))
                }
                placeholder="Optional note..."
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">GST (%) & Currency</span>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  max={28}
                  value={doc.gstPercent}
                  onChange={(e) =>
                    onChangeDoc((p) => ({
                      ...p,
                      gstPercent: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-1/2 px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                  placeholder="0"
                />
                <select
                  value={doc.metadata.currencySymbol}
                  onChange={(e) =>
                    onChangeDoc((p) => ({
                      ...p,
                      metadata: { ...p.metadata, currencySymbol: e.target.value },
                    }))
                  }
                  className="w-1/2 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600"
                >
                  <option value="">Plain Numbers</option>
                  <option value="₹">₹ Rupee</option>
                  <option value="$">$ Dollar</option>
                </select>
              </div>
            </label>

            <div className="sm:col-span-2 lg:col-span-3 pt-2 flex flex-wrap items-center gap-5 text-xs text-slate-700">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={doc.metadata.showSerialNumbers}
                  onChange={(e) =>
                    onChangeDoc((p) => ({
                      ...p,
                      metadata: { ...p.metadata, showSerialNumbers: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>Auto-fill SL Numbers</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={doc.metadata.showHeaderBlock}
                  onChange={(e) =>
                    onChangeDoc((p) => ({
                      ...p,
                      metadata: { ...p.metadata, showHeaderBlock: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>Show Header Block on Print/PNG</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <span>Qty Header:</span>
                <select
                  value={doc.metadata.qtyColumnLabel}
                  onChange={(e) =>
                    onChangeDoc((p) => ({
                      ...p,
                      metadata: { ...p.metadata, qtyColumnLabel: e.target.value },
                    }))
                  }
                  className="px-2 py-1 border border-slate-300 rounded bg-white text-xs"
                >
                  <option value="quality">quality</option>
                  <option value="QTY">QTY</option>
                  <option value="NOS">NOS</option>
                </select>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Quick-Add Bar */}
      <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedPresetId}
            onChange={(e) => setSelectedPresetId(e.target.value)}
            aria-label="Select item preset"
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white text-slate-800 focus:outline-none focus:border-blue-600"
          >
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.category}: {p.particulars} ({p.isLumpsum ? `Fixed ${p.defaultAmount}` : `@ ${p.defaultRate}/sqft`})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={addPresetRow}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Preset</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => addEmptyRow(undefined, false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Measured Row</span>
          </button>
          <button
            type="button"
            onClick={() => addEmptyRow(undefined, true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Fixed Item</span>
          </button>
        </div>
      </div>

      {/* Main Editable Spreadsheet Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {doc.rows.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">Your billing sheet is empty</p>
            <p className="text-xs text-slate-500 mt-1">
              Add a measured item, a fixed item, or use Auto-Generate to populate rooms automatically.
            </p>
            <button
              type="button"
              onClick={() => addEmptyRow(undefined, false)}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add First Row</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-2 text-center font-semibold w-10">#</th>
                  <th className="py-2.5 px-2 text-left font-semibold min-w-[180px]">Particulars</th>
                  <th className="py-2.5 px-2 text-center font-semibold w-16">Type</th>
                  <th className="py-2.5 px-2 text-right font-semibold w-24">Width ({doc.unit})</th>
                  <th className="py-2.5 px-2 text-right font-semibold w-24">Height ({doc.unit})</th>
                  <th className="py-2.5 px-2 text-right font-semibold w-16">SQFT</th>
                  <th className="py-2.5 px-2 text-right font-semibold w-16">Qty</th>
                  <th className="py-2.5 px-2 text-right font-semibold w-20">Rate</th>
                  <th className="py-2.5 px-2 text-right font-semibold w-24">Amount</th>
                  <th className="py-2.5 px-2 text-right font-semibold w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {summary.computedRows.map((cr, idx) => {
                  const { row } = cr;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-1.5 px-2 text-center font-mono tabular-nums text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-1.5 px-1.5">
                        <input
                          type="text"
                          value={row.particulars}
                          onChange={(e) => updateRow(row.id, { particulars: e.target.value })}
                          placeholder="e.g. kbr wr, tv unit..."
                          className="w-full px-2 py-1 text-xs text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-600 focus:bg-white rounded focus:outline-none"
                        />
                      </td>
                      <td className="py-1.5 px-1.5 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updateRow(row.id, {
                              isLumpsum: !row.isLumpsum,
                              quantity: !row.isLumpsum ? '' : row.quantity || '1',
                              rate: !row.isLumpsum ? '' : row.rate || '90',
                            })
                          }
                          title="Toggle between Measured (W×H) and Fixed Lumpsum amount"
                          className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                            row.isLumpsum
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {row.isLumpsum ? 'Fixed' : 'W × H'}
                        </button>
                      </td>
                      <td className="py-1.5 px-1.5">
                        {row.isLumpsum ? (
                          <span className="block text-right pr-2 text-slate-300">—</span>
                        ) : (
                          <input
                            type="text"
                            inputMode="decimal"
                            value={row.width}
                            onChange={(e) => updateRow(row.id, { width: e.target.value })}
                            placeholder="0"
                            className="w-full px-2 py-1 text-xs font-mono tabular-nums text-right text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-600 focus:bg-white rounded focus:outline-none"
                          />
                        )}
                      </td>
                      <td className="py-1.5 px-1.5">
                        {row.isLumpsum ? (
                          <span className="block text-right pr-2 text-slate-300">—</span>
                        ) : (
                          <input
                            type="text"
                            inputMode="decimal"
                            value={row.height}
                            onChange={(e) => updateRow(row.id, { height: e.target.value })}
                            placeholder="0"
                            className="w-full px-2 py-1 text-xs font-mono tabular-nums text-right text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-600 focus:bg-white rounded focus:outline-none"
                          />
                        )}
                      </td>
                      <td className="py-1.5 px-2 text-right font-mono tabular-nums text-slate-700">
                        {row.isLumpsum ? '—' : cr.sqftDisplay || '0'}
                      </td>
                      <td className="py-1.5 px-1.5">
                        {row.isLumpsum ? (
                          <span className="block text-right pr-2 text-slate-300">—</span>
                        ) : (
                          <input
                            type="text"
                            inputMode="decimal"
                            value={row.quantity}
                            onChange={(e) => updateRow(row.id, { quantity: e.target.value })}
                            placeholder="1"
                            className="w-full px-1.5 py-1 text-xs font-mono tabular-nums text-right text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-600 focus:bg-white rounded focus:outline-none"
                          />
                        )}
                      </td>
                      <td className="py-1.5 px-1.5">
                        {row.isLumpsum ? (
                          <span className="block text-right pr-2 text-slate-300">—</span>
                        ) : (
                          <input
                            type="text"
                            inputMode="decimal"
                            value={row.rate}
                            onChange={(e) => updateRow(row.id, { rate: e.target.value })}
                            placeholder="90"
                            className="w-full px-1.5 py-1 text-xs font-mono tabular-nums text-right text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-600 focus:bg-white rounded focus:outline-none"
                          />
                        )}
                      </td>
                      <td className="py-1.5 px-1.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {row.isLumpsum ? (
                          <input
                            type="text"
                            inputMode="decimal"
                            value={row.lumpsumAmount}
                            onChange={(e) => updateRow(row.id, { lumpsumAmount: e.target.value })}
                            placeholder="0"
                            className="w-full px-2 py-1 text-xs font-mono tabular-nums text-right font-semibold text-slate-900 bg-amber-50/40 border border-amber-200/80 focus:border-blue-600 focus:bg-white rounded focus:outline-none"
                          />
                        ) : (
                          <span className="pr-1.5">{cr.amountDisplay || '0'}</span>
                        )}
                      </td>
                      <td className="py-1.5 px-2">
                        <div className="flex items-center justify-end gap-0.5">
                          <button
                            type="button"
                            onClick={() => moveRow(idx, -1)}
                            disabled={idx === 0}
                            title="Move up"
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRow(idx, 1)}
                            disabled={idx === doc.rows.length - 1}
                            title="Move down"
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateRow(idx)}
                            title="Duplicate row"
                            className="p-1 text-slate-400 hover:text-blue-700 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteRow(row.id)}
                            title="Delete row"
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Advance Deductions & Totals Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
              Advance Payments Received
            </h3>
            <button
              type="button"
              onClick={addAdvance}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Advance</span>
            </button>
          </div>
          {doc.advances.length === 0 ? (
            <p className="text-xs text-slate-500">No advance deductions recorded.</p>
          ) : (
            <div className="space-y-2">
              {doc.advances.map((adv) => (
                <div key={adv.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={adv.label}
                    onChange={(e) => updateAdvance(adv.id, { label: e.target.value })}
                    placeholder="Label"
                    className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                  />
                  <input
                    type="number"
                    value={adv.amount || ''}
                    onChange={(e) =>
                      updateAdvance(adv.id, { amount: Math.max(0, Number(e.target.value) || 0) })
                    }
                    placeholder="Amount"
                    className="w-28 px-2.5 py-1.5 text-xs font-mono tabular-nums text-right border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => removeAdvance(adv.id)}
                    aria-label="Remove advance"
                    className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t md:border-t-0 md:border-l border-slate-200 pt-4 md:pt-0 md:pl-6 flex flex-col justify-center space-y-2 text-sm">
          <div className="flex items-center justify-between text-slate-600">
            <span>Total Measured Area</span>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {summary.totalSqft.toFixed(1)} sq.ft
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span>Bill Subtotal</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900">
              {formatCurrency(summary.subtotal, doc.metadata.currencySymbol, doc.rounding)}
            </span>
          </div>
          {doc.gstPercent > 0 && (
            <div className="flex items-center justify-between text-slate-600">
              <span>GST ({doc.gstPercent}%)</span>
              <span className="font-mono tabular-nums text-slate-900">
                {formatCurrency(summary.gstAmount, doc.metadata.currencySymbol, doc.rounding)}
              </span>
            </div>
          )}
          {summary.totalAdvance > 0 && (
            <div className="flex items-center justify-between text-slate-600">
              <span className="truncate max-w-[210px]">{summary.advanceLabel}</span>
              <span className="font-mono tabular-nums text-red-700 font-medium">
                -{formatCurrency(summary.totalAdvance, doc.metadata.currencySymbol, doc.rounding)}
              </span>
            </div>
          )}
          <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-base font-bold text-slate-900">
            <span>Net Balance Due</span>
            <span className="font-mono tabular-nums">
              {formatCurrency(summary.balanceDue, doc.metadata.currencySymbol, doc.rounding)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
