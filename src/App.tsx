import { useEffect, useMemo, useState } from 'react';
import {
  Wand2,
  ImageDown,
  FileSpreadsheet,
  Save,
  FilePlus2,
  Check,
  Printer,
  Share2,
} from 'lucide-react';
import {
  BillDocument,
  BillRow,
  MeasurementUnit,
  RatePreset,
  RoundingMode,
  SheetStyle,
  SqftFormula,
} from './types/bill';
import {
  DEFAULT_RATE_PRESETS,
  createBlankBillDocument,
  createInitialBillDocument,
} from './data/presets';
import {
  computeBillSummary,
  createRowId,
  decodeBillFromUrlHash,
  exportBillToCsv,
  exportBillToPng,
  formatCurrency,
} from './utils/calculations';
import { TopBar, ActiveTab } from './components/TopBar';
import { SpreadsheetEditor } from './components/SpreadsheetEditor';
import { BillSheetPreview } from './components/BillSheetPreview';
import { AutoGeneratorModal } from './components/AutoGeneratorModal';
import { ShareModal } from './components/ShareModal';
import { SavedBillsView } from './components/SavedBillsView';
import { RateCatalogView } from './components/RateCatalogView';
import { AdBanner } from './components/AdBanner';

const STORAGE_ACTIVE_KEY = 'billcraft_active_doc_v1';
const STORAGE_SAVED_KEY = 'billcraft_saved_docs_v1';
const STORAGE_PRESETS_KEY = 'billcraft_rate_presets_v1';

function loadFromStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

