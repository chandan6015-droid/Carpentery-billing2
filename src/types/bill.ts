export enum MeasurementUnit {
  MM = 'mm',
  INCH = 'inch',
  FEET = 'ft',
}

export enum SqftFormula {
  CARPENTRY_300 = 'carpentry_300', // 300mm = 1ft (90,000 sq.mm per sqft)
  EXACT_304 = 'exact_304',         // 304.8mm = 1ft (92,903.04 sq.mm per sqft)
}

export enum RoundingMode {
  FLOOR = 'floor',     // Carpentry ledger standard (truncates decimals, matches reference sheet)
  NEAREST = 'nearest', // Standard rounding
  EXACT = 'exact',     // 2 decimal places
}

export enum SheetStyle {
  CLASSIC = 'classic', // Classic black-bordered spreadsheet grid
  STUDIO = 'studio',   // Formal architectural quotation & invoice header
  COMPACT = 'compact', // Dense site-copy ledger
}

export interface BillRow {
  id: string;
  sl?: string;
  particulars: string;
  width: string;     // Stored as string for smooth numeric editing & blank lumpsum rows
  height: string;
  quantity: string;  // Defaults to '1' for measured rows, blank for lumpsum
  rate: string;
  isLumpsum: boolean;
  lumpsumAmount: string;
  customSqft?: string; // Optional override if user types SQFT directly
}

export type AdvancePaymentMode = 'Cash' | 'Online';

export interface AdvanceEntry {
  id: string;
  label: string;
  amount: number;
  paymentMode?: AdvancePaymentMode;
  date?: string;
}

export interface BillMetadata {
  title: string;
  billNumber: string;
  date: string;
  siteManagerName: string;
  siteManagerPhone: string;
  siteCarpenterName: string;
  clientName: string;
  clientPhone: string;
  siteAddress: string;
  contractorName: string;
  contractorPhone: string;
  notes: string;
  showSerialNumbers: boolean;
  showHeaderBlock: boolean;
  currencySymbol: string;
  qtyColumnLabel: string; // e.g., 'quality' or 'QTY'
}

export interface BillDocument {
  id: string;
  updatedAt: string;
  unit: MeasurementUnit;
  formula: SqftFormula;
  rounding: RoundingMode;
  sheetStyle: SheetStyle;
  metadata: BillMetadata;
  rows: BillRow[];
  advances: AdvanceEntry[];
  gstPercent: number;
}

export interface RatePreset {
  id: string;
  category: string;
  particulars: string;
  defaultWidth: string;
  defaultHeight: string;
  defaultRate: string;
  isLumpsum: boolean;
  defaultAmount: string;
}

export interface RoomPackage {
  id: string;
  name: string;
  subtitle: string;
  items: Omit<BillRow, 'id'>[];
}
