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

export const DEFAULT_RATE_PRESETS: RatePreset[] = [
  { id: 'p_wr', category: 'Bedroom', particulars: 'wardrobe (wr)', defaultWidth: '1800', defaultHeight: '2100', defaultRate: '90', isLumpsum: false, defaultAmount: '' },
  { id: 'p_loft', category: 'Bedroom', particulars: 'loft', defaultWidth: '1800', defaultHeight: '750', defaultRate: '90', isLumpsum: false, defaultAmount: '' },
  { id: 'p_dresser', category: 'Bedroom', particulars: 'dresser unit', defaultWidth: '900', defaultHeight: '1800', defaultRate: '90', isLumpsum: false, defaultAmount: '' },
  { id: 'p_study', category: 'Bedroom', particulars: 'study table', defaultWidth: '1200', defaultHeight: '750', defaultRate: '90', isLumpsum: false, defaultAmount: '' },
  { id: 'p_bed', category: 'Bedroom', particulars: 'hydraulic bed', defaultWidth: '', defaultHeight: '', defaultRate: '', isLumpsum: true, defaultAmount: '2500' },
  { id: 'p_tv', category: 'Living', particulars: 'tv unit', defaultWidth: '1850', defaultHeight: '480', defaultRate: '90', isLumpsum: false, defaultAmount: '' },
  { id: 'p_tv_pan', category: 'Living', particulars: 'tv panelling', defaultWidth: '1850', defaultHeight: '1400', defaultRate: '60', isLumpsum: false, defaultAmount: '' },
  { id: 'p_shoe', category: 'Living', particulars: 'gate partition shoe rack', defaultWidth: '', defaultHeight: '', defaultRate: '', isLumpsum: true, defaultAmount: '1000' },
  { id: 'p_crockery', category: 'Kitchen', particulars: 'crockery unit', defaultWidth: '900', defaultHeight: '2100', defaultRate: '90', isLumpsum: false, defaultAmount: '' },
  { id: 'p_base_k', category: 'Kitchen', particulars: 'base kitchen', defaultWidth: '2400', defaultHeight: '750', defaultRate: '90', isLumpsum: false, defaultAmount: '' },
  { id: 'p_wall_k', category: 'Kitchen', particulars: 'kitchen wall unit', defaultWidth: '2400', defaultHeight: '650', defaultRate: '90', isLumpsum: false, defaultAmount: '' },
  { id: 'p_k_loft', category: 'Kitchen', particulars: 'kitchen loft', defaultWidth: '3000', defaultHeight: '750', defaultRate: '90', isLumpsum: false, defaultAmount: '' },
  { id: 'p_pooja', category: 'Pooja', particulars: 'pooja unit', defaultWidth: '1200', defaultHeight: '2100', defaultRate: '90', isLumpsum: false, defaultAmount: '' },
  { id: 'p_pooja_pan', category: 'Pooja', particulars: 'pooja panelling', defaultWidth: '1400', defaultHeight: '1400', defaultRate: '60', isLumpsum: false, defaultAmount: '' },
  { id: 'p_pooja_gate', category: 'Pooja', particulars: 'pooja gate panelling', defaultWidth: '900', defaultHeight: '2050', defaultRate: '150', isLumpsum: false, defaultAmount: '' },
  { id: 'p_vanity', category: 'Bath', particulars: 'mbr vanity', defaultWidth: '600', defaultHeight: '500', defaultRate: '90', isLumpsum: false, defaultAmount: '' },
  { id: 'p_clean', category: 'Misc', particulars: 'cleaning & finishing', defaultWidth: '', defaultHeight: '', defaultRate: '', isLumpsum: true, defaultAmount: '2000' },
];

export const ROOM_PACKAGES: RoomPackage[] = [
  {
    id: 'pkg_2bhk',
    name: '2 BHK Standard Woodwork',
    subtitle: 'Master bedroom, kids room, TV unit, modular kitchen & shoe rack',
    items: [
      { particulars: 'mbr wardrobe', width: '2400', height: '2100', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'mbr loft', width: '2400', height: '750', quantity: '1', rate: '60', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'mbr bed', width: '', height: '', quantity: '', rate: '', isLumpsum: true, lumpsumAmount: '2500' },
      { particulars: 'kbr wardrobe', width: '1800', height: '2100', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'kbr study table', width: '1200', height: '750', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'tv unit', width: '1800', height: '450', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'tv panelling', width: '1800', height: '1400', quantity: '1', rate: '60', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'base kitchen', width: '2600', height: '750', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'kitchen wall unit', width: '2600', height: '650', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'kitchen loft', width: '2600', height: '750', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'shoe rack', width: '', height: '', quantity: '', rate: '', isLumpsum: true, lumpsumAmount: '1000' },
      { particulars: 'cleaning', width: '', height: '', quantity: '', rate: '', isLumpsum: true, lumpsumAmount: '1500' },
    ],
  },
  {
    id: 'pkg_kitchen',
    name: 'Modular Kitchen & Crockery',
    subtitle: 'Base units, wall cabinets, tall crockery & overhead lofts',
    items: [
      { particulars: 'base kitchen (L-shape side A)', width: '2400', height: '750', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'base kitchen (L-shape side B)', width: '1800', height: '750', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'kitchen wall unit', width: '2400', height: '650', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'kitchen loft', width: '4200', height: '800', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'crockery tall unit', width: '900', height: '2100', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'crockery base unit', width: '1200', height: '850', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'crockery wall unit', width: '1200', height: '650', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
    ],
  },
  {
    id: 'pkg_bedroom',
    name: 'Master Bedroom Suite',
    subtitle: 'Full wardrobe, loft, dresser, study & hydraulic bed',
    items: [
      { particulars: 'mbr main wardrobe', width: '2600', height: '2100', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'mbr loft', width: '2600', height: '750', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'mbr dresser', width: '1000', height: '1800', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'mbr window sitter', width: '1200', height: '500', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'mbr vanity', width: '600', height: '450', quantity: '1', rate: '90', isLumpsum: false, lumpsumAmount: '' },
      { particulars: 'mbr hydraulic bed', width: '', height: '', quantity: '', rate: '', isLumpsum: true, lumpsumAmount: '2500' },
    ],
  },
];

export function instantiateRows(items: Omit<BillRow, 'id'>[]): BillRow[] {
  return items.map((item) => ({
    ...item,
    id: createRowId(),
  }));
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
      title: 'Interior Woodwork Bill',
      billNumber: `INV-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 90 + 10))}`,
      date: new Date().toISOString().slice(0, 10),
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
    rows: [
      {
        id: createRowId(),
        particulars: '',
        width: '',
        height: '',
        quantity: '1',
        rate: '90',
        isLumpsum: false,
        lumpsumAmount: '',
      },
    ],
    advances: [],
    gstPercent: 0,
  };
}
