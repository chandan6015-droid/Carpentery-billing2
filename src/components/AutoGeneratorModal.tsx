import React, { useMemo, useState } from 'react';
import { X, ArrowRight } from 'lucide-react';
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

export const AutoGeneratorModal: React.FC<AutoGeneratorModalProps> = ({
  isOpen,
  onClose,
  onApplyRows,
  unit,
  formula,
  rounding,
}) => {
  const [insertAction, setInsertAction] = useState<'replace' | 'append'>('replace');
  const [bulkText, setBulkText] = useState('');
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
              Type or paste your own measurements to automatically generate formatted sheet rows.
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
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700">
              <span>Default Rate:</span>
              <input
                type="number"
                value={defaultRate}
                onChange={(e) => setDefaultRate(e.target.value)}
                className="w-20 px-2.5 py-1 border border-slate-300 rounded-md bg-white text-xs font-mono tabular-nums text-right focus:outline-none focus:border-blue-600"
              />
            </label>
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

        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          <p className="text-xs text-slate-600">
            One item per line: <span className="font-mono text-slate-800">item width x height rate</span> or <span className="font-mono text-slate-800">item amount</span>
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Measurements Input
              </label>
              <textarea
                rows={10}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder="Type your items here..."
                className="w-full p-3 border border-slate-300 rounded-lg font-mono text-xs text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <div className="text-xs font-medium text-slate-700 mb-1.5">
                Parsed Preview ({parsedPreview.length} rows)
              </div>
              <div className="border border-slate-200 rounded-lg overflow-hidden max-h-[224px] overflow-y-auto">
                {parsedPreview.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    Entered rows will preview here.
                  </div>
                ) : (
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
                )}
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
      </div>
    </div>
  );
};
