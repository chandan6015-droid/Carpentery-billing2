import React from 'react';
import { BillDocument, SheetStyle } from '../types/bill';
import { BillSummary, formatAdvanceEntryLabel, formatCurrency, formatNumber } from '../utils/calculations';

interface BillSheetPreviewProps {
  doc: BillDocument;
  summary: BillSummary;
}

export const BillSheetPreview: React.FC<BillSheetPreviewProps> = ({ doc, summary }) => {
  const isClassic = doc.sheetStyle === SheetStyle.CLASSIC;
  const isStudio = doc.sheetStyle === SheetStyle.STUDIO;
  const isCompact = doc.sheetStyle === SheetStyle.COMPACT;

  const hasHeaderInfo = Boolean(
    (doc.metadata.siteManagerName || '').trim() ||
      (doc.metadata.siteManagerPhone || '').trim() ||
      (doc.metadata.siteCarpenterName || '').trim() ||
      doc.metadata.clientName.trim() ||
      doc.metadata.siteAddress.trim()
  );
  const showHeader = isStudio || doc.metadata.showHeaderBlock || hasHeaderInfo;
  const borderColor = isClassic ? 'border-slate-700' : 'border-slate-300';
  const cellPad = isCompact ? 'py-1 px-2 text-[11px]' : 'py-1.5 px-2.5 text-xs';

  return (
    <div className="print-only-sheet bg-white border border-slate-200 rounded-lg p-4 sm:p-6 text-slate-950">
      {showHeader && (
        <div className="print-sheet-header mb-2 pb-1.5 border-b border-slate-300 space-y-1.5">
          {doc.metadata.clientName && (
            <div className="text-center pb-1 border-b border-slate-200">
              <div className="text-[9px] font-medium uppercase tracking-wide text-slate-500 leading-none mb-0.5">
                Customer Name
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-slate-950 font-display leading-tight">
                {doc.metadata.clientName}
              </h1>
            </div>
          )}
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-0.5">
              {(doc.metadata.contractorName || doc.metadata.title) && (
                <h2 className="text-xs font-semibold text-slate-800 font-display">
                  {doc.metadata.contractorName || doc.metadata.title}
                </h2>
              )}
              {(doc.metadata.siteManagerName || doc.metadata.siteManagerPhone) && (
                <p className="text-[11px] text-slate-950 font-semibold">
                  {doc.metadata.siteManagerName ? `Site Manager: ${doc.metadata.siteManagerName}` : ''}
                  {doc.metadata.siteManagerName && doc.metadata.siteManagerPhone ? ' · ' : ''}
                  {doc.metadata.siteManagerPhone ? `Mob: ${doc.metadata.siteManagerPhone}` : ''}
                </p>
              )}
              {doc.metadata.siteCarpenterName && (
                <p className="text-[11px] text-slate-900 font-medium">
                  Site Carpenter: {doc.metadata.siteCarpenterName}
                </p>
              )}
              {doc.metadata.siteAddress && (
                <p className="text-[10px] text-slate-700">
                  Site Area: {doc.metadata.siteAddress}
                </p>
              )}
            </div>
            <div className="text-right font-mono tabular-nums text-[10px] space-y-0.5">
              {doc.metadata.billNumber && (
                <div className="font-semibold text-slate-900">BILL NO: {doc.metadata.billNumber}</div>
              )}
              {doc.metadata.date && <div className="text-slate-700">DATE: {doc.metadata.date}</div>}
              {doc.metadata.contractorPhone && (
                <div className="text-slate-700">Ph: {doc.metadata.contractorPhone}</div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className={`w-full border-collapse border ${borderColor}`}>
          <thead>
            <tr className={isStudio ? 'bg-slate-100' : 'bg-white'}>
              <th className={`border ${borderColor} ${cellPad} text-center font-semibold w-10`}>SL</th>
              <th className={`border ${borderColor} ${cellPad} text-center font-semibold`}>PARTICULARS</th>
              <th className={`border ${borderColor} ${cellPad} text-center font-semibold w-16`}>WIDTH</th>
              <th className={`border ${borderColor} ${cellPad} text-center font-semibold w-20`}>HEIGHT</th>
              <th className={`border ${borderColor} ${cellPad} text-center font-semibold w-14`}>SQFT</th>
              <th className={`border ${borderColor} ${cellPad} text-center font-semibold w-16`}>
                {doc.metadata.qtyColumnLabel || 'quality'}
              </th>
              <th className={`border ${borderColor} ${cellPad} text-center font-semibold w-14`}>RATE</th>
              <th className={`border ${borderColor} ${cellPad} text-center font-semibold w-24`}>AMOUNT</th>
            </tr>
          </thead>
          <tbody>
            {summary.computedRows.map((cr, index) => {
              const slText = doc.metadata.showSerialNumbers
                ? String(index + 1)
                : cr.row.sl || '';
              return (
                <tr key={cr.row.id}>
                  <td className={`border ${borderColor} ${cellPad} text-center font-mono tabular-nums`}>
                    {slText}
                  </td>
                  <td className={`border ${borderColor} ${cellPad} text-left`}>
                    {cr.row.particulars}
                  </td>
                  <td className={`border ${borderColor} ${cellPad} text-right font-mono tabular-nums`}>
                    {cr.row.width}
                  </td>
                  <td className={`border ${borderColor} ${cellPad} text-right font-mono tabular-nums`}>
                    {cr.row.height}
                  </td>
                  <td className={`border ${borderColor} ${cellPad} text-right font-mono tabular-nums`}>
                    {cr.sqftDisplay}
                  </td>
                  <td className={`border ${borderColor} ${cellPad} text-right font-mono tabular-nums`}>
                    {cr.row.quantity}
                  </td>
                  <td className={`border ${borderColor} ${cellPad} text-right font-mono tabular-nums`}>
                    {cr.row.rate}
                  </td>
                  <td className={`border ${borderColor} ${cellPad} text-right font-mono tabular-nums`}>
                    {cr.row.isLumpsum
                      ? cr.amount > 0
                        ? formatCurrency(cr.amount, doc.metadata.currencySymbol, doc.rounding)
                        : ''
                      : cr.amount > 0
                        ? formatCurrency(cr.amount, doc.metadata.currencySymbol, doc.rounding)
                        : ''}
                  </td>
                </tr>
              );
            })}

            {Array.from({ length: Math.max(0, 5 - summary.computedRows.length) }).map((_, padIdx) => {
              const rowNumber = summary.computedRows.length + padIdx + 1;
              return (
                <tr key={`pad_${rowNumber}`}>
                  <td className={`border ${borderColor} ${cellPad} text-center font-mono tabular-nums`}>
                    {doc.metadata.showSerialNumbers ? String(rowNumber) : ''}
                  </td>
                  <td className={`border ${borderColor} ${cellPad} h-6`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                </tr>
              );
            })}

            {/* Subtotal Row */}
            <tr>
              <td className={`border ${borderColor} ${cellPad}`} />
              <td className={`border ${borderColor} ${cellPad} font-semibold`}>
                {doc.gstPercent > 0 ? 'SUBTOTAL' : ''}
              </td>
              <td className={`border ${borderColor} ${cellPad}`} />
              <td className={`border ${borderColor} ${cellPad}`} />
              <td className={`border ${borderColor} ${cellPad}`} />
              <td className={`border ${borderColor} ${cellPad}`} />
              <td className={`border ${borderColor} ${cellPad}`} />
              <td className={`border ${borderColor} ${cellPad} text-right font-mono tabular-nums font-bold text-sm`}>
                {formatCurrency(summary.subtotal, doc.metadata.currencySymbol, doc.rounding)}
              </td>
            </tr>

            {doc.gstPercent > 0 && (
              <>
                <tr>
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`}>GST ({doc.gstPercent}%)</td>
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad} text-right font-mono tabular-nums`}>
                    {formatCurrency(summary.gstAmount, doc.metadata.currencySymbol, doc.rounding)}
                  </td>
                </tr>
                <tr>
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad} font-semibold`}>GRAND TOTAL</td>
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad} text-right font-mono tabular-nums font-bold text-sm`}>
                    {formatCurrency(summary.grandTotal, doc.metadata.currencySymbol, doc.rounding)}
                  </td>
                </tr>
              </>
            )}

            {summary.totalAdvance > 0 && (
              <>
                {doc.advances
                  .filter((a) => Number.isFinite(a.amount) && a.amount > 0)
                  .map((adv) => (
                    <tr key={adv.id}>
                      <td className={`border ${borderColor} ${cellPad}`} />
                      <td className={`border ${borderColor} ${cellPad}`}>
                        {formatAdvanceEntryLabel(adv)}
                      </td>
                      <td className={`border ${borderColor} ${cellPad}`} />
                      <td className={`border ${borderColor} ${cellPad}`} />
                      <td className={`border ${borderColor} ${cellPad}`} />
                      <td className={`border ${borderColor} ${cellPad}`} />
                      <td className={`border ${borderColor} ${cellPad}`} />
                      <td className={`border ${borderColor} ${cellPad} text-right font-mono tabular-nums font-bold`}>
                        -{doc.metadata.currencySymbol}
                        {formatNumber(adv.amount, doc.rounding)}
                      </td>
                    </tr>
                  ))}
                <tr>
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad} font-semibold`}>
                    {isStudio ? 'BALANCE DUE' : ''}
                  </td>
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad}`} />
                  <td className={`border ${borderColor} ${cellPad} text-right font-mono tabular-nums font-bold text-sm`}>
                    {formatCurrency(summary.balanceDue, doc.metadata.currencySymbol, doc.rounding)}
                  </td>
                </tr>
              </>
            )}

            {isClassic && (
              <tr>
                <td className={`border ${borderColor} h-6`} />
                <td className={`border ${borderColor} h-6`} />
                <td className={`border ${borderColor} h-6`} />
                <td className={`border ${borderColor} h-6`} />
                <td className={`border ${borderColor} h-6`} />
                <td className={`border ${borderColor} h-6`} />
                <td className={`border ${borderColor} h-6`} />
                <td className={`border ${borderColor} h-6`} />
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isStudio && (
        <div className="mt-6 pt-4 border-t border-slate-200 flex flex-wrap items-end justify-between gap-4 text-xs text-slate-600">
          <div className="max-w-md">
            {doc.metadata.notes && <p>{doc.metadata.notes}</p>}
          </div>
          <div className="text-right">
            <div className="h-8" />
            <div className="border-t border-slate-400 pt-1 px-4 font-medium text-slate-800">
              Authorized Signature
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
