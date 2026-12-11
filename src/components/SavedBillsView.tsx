import React, { useState } from 'react';
import { FolderOpen, Trash2, Copy, Plus, Search } from 'lucide-react';
import { BillDocument } from '../types/bill';
import { computeBillSummary, formatCurrency } from '../utils/calculations';

interface SavedBillsViewProps {
  savedBills: BillDocument[];
  activeBillId: string;
  onLoadBill: (bill: BillDocument) => void;
  onDuplicateBill: (bill: BillDocument) => void;
  onDeleteBill: (id: string) => void;
  onCreateNew: () => void;
}

export const SavedBillsView: React.FC<SavedBillsViewProps> = ({
  savedBills,
  activeBillId,
  onLoadBill,
  onDuplicateBill,
  onDeleteBill,
  onCreateNew,
}) => {
  const [query, setQuery] = useState('');

  const filtered = savedBills.filter((b) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      b.metadata.title.toLowerCase().includes(q) ||
      (b.metadata.siteManagerName || '').toLowerCase().includes(q) ||
      (b.metadata.siteCarpenterName || '').toLowerCase().includes(q) ||
      b.metadata.clientName.toLowerCase().includes(q) ||
      b.metadata.billNumber.toLowerCase().includes(q) ||
      b.metadata.siteAddress.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 font-display">Saved Billing Sheets</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Stored locally in your browser · {savedBills.length} saved bills
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search customer, manager, site..."
              className="pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-600 w-56"
            />
          </div>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Blank Bill</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
          <p className="text-sm font-medium text-slate-900">
            {savedBills.length === 0 ? 'No saved bills yet' : 'No bills match your search'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {savedBills.length === 0
              ? 'Save your current bill from the workspace toolbar to access it anytime.'
              : 'Try searching a different customer, site manager, or bill number.'}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-3 px-4 text-left font-semibold">Customer / Site Manager</th>
                <th className="py-3 px-4 text-left font-semibold">Bill No & Date</th>
                <th className="py-3 px-4 text-right font-semibold">Items</th>
                <th className="py-3 px-4 text-right font-semibold">Total</th>
                <th className="py-3 px-4 text-right font-semibold">Balance Due</th>
                <th className="py-3 px-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((bill) => {
                const summary = computeBillSummary(bill);
                const isCurrent = bill.id === activeBillId;
                return (
                  <tr key={bill.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {bill.metadata.clientName || bill.metadata.siteManagerName || bill.metadata.title || 'Untitled Bill'}
                        {isCurrent && (
                          <span className="ml-2 text-[11px] font-normal text-blue-700">
                            · Open
                          </span>
                        )}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        {[bill.metadata.siteManagerName, bill.metadata.siteAddress || bill.metadata.title]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                      <div>{bill.metadata.billNumber}</div>
                      <div className="text-[11px] text-slate-400">{bill.metadata.date}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {bill.rows.length}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                      {formatCurrency(summary.grandTotal, bill.metadata.currencySymbol || '₹', bill.rounding)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(summary.balanceDue, bill.metadata.currencySymbol || '₹', bill.rounding)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onLoadBill(bill)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateBill(bill)}
                          title="Duplicate"
                          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBill(bill.id)}
                          title="Delete"
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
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
  );
};
