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
  AdvancePaymentMode,
  BillDocument,
  BillRow,
  RatePreset,
} from '../types/bill';
import {
  BillSummary,
  applyRounding,
  createRowId,
  formatAdvanceEntryLabel,
  formatCurrency,
} from '../utils/calculations';
import { ensureMinimumRows } from '../data/presets';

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
      rows: prev.rows.map((r) => {
        if (r.id !== rowId) return r;
        const next: BillRow = { ...r, ...patch };
        if (
          next.isLumpsum &&
          patch.lumpsumAmount === undefined &&
          (patch.quantity !== undefined || patch.rate !== undefined)
        ) {
          const qtyVal = parseFloat(next.quantity || '1');
          const rateVal = parseFloat(next.rate);
          if (Number.isFinite(rateVal) && rateVal > 0) {
            const validQty = Number.isFinite(qtyVal) && qtyVal > 0 ? qtyVal : 1;
            next.lumpsumAmount = String(applyRounding(validQty * rateVal, prev.rounding));
          } else if (patch.rate !== undefined && next.rate.trim() === '') {
            next.lumpsumAmount = '';
          }
        }
        return next;
      }),
    }));
  };

  const addEmptyRow = (afterIndex?: number, isLumpsum = false) => {
    const newRow: BillRow = {
      id: createRowId(),
      particulars: '',
      width: '',
      height: '',
      quantity: '',
      rate: '',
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
      rows: ensureMinimumRows(prev.rows.filter((r) => r.id !== rowId)),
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
      paymentMode: 'Cash',
      date: new Date().toISOString().slice(0, 10),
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
    <div className="space-y-2">
      {/* Customer Name (Top Large Bold), Site Manager, Carpenter & Site Area Bar */}
      <div className="bg-white border border-slate-200 rounded px-2 py-1.5 space-y-1">
        <div className="flex items-center gap-1.5">
          <span className="text-[9px] font-medium text-slate-500 whitespace-nowrap leading-none">
            Customer Name:
          </span>
          <input
            type="text"
            aria-label="Customer Name"
            value={doc.metadata.clientName}
            onChange={(e) =>
              onChangeDoc((p) => ({
                ...p,
                metadata: { ...p.metadata, clientName: e.target.value },
              }))
            }
            placeholder="CUSTOMER NAME"
            className="flex-1 min-w-0 px-2 py-1 text-base sm:text-lg font-extrabold uppercase tracking-wide text-slate-950 border border-slate-300 rounded focus:outline-none focus:border-blue-600 font-display"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <input
            type="text"
            aria-label="Site Manager Name"
            value={doc.metadata.siteManagerName || ''}
            onChange={(e) =>
              onChangeDoc((p) => ({
                ...p,
                metadata: { ...p.metadata, siteManagerName: e.target.value },
              }))
            }
            placeholder="Site Manager"
            className="w-24 sm:w-28 px-1 py-0.5 text-[10px] leading-tight border border-slate-300 rounded focus:outline-none focus:border-blue-600"
          />
          <input
            type="tel"
            aria-label="Site Manager Mobile Number"
            value={doc.metadata.siteManagerPhone || ''}
            onChange={(e) =>
              onChangeDoc((p) => ({
                ...p,
                metadata: { ...p.metadata, siteManagerPhone: e.target.value },
              }))
            }
            placeholder="Manager Mob"
            className="w-20 sm:w-24 px-1 py-0.5 text-[10px] leading-tight font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:border-blue-600"
          />
          <input
            type="text"
            aria-label="Site Carpenter Name"
            value={doc.metadata.siteCarpenterName || ''}
            onChange={(e) =>
              onChangeDoc((p) => ({
                ...p,
                metadata: { ...p.metadata, siteCarpenterName: e.target.value },
              }))
            }
            placeholder="Site Carpenter"
            className="w-24 sm:w-28 flex-1 min-w-[84px] px-1 py-0.5 text-[10px] leading-tight border border-slate-300 rounded focus:outline-none focus:border-blue-600"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <input
            type="text"
            aria-label="Site Area Name"
            value={doc.metadata.siteAddress}
            onChange={(e) =>
              onChangeDoc((p) => ({
                ...p,
                metadata: { ...p.metadata, siteAddress: e.target.value },
              }))
            }
            placeholder="Site Area"
            className="flex-1 min-w-[120px] px-1 py-0.5 text-[10px] leading-tight border border-slate-300 rounded focus:outline-none focus:border-blue-600"
          />
          <input
            type="date"
            aria-label="Bill Date"
            value={doc.metadata.date}
            onChange={(e) =>
              onChangeDoc((p) => ({
                ...p,
                metadata: { ...p.metadata, date: e.target.value },
              }))
            }
            className="w-[94px] px-1 py-0.5 text-[10px] leading-tight font-mono border border-slate-300 rounded focus:outline-none focus:border-blue-600"
          />
          <button
            type="button"
            onClick={() => setShowDetails((s) => !s)}
            className="inline-flex items-center justify-center gap-0.5 px-1.5 py-0.5 text-[10px] leading-tight font-medium text-blue-700 hover:bg-blue-50 border border-slate-200 rounded transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>{showDetails ? 'Less' : 'More'}</span>
            {showDetails ? <ChevronUp className="w-2.5 h-2.5" /> : <ChevronDown className="w-2.5 h-2.5" />}
          </button>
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
      <div className="flex items-center justify-between gap-2 px-0.5">
        <h1 className="text-xs font-bold text-slate-800 font-display">
          Measurement & Rate Sheet
        </h1>
      </div>
      <div className="bg-white border border-slate-200 rounded-lg px-2 py-1 flex flex-wrap items-center justify-between gap-1.5">
        {presets.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={selectedPresetId || presets[0]?.id || ''}
              onChange={(e) => setSelectedPresetId(e.target.value)}
              aria-label="Select item preset"
              className="px-2 py-1 text-[11px] border border-slate-300 rounded bg-white text-slate-800 focus:outline-none focus:border-blue-600"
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
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Add Preset</span>
            </button>
          </div>
        )}

        <div className="flex items-center gap-1.5 ml-auto">
          <button
            type="button"
            onClick={() => addEmptyRow(undefined, false)}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-white bg-blue-700 hover:bg-blue-800 rounded transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add Row</span>
          </button>
          <button
            type="button"
            onClick={() => addEmptyRow(undefined, true)}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Fixed Item</span>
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
                <tr className="bg-slate-50 border-b border-slate-300 text-slate-600">
                  <th className="py-2.5 px-2 text-center font-semibold w-10 border-r border-slate-200">#</th>
                  <th className="py-2.5 px-2 text-left font-semibold min-w-[180px] border-r border-slate-200">Particulars</th>
                  <th className="py-2.5 px-2 text-center font-semibold w-16 border-r border-slate-200">Type</th>
                  <th className="py-2.5 px-2 text-right font-semibold w-24 border-r border-slate-200">Width ({doc.unit})</th>
                  <th className="py-2.5 px-2 text-right font-semibold w-24 border-r border-slate-200">Height ({doc.unit})</th>
                  <th className="py-2.5 px-2 text-right font-semibold w-16 border-r border-slate-200">SQFT</th>
                  <th className="py-2.5 px-2 text-right font-semibold w-16 border-r border-slate-200">Qty</th>
                  <th className="py-2.5 px-2 text-right font-semibold w-20 border-r border-slate-200">Rate</th>
                  <th className="py-2.5 px-2 text-right font-semibold w-24 border-r border-slate-200">Amount</th>
                  <th className="py-2.5 px-2 text-right font-semibold w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {summary.computedRows.map((cr, idx) => {
                  const { row } = cr;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-1.5 px-2 text-center font-mono tabular-nums text-slate-500 border-r border-slate-200">
                        {idx + 1}
                      </td>
                      <td className="py-1.5 px-1.5 border-r border-slate-200">
                        <input
                          type="text"
                          aria-label={`Particulars row ${idx + 1}`}
                          value={row.particulars}
                          onChange={(e) => updateRow(row.id, { particulars: e.target.value })}
                          className="w-full h-7 px-2 py-1 text-xs text-slate-900 bg-white border border-slate-300 focus:border-blue-600 rounded focus:outline-none"
                        />
                      </td>
                      <td className="py-1.5 px-1.5 text-center border-r border-slate-200">
                        <button
                          type="button"
                          onClick={() =>
                            updateRow(row.id, {
                              isLumpsum: !row.isLumpsum,
                              lumpsumAmount:
                                !row.isLumpsum && !row.lumpsumAmount && cr.amount > 0
                                  ? String(cr.amount)
                                  : row.lumpsumAmount,
                            })
                          }
                          title="Toggle between Measured (W×H) and Fixed Lumpsum amount"
                          className={`h-7 px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                            row.isLumpsum
                              ? 'bg-amber-50 text-amber-800 border-amber-300'
                              : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {row.isLumpsum ? 'Fixed' : 'W × H'}
                        </button>
                      </td>
                      <td className="py-1.5 px-1.5 border-r border-slate-200">
                        <input
                          type="text"
                          aria-label={`Width row ${idx + 1}`}
                          inputMode="decimal"
                          value={row.width}
                          onChange={(e) => updateRow(row.id, { width: e.target.value })}
                          className="w-full h-7 px-2 py-1 text-xs font-mono tabular-nums text-right text-slate-900 bg-white border border-slate-300 focus:border-blue-600 rounded focus:outline-none"
                        />
                      </td>
                      <td className="py-1.5 px-1.5 border-r border-slate-200">
                        <input
                          type="text"
                          aria-label={`Height row ${idx + 1}`}
                          inputMode="decimal"
                          value={row.height}
                          onChange={(e) => updateRow(row.id, { height: e.target.value })}
                          className="w-full h-7 px-2 py-1 text-xs font-mono tabular-nums text-right text-slate-900 bg-white border border-slate-300 focus:border-blue-600 rounded focus:outline-none"
                        />
                      </td>
                      <td className="py-1.5 px-1.5 font-mono tabular-nums text-slate-700 border-r border-slate-200">
                        <div className="h-7 flex items-center justify-end px-2 bg-slate-50 border border-slate-200 rounded">
                          {cr.sqftDisplay}
                        </div>
                      </td>
                      <td className="py-1.5 px-1.5 border-r border-slate-200">
                        <input
                          type="text"
                          aria-label={`Quantity row ${idx + 1}`}
                          inputMode="decimal"
                          value={row.quantity}
                          onChange={(e) => updateRow(row.id, { quantity: e.target.value })}
                          className="w-full h-7 px-1.5 py-1 text-xs font-mono tabular-nums text-right text-slate-900 bg-white border border-slate-300 focus:border-blue-600 rounded focus:outline-none"
                        />
                      </td>
                      <td className="py-1.5 px-1.5 border-r border-slate-200">
                        <input
                          type="text"
                          aria-label={`Rate row ${idx + 1}`}
                          inputMode="decimal"
                          value={row.rate}
                          onChange={(e) => updateRow(row.id, { rate: e.target.value })}
                          className="w-full h-7 px-1.5 py-1 text-xs font-mono tabular-nums text-right text-slate-900 bg-white border border-slate-300 focus:border-blue-600 rounded focus:outline-none"
                        />
                      </td>
                      <td className="py-1.5 px-1.5 text-right font-mono tabular-nums font-semibold text-slate-900 border-r border-slate-200">
                        {row.isLumpsum ? (
                          <input
                            type="text"
                            aria-label={`Amount row ${idx + 1}`}
                            inputMode="decimal"
                            value={row.lumpsumAmount}
                            onChange={(e) => updateRow(row.id, { lumpsumAmount: e.target.value })}
                            className="w-full h-7 px-2 py-1 text-xs font-mono tabular-nums text-right font-semibold text-slate-900 bg-amber-50/40 border border-amber-300 focus:border-blue-600 focus:bg-white rounded focus:outline-none"
                          />
                        ) : (
                          <div className="h-7 flex items-center justify-end px-2 bg-slate-50 border border-slate-200 rounded">
                            {cr.amountDisplay}
                          </div>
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
                <div key={adv.id} className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="text"
                    aria-label="Advance label"
                    value={adv.label}
                    onChange={(e) => updateAdvance(adv.id, { label: e.target.value })}
                    placeholder="Label"
                    className="flex-1 min-w-[90px] px-2 py-1 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                  />
                  <select
                    aria-label="Payment mode"
                    value={adv.paymentMode || 'Cash'}
                    onChange={(e) =>
                      updateAdvance(adv.id, { paymentMode: e.target.value as AdvancePaymentMode })
                    }
                    className="px-1.5 py-1 text-xs border border-slate-300 rounded-md bg-white text-slate-800 focus:outline-none focus:border-blue-600"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Online">Online</option>
                  </select>
                  <input
                    type="date"
                    aria-label="Advance date"
                    value={adv.date || ''}
                    onChange={(e) => updateAdvance(adv.id, { date: e.target.value })}
                    className="w-[112px] px-1.5 py-1 text-[11px] font-mono border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                  />
                  <input
                    type="number"
                    aria-label="Advance amount"
                    value={adv.amount || ''}
                    onChange={(e) =>
                      updateAdvance(adv.id, { amount: Math.max(0, Number(e.target.value) || 0) })
                    }
                    placeholder="Amount"
                    className="w-24 px-2 py-1 text-xs font-mono tabular-nums text-right border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => removeAdvance(adv.id)}
                    aria-label="Remove advance"
                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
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
          {doc.advances
            .filter((a) => Number.isFinite(a.amount) && a.amount > 0)
            .map((adv) => (
              <div key={adv.id} className="flex items-center justify-between text-slate-600 text-xs">
                <span className="truncate max-w-[240px]">{formatAdvanceEntryLabel(adv)}</span>
                <span className="font-mono tabular-nums text-red-700 font-medium">
                  -{formatCurrency(adv.amount, doc.metadata.currencySymbol, doc.rounding)}
                </span>
              </div>
            ))}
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