function normalizeLoadedBill(doc: BillDocument): BillDocument {
  if (
    doc.metadata &&
    doc.metadata.clientName === 'Sharma Residence' &&
    doc.metadata.billNumber === 'INV-2026-01' &&
    doc.rows.length === 31
  ) {
    return createBlankBillDocument();
  }
  if (doc.metadata && doc.metadata.clientPhone === undefined) {
    return {
      ...doc,
      metadata: {
        ...doc.metadata,
        clientPhone: '',
        showHeaderBlock: true,
      },
    };
  }
  return doc;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('workspace');
  const [doc, setDoc] = useState<BillDocument>(() => {
    const fromUrl = decodeBillFromUrlHash();
    if (fromUrl) return normalizeLoadedBill(fromUrl);
    return normalizeLoadedBill(loadFromStorage(STORAGE_ACTIVE_KEY, createInitialBillDocument));
  });
  const [savedBills, setSavedBills] = useState<BillDocument[]>(() =>
    loadFromStorage(STORAGE_SAVED_KEY, () => [])
  );
  const [presets, setPresets] = useState<RatePreset[]>(() =>
    loadFromStorage(STORAGE_PRESETS_KEY, () => DEFAULT_RATE_PRESETS)
  );
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_KEY, JSON.stringify(doc));
    } catch {
      // Ignore storage quota errors
    }
  }, [doc]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedBills));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedBills]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PRESETS_KEY, JSON.stringify(presets));
    } catch {
      // Ignore storage quota errors
    }
  }, [presets]);

  const summary = useMemo(() => computeBillSummary(doc), [doc]);

  const handlePrint = () => {
    const previousTitle = document.title;
    const customerPart = doc.metadata.clientName?.trim() || doc.metadata.title?.trim() || 'Woodwork-Bill';
    const billPart = doc.metadata.billNumber?.trim();
    document.title = billPart ? `${customerPart} - ${billPart}` : customerPart;
    window.print();
    window.setTimeout(() => {
      document.title = previousTitle;
    }, 500);
  };

  const handleSaveBill = () => {
    const stamped: BillDocument = {
      ...doc,
      updatedAt: new Date().toISOString(),
    };
    setSavedBills((prev) => {
      const exists = prev.some((b) => b.id === stamped.id);
      if (exists) {
        return prev.map((b) => (b.id === stamped.id ? stamped : b));
      }
      return [stamped, ...prev];
    });
    setSaveFeedback(true);
    window.setTimeout(() => setSaveFeedback(false), 1800);
  };

  const handleApplyGeneratedRows = (rows: BillRow[], mode: 'replace' | 'append') => {
    setDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      rows: mode === 'replace' ? rows : [...prev.rows, ...rows],
    }));
  };

  const handleCreateNewBlank = () => {
    const blank = createBlankBillDocument();
    setDoc(blank);
    setActiveTab('workspace');
  };

  const handleLoadBill = (bill: BillDocument) => {
    setDoc(bill);
    setActiveTab('workspace');
  };

  const handleDuplicateBill = (bill: BillDocument) => {
    const copy: BillDocument = {
      ...bill,
      id: `bill_${Date.now().toString(36)}`,
      updatedAt: new Date().toISOString(),
      metadata: {
        ...bill.metadata,
        title: `${bill.metadata.title} (Copy)`,
        billNumber: `${bill.metadata.billNumber}-C`,
      },
    };
    setSavedBills((prev) => [copy, ...prev]);
  };

  const handleDeleteBill = (id: string) => {
    setSavedBills((prev) => prev.filter((b) => b.id !== id));
  };

  const handleInsertPresetIntoBill = (preset: RatePreset) => {
    const row: BillRow = {
      id: createRowId(),
      particulars: preset.particulars,
      width: preset.defaultWidth,
      height: preset.defaultHeight,
      quantity: preset.isLumpsum ? '' : '1',
      rate: preset.defaultRate,
      isLumpsum: preset.isLumpsum,
      lumpsumAmount: preset.defaultAmount,
    };
    setDoc((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      rows: [...prev.rows, row],
    }));
    setActiveTab('workspace');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar activeTab={activeTab} onTabChange={setActiveTab} onPrint={handlePrint} />

      <main className="print-reset flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {(activeTab === 'workspace' || activeTab === 'preview') && (
          <section className="no-print bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setIsGeneratorOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Auto-Generate Sheet</span>
              </button>

              <div className="h-5 w-px bg-slate-200 hidden sm:block" aria-hidden="true" />

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <span>Unit:</span>
                <select
                  value={doc.unit}
                  onChange={(e) =>
                    setDoc((p) => ({ ...p, unit: e.target.value as MeasurementUnit }))
                  }
                  className="px-2 py-1.5 border border-slate-300 rounded-md bg-white text-slate-900 font-medium focus:outline-none focus:border-blue-600"
                >
                  <option value={MeasurementUnit.MM}>mm</option>
                  <option value={MeasurementUnit.INCH}>inch</option>
                  <option value={MeasurementUnit.FEET}>feet</option>
                </select>
              </label>

              {doc.unit === MeasurementUnit.MM && (
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                  <span>Formula:</span>
                  <select
                    value={doc.formula}
                    onChange={(e) =>
                      setDoc((p) => ({ ...p, formula: e.target.value as SqftFormula }))
                    }
                    className="px-2 py-1.5 border border-slate-300 rounded-md bg-white text-slate-900 font-medium focus:outline-none focus:border-blue-600"
                  >
                    <option value={SqftFormula.CARPENTRY_300}>300mm = 1ft (Standard)</option>
                    <option value={SqftFormula.EXACT_304}>304.8mm = 1ft (Exact)</option>
                  </select>
                </label>
              )}

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <span>Round:</span>
                <select
                  value={doc.rounding}
                  onChange={(e) =>
                    setDoc((p) => ({ ...p, rounding: e.target.value as RoundingMode }))
                  }
                  className="px-2 py-1.5 border border-slate-300 rounded-md bg-white text-slate-900 font-medium focus:outline-none focus:border-blue-600"
                >
                  <option value={RoundingMode.FLOOR}>Ledger Floor</option>
                  <option value={RoundingMode.NEAREST}>Nearest Rupee</option>
                  <option value={RoundingMode.EXACT}>2 Decimals</option>
                </select>
              </label>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: SheetStyle.CLASSIC, label: 'Classic Grid' },
                    { id: SheetStyle.STUDIO, label: 'Studio Quote' },
                    { id: SheetStyle.COMPACT, label: 'Compact' },
                  ] as const
                ).map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => setDoc((p) => ({ ...p, sheetStyle: style.id }))}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      doc.sheetStyle === style.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {style.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCreateNewBlank}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>New</span>
              </button>
              <button
                type="button"
                onClick={handleSaveBill}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {saveFeedback ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Save className="w-3.5 h-3.5" />}
                <span>{saveFeedback ? 'Saved' : 'Save'}</span>
              </button>
              <button
                type="button"
                onClick={() => exportBillToPng(doc, summary)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <ImageDown className="w-3.5 h-3.5" />
                <span>Download PNG</span>
              </button>
              <button
                type="button"
                onClick={() => exportBillToCsv(doc, summary)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setIsShareOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 border border-blue-200 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>
            </div>
          </section>
        )}

        {activeTab === 'workspace' && (
          <div className="print-reset grid grid-cols-1 xl:grid-cols-[1.12fr_0.88fr] gap-6 items-start">
            <div className="no-print space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                <h1 className="text-base font-bold text-slate-900 font-display">
                  Measurement & Rate Sheet
                </h1>
                <div className="text-xs text-slate-500 font-mono tabular-nums">
                  {doc.rows.length} rows · {summary.totalSqft.toFixed(1)} sq.ft · Balance{' '}
                  {formatCurrency(summary.balanceDue, doc.metadata.currencySymbol || '₹', doc.rounding)}
                </div>
              </div>
              <SpreadsheetEditor
                doc={doc}
                summary={summary}
                presets={presets}
                onChangeDoc={setDoc}
              />
            </div>

            <div className="print-reset space-y-3 xl:sticky xl:top-20">
              <div className="no-print flex items-baseline justify-between gap-2 px-1">
                <h2 className="text-base font-bold text-slate-900 font-display">
                  Automatic Sheet Design Preview
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  Expand Full Sheet
                </button>
              </div>
              <BillSheetPreview doc={doc} summary={summary} />
            </div>
          </div>
        )}

        {activeTab === 'preview' && (
          <div className="print-reset max-w-4xl mx-auto space-y-4">
            <div className="no-print flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-lg font-bold text-slate-900 font-display">
                  Print & Share Preview
                </h1>
                <p className="text-xs text-slate-500">
                  {doc.rows.length} items · Total {formatCurrency(summary.grandTotal, doc.metadata.currencySymbol || '₹', doc.rounding)} · Balance {formatCurrency(summary.balanceDue, doc.metadata.currencySymbol || '₹', doc.rounding)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('workspace')}
                  className="px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                >
                  Back to Editor
                </button>
                <button
                  type="button"
                  onClick={() => exportBillToPng(doc, summary)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                >
                  <ImageDown className="w-4 h-4" />
                  <span>Download PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsShareOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 border border-blue-200 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print / Save PDF</span>
                </button>
              </div>
            </div>
            <BillSheetPreview doc={doc} summary={summary} />
          </div>
        )}

        {activeTab === 'saved' && (
          <div className="no-print">
            <SavedBillsView
              savedBills={savedBills}
              activeBillId={doc.id}
              onLoadBill={handleLoadBill}
              onDuplicateBill={handleDuplicateBill}
              onDeleteBill={handleDeleteBill}
              onCreateNew={handleCreateNewBlank}
            />
          </div>
        )}

        {activeTab === 'rates' && (
          <div className="no-print">
            <RateCatalogView
              presets={presets}
              onChangePresets={setPresets}
              onResetDefaults={() => setPresets(DEFAULT_RATE_PRESETS)}
              onInsertIntoActiveBill={handleInsertPresetIntoBill}
            />
          </div>
        )}

        {(activeTab === 'saved' || activeTab === 'rates') && (
          <div className="hidden print:block">
            <BillSheetPreview doc={doc} summary={summary} />
          </div>
        )}

        <AdBanner />
      </main>

      <AutoGeneratorModal
        isOpen={isGeneratorOpen}
        onClose={() => setIsGeneratorOpen(false)}
        onApplyRows={handleApplyGeneratedRows}
        unit={doc.unit}
        formula={doc.formula}
        rounding={doc.rounding}
      />

      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        doc={doc}
        summary={summary}
      />
    </div>
  );
}
