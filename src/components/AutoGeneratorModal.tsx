import React, { useMemo, useState } from 'react';
import { X, Layers, FileText, ArrowRight } from 'lucide-react';
import { ROOM_PACKAGES, instantiateRows } from '../data/presets';
import { BillRow, MeasurementUnit, RoundingMode, SqftFormula } from '../types/bill';
import { computeRow, parseBulkMeasurements } from '../utils/calculations';

interface AutoGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyRows: (rows: BillRow[], mode: 'replace' | 'append') => void;
  unit: MeasurementUnit;
  formula: SqftFormula;
  rounding: RoundingMode;
}

const SAMPLE_BULK_TEXT = `kbr wr study table 715 x 900 rate 90
kbr wr 2013 x 2060 90
kbr loft 2400 x 1200 60
tv unit 1850 x 480 90
tv panelling 945 x 1850 60
crockery unit 800 x 2100 90
pooja unit 1400 x 2100 90
bed 2500
cleaning 2000`;

export const AutoGeneratorModal: React.FC<AutoGeneratorModalProps> = ({
  isOpen,
  onClose,
  onApplyRows,
  unit,
  formula,
  rounding,
}) => {
  const [mode, setMode] = useState<'packages' | 'bulk'>('packages');
  const [insertAction, setInsertAction] = useState<'replace' | 'append'>('replace');
  const [bulkText, setBulkText] = useState(SAMPLE_BULK_TEXT);
  const [defaultRate, setDefaultRate] = useState('90');

  const parsedPreview = useMemo(() => {
    const rows = parseBulkMeasurements(bulkText, defaultRate);
    return rows.map((row) => computeRow(row, unit, formula, rounding));
  }, [bulkText, defaultRate, unit, formula, rounding]);

  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auto-gen-title"
    >
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="auto-gen-title" className="text-lg font-semibold text-slate-900 font-display">
              Auto-Generate Billing Sheet
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose a room package or paste rough site measurements to build a formatted sheet.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close generator"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('packages')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'packages'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Room Packages</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('bulk')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'bulk'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Quick-Paste Notes</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Insert mode:</span>
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setInsertAction('replace')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  insertAction === 'replace'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Replace Sheet
              </button>
              <button
                type="button"
                onClick={() => setInsertAction('append')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  insertAction === 'append'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Append Rows
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {mode === 'packages' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {ROOM_PACKAGES.map((pkg) => {
                const totalItems = pkg.items.length;
                return (
                  <div
                    key={pkg.id}
                    className="p-4 border border-slate-200 rounded-lg flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{pkg.name}</div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{pkg.subtitle}</p>
                      <div className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
                        {totalItems} line items · Ready to edit
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onApplyRows(instantiateRows(pkg.items), insertAction);
                        onClose();
                      }}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>{insertAction === 'replace' ? 'Generate Sheet' : 'Add Items'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600">
                  Type or paste one item per line: <span className="font-mono text-slate-800">item width x height rate</span> or <span className="font-mono text-slate-800">item amount</span>
                </p>
                <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                  <span>Default Rate:</span>
                  <input
                    type="number"
                    value={defaultRate}
                    onChange={(e) => setDefaultRate(e.target.value)}
                    className="w-20 px-2.5 py-1 border border-slate-300 rounded-md text-xs font-mono tabular-nums text-right focus:outline-none focus:border-blue-600"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Rough Measurements Input
                  </label>
                  <textarea
                    rows={10}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder="kbr wr 2013 x 2060 90&#10;tv unit 1850 x 480 90&#10;bed 2500"
                    className="w-full p-3 border border-slate-300 rounded-lg font-mono text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-700 mb-1.5">
                    Parsed Preview ({parsedPreview.length} rows)
                  </div>
                  <div className="border border-slate-200 rounded-lg overflow-hidden max-h-[224px] overflow-y-auto">
                    <table className="w-full text-xs border-collapse">
                      <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                          <th className="py-1.5 px-2 text-left font-medium text-slate-600">Particulars</th>
                          <th className="py-1.5 px-2 text-right font-medium text-slate-600">W×H</th>
                          <th className="py-1.5 px-2 text-right font-medium text-slate-600">Sqft</th>
                          <th className="py-1.5 px-2 text-right font-medium text-slate-600">Amt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedPreview.map((cr) => (
                          <tr key={cr.row.id}>
                            <td className="py-1.5 px-2 text-slate-800 truncate max-w-[140px]">
                              {cr.row.particulars || '—'}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono tabular-nums text-slate-600">
                              {cr.row.isLumpsum ? 'Fixed' : `${cr.row.width || '0'}×${cr.row.height || '0'}`}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono tabular-nums text-slate-600">
                              {cr.sqftDisplay || '—'}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono tabular-nums font-medium text-slate-900">
                              {cr.amountDisplay || '0'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={parsedPreview.length === 0}
                  onClick={() => {
                    onApplyRows(
                      parsedPreview.map((p) => p.row),
                      insertAction
                    );
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-40 rounded-lg transition-colors cursor-pointer"
                >
                  <span>Insert {parsedPreview.length} Parsed Rows</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
