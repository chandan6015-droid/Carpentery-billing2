import {
  BillDocument,
  BillRow,
  MeasurementUnit,
  RatePreset,
  RoomPackage,
  RoundingMode,
  SheetStyle,
  SqftFormula,
} from '../types/bill';
import { createRowId } from '../utils/calculations';

export const DEFAULT_RATE_PRESETS: RatePreset[] = [];

export const ROOM_PACKAGES: RoomPackage[] = [];

export function instantiateRows(items: Omit<BillRow, 'id'>[]): BillRow[] {
  return items.map((item) => ({
    ...item,
    id: createRowId(),
  }));
}

export const MIN_BILL_ROWS = 5;

export function createEmptyBillRow(): BillRow {
  return {
    id: createRowId(),
    particulars: '',
    width: '',
    height: '',
    quantity: '',
    rate: '',
    isLumpsum: false,
    lumpsumAmount: '',
  };
}

export function isEmptyBillRow(row: BillRow): boolean {
  return (
    !row.particulars.trim() &&
    !row.width.trim() &&
    !row.height.trim() &&
    !row.quantity.trim() &&
    !row.rate.trim() &&
    !row.lumpsumAmount.trim()
  );
}

export function ensureMinimumRows(rows: BillRow[], minCount = MIN_BILL_ROWS): BillRow[] {
  if (rows.length >= minCount) return rows;
  const padded = [...rows];
  while (padded.length < minCount) {
    padded.push(createEmptyBillRow());
  }
  return padded;
}

export function createInitialBillDocument(): BillDocument {
  return createBlankBillDocument();
}

export function createBlankBillDocument(): BillDocument {
  return {
    id: `bill_${Date.now().toString(36)}`,
    updatedAt: new Date().toISOString(),
    unit: MeasurementUnit.MM,
    formula: SqftFormula.CARPENTRY_300,
    rounding: RoundingMode.FLOOR,
    sheetStyle: SheetStyle.CLASSIC,
    metadata: {
      title: '',
      billNumber: '',
      date: new Date().toISOString().slice(0, 10),
      siteManagerName: '',
      siteManagerPhone: '',
      siteCarpenterName: '',
      clientName: '',
      clientPhone: '',
      siteAddress: '',
      contractorName: '',
      contractorPhone: '',
      notes: '',
      showSerialNumbers: true,
      showHeaderBlock: true,
      currencySymbol: '₹',
      qtyColumnLabel: 'QTY',
    },
    rows: ensureMinimumRows([]),
    advances: [],
    gstPercent: 0,
  };
}
