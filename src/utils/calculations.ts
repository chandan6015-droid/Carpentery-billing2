import {
  AdvanceEntry,
  BillDocument,
  BillRow,
  MeasurementUnit,
  RoundingMode,
  SqftFormula,
} from '../types/bill';

export interface ComputedRow {
  row: BillRow;
  sqftRaw: number;
  sqftDisplay: string;
  amount: number;
  amountDisplay: string;
}

export interface BillSummary {
  computedRows: ComputedRow[];
  totalSqft: number;
  subtotal: number;
  gstAmount: number;
  grandTotal: number;
  totalAdvance: number;
  advanceLabel: string;
  balanceDue: number;
  measuredCount: number;
  lumpsumCount: number;
}

export function createRowId(): string {
  return `row_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function applyRounding(value: number, mode: RoundingMode): number {
  if (!Number.isFinite(value)) return 0;
  switch (mode) {
    case RoundingMode.FLOOR:
      return Math.floor(value + 1e-6);
    case RoundingMode.NEAREST:
      return Math.round(value);
    case RoundingMode.EXACT:
      return Math.round(value * 100) / 100;
  }
}

export function calculateSqft(
  widthVal: number,
  heightVal: number,
  unit: MeasurementUnit,
  formula: SqftFormula
): number {
  if (widthVal <= 0 || heightVal <= 0) return 0;
  switch (unit) {
    case MeasurementUnit.MM: {
      const divisor = formula === SqftFormula.CARPENTRY_300 ? 90000 : 92903.04;
      return (widthVal * heightVal) / divisor;
    }
    case MeasurementUnit.INCH:
      return (widthVal * heightVal) / 144;
    case MeasurementUnit.FEET:
      return widthVal * heightVal;
  }
}

export function computeRow(
  row: BillRow,
  unit: MeasurementUnit,
  formula: SqftFormula,
  rounding: RoundingMode
): ComputedRow {
  const w = parseFloat(row.width);
  const h = parseFloat(row.height);
  const qty = parseFloat(row.quantity || '1');
  const rate = parseFloat(row.rate);

  const validQty = Number.isFinite(qty) && qty > 0 ? qty : 1;
  const validRate = Number.isFinite(rate) && rate >= 0 ? rate : 0;

  let sqftRaw = 0;
  if (row.customSqft && row.customSqft.trim() !== '') {
    const custom = parseFloat(row.customSqft);
    if (Number.isFinite(custom) && custom > 0) {
      sqftRaw = custom;
    }
  } else if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
    sqftRaw = calculateSqft(w, h, unit, formula);
  }

  const sqftRounded =
    rounding === RoundingMode.EXACT
      ? Math.round(sqftRaw * 100) / 100
      : Math.round(sqftRaw);
  const sqftDisplay =
    sqftRaw > 0
      ? rounding === RoundingMode.EXACT
        ? sqftRounded.toFixed(2)
        : String(sqftRounded)
      : '';

  if (row.isLumpsum) {
    const rawAmt = parseFloat(row.lumpsumAmount);
    const amount =
      Number.isFinite(rawAmt) && rawAmt > 0
        ? applyRounding(rawAmt, rounding)
        : row.lumpsumAmount.trim() === '' && validRate > 0
          ? applyRounding(validQty * validRate, rounding)
          : 0;
    return {
      row,
      sqftRaw,
      sqftDisplay,
      amount,
      amountDisplay: amount > 0 ? formatNumber(amount, rounding) : '',
    };
  }

  const rawAmount = sqftRaw * validQty * validRate;
  const amount = sqftRaw > 0 && validRate > 0 ? applyRounding(rawAmount, rounding) : 0;

  return {
    row,
    sqftRaw,
    sqftDisplay,
    amount,
    amountDisplay: amount > 0 ? formatNumber(amount, rounding) : '',
  };
}

export function formatNumber(val: number, rounding: RoundingMode): string {
  if (rounding === RoundingMode.EXACT) {
    return val.toFixed(2);
  }
  return String(Math.round(val));
}

export function formatCurrency(val: number, symbol: string, rounding: RoundingMode): string {
  const formatted =
    rounding === RoundingMode.EXACT
      ? val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : Math.round(val).toLocaleString('en-IN');
  return symbol ? `${symbol}${formatted}` : formatted;
}

export function formatAdvanceEntryLabel(adv: AdvanceEntry): string {
  const base = adv.label.trim() || `advance ${formatShortK(adv.amount)}`;
  const meta = [adv.paymentMode, adv.date].filter(Boolean).join(' · ');
  return meta ? `${base} (${meta})` : base;
}

export function buildAdvanceSummaryLabel(advances: AdvanceEntry[]): string {
  const valid = advances.filter((a) => a.amount > 0);
  if (valid.length === 0) return '';
  if (valid.length === 1) {
    return formatAdvanceEntryLabel(valid[0]);
  }
  const parts = valid.map((a) => {
    const meta = [a.paymentMode, a.date].filter(Boolean).join(' ');
    return meta ? `${formatShortK(a.amount)} ${meta}` : formatShortK(a.amount);
  });
  const sum = valid.reduce((acc, a) => acc + a.amount, 0);
  return `advance ${parts.join(' + ')} = ${formatShortK(sum)}`;
}

function formatShortK(num: number): string {
  if (num >= 1000 && num % 1000 === 0) {
    return `${num / 1000}k`;
  }
  return String(num);
}

export function computeBillSummary(doc: BillDocument): BillSummary {
  const computedRows = doc.rows.map((r) => computeRow(r, doc.unit, doc.formula, doc.rounding));

  let totalSqft = 0;
  let subtotal = 0;
  let measuredCount = 0;
  let lumpsumCount = 0;

  for (const cr of computedRows) {
    if (cr.row.isLumpsum) {
      if (cr.amount > 0 || cr.row.particulars.trim() !== '') {
        lumpsumCount++;
      }
    } else if (cr.sqftRaw > 0) {
      measuredCount++;
      const qty = parseFloat(cr.row.quantity || '1') || 1;
      totalSqft += cr.sqftRaw * qty;
    }
    subtotal += cr.amount;
  }

  const gstAmount =
    doc.gstPercent > 0 ? applyRounding((subtotal * doc.gstPercent) / 100, doc.rounding) : 0;
  const grandTotal = subtotal + gstAmount;
  const totalAdvance = doc.advances.reduce((sum, a) => sum + (Number.isFinite(a.amount) ? a.amount : 0), 0);
  const balanceDue = grandTotal - totalAdvance;
  const advanceLabel = buildAdvanceSummaryLabel(doc.advances);

  return {
    computedRows,
    totalSqft: Math.round(totalSqft * 100) / 100,
    subtotal,
    gstAmount,
    grandTotal,
    totalAdvance,
    advanceLabel,
    balanceDue,
    measuredCount,
    lumpsumCount,
  };
}

/**
 * Deterministic bulk measurement parser.
 * Supports formats like:
 * - "kbr wr study table 715 x 900 rate 90"
 * - "kbr wr 2013*2060 90"
 * - "900 x 750 @ 90"
 * - "tv pnalling | 945 | 1850 | 60"
 * - "bed 2500"
 * - "cleaning - 2000"
 */
export function parseBulkMeasurements(input: string, defaultRate = '90'): BillRow[] {
  const lines = input
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const parsed: BillRow[] = [];

  for (const rawLine of lines) {
    // Normalize separators if pipe-delimited
    const line = rawLine.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();

    // Check for dimension pattern: e.g. 715x900, 715 x 900, 715 * 900, 1850.00 x 480.00
    const dimRegex = /(\d+(?:\.\d+)?)\s*[xX×*]\s*(\d+(?:\.\d+)?)/;
    const dimMatch = line.match(dimRegex);

    if (dimMatch && dimMatch.index !== undefined) {
      const width = dimMatch[1];
      const height = dimMatch[2];
      const beforeDim = line.slice(0, dimMatch.index).trim();
      const afterDim = line.slice(dimMatch.index + dimMatch[0].length).trim();

      let quantity = '1';
      let rate = defaultRate;

      // Extract qty if "qty 2" or "q2" or "2 nos"
      const qtyMatch = afterDim.match(/(?:qty|q|nos|pcs)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
      if (qtyMatch) {
        quantity = qtyMatch[1];
      }

      // Extract rate if "rate 60" or "@60" or trailing number
      const rateExplicitMatch = afterDim.match(/(?:rate|@|r)\s*[:=]?\s*(\d+(?:\.\d+)?)/i);
      if (rateExplicitMatch) {
        rate = rateExplicitMatch[1];
      } else {
        const cleanedAfter = afterDim.replace(/(?:qty|q|nos|pcs)\s*[:=]?\s*\d+(?:\.\d+)?/gi, '').trim();
        const trailingNums = cleanedAfter.match(/\d+(?:\.\d+)?/g);
        if (trailingNums && trailingNums.length === 1) {
          rate = trailingNums[0];
        } else if (trailingNums && trailingNums.length >= 2) {
          quantity = trailingNums[0];
          rate = trailingNums[trailingNums.length - 1];
        }
      }

      const particulars = beforeDim.replace(/[-:]+$/, '').trim();
      parsed.push({
        id: createRowId(),
        particulars,
        width,
        height,
        quantity,
        rate,
        isLumpsum: false,
        lumpsumAmount: '',
      });
      continue;
    }

    // Try space-separated numeric columns at the end: e.g. "kbr wr 2013 2060 90" or "kbr wr 2013 2060 1 90"
    const multiNumMatch = line.match(/^(.*?)(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)(?:\s+(\d+(?:\.\d+)?))?(?:\s+(\d+(?:\.\d+)?))?$/);
    if (multiNumMatch && multiNumMatch[2] && multiNumMatch[3]) {
      const particulars = multiNumMatch[1].replace(/[-:]+$/, '').trim();
      const n1 = multiNumMatch[2];
      const n2 = multiNumMatch[3];
      const n3 = multiNumMatch[4];
      const n4 = multiNumMatch[5];

      let quantity = '1';
      let rate = defaultRate;
      if (n3 && n4) {
        quantity = n3;
        rate = n4;
      } else if (n3) {
        rate = n3;
      }

      parsed.push({
        id: createRowId(),
        particulars,
        width: n1,
        height: n2,
        quantity,
        rate,
        isLumpsum: false,
        lumpsumAmount: '',
      });
      continue;
    }

    // Try lumpsum item: e.g. "bed 2500" or "cleaning - 2000"
    const lumpsumMatch = line.match(/^(.*?)\s*[-:=@]?\s*(\d+(?:\.\d+)?)$/);
    if (lumpsumMatch) {
      parsed.push({
        id: createRowId(),
        particulars: lumpsumMatch[1].trim(),
        width: '',
        height: '',
        quantity: '',
        rate: '',
        isLumpsum: true,
        lumpsumAmount: lumpsumMatch[2],
      });
      continue;
    }

    // Fallback: text-only row
    parsed.push({
      id: createRowId(),
      particulars: line,
      width: '',
      height: '',
      quantity: '1',
      rate: defaultRate,
      isLumpsum: false,
      lumpsumAmount: '',
    });
  }

  return parsed;
}

export function exportBillToCsv(doc: BillDocument, summary: BillSummary): void {
  const headers = ['SL', 'PARTICULARS', 'WIDTH', 'HEIGHT', 'SQFT', doc.metadata.qtyColumnLabel || 'quality', 'RATE', 'AMOUNT'];
  const csvRows: string[] = [headers.join(',')];

  summary.computedRows.forEach((cr, idx) => {
    const sl = doc.metadata.showSerialNumbers ? String(idx + 1) : (cr.row.sl || '');
    const rowValues = [
      sl,
      escapeCsv(cr.row.particulars),
      cr.row.width,
      cr.row.height,
      cr.sqftDisplay,
      cr.row.quantity,
      cr.row.rate,
      cr.amountDisplay,
    ];
    csvRows.push(rowValues.join(','));
  });

  csvRows.push(['', 'TOTAL', '', '', '', '', '', formatNumber(summary.subtotal, doc.rounding)].join(','));
  if (doc.gstPercent > 0) {
    csvRows.push(['', `GST (${doc.gstPercent}%)`, '', '', '', '', '', formatNumber(summary.gstAmount, doc.rounding)].join(','));
    csvRows.push(['', 'GRAND TOTAL', '', '', '', '', '', formatNumber(summary.grandTotal, doc.rounding)].join(','));
  }
  const validAdvances = doc.advances.filter((a) => Number.isFinite(a.amount) && a.amount > 0);
  if (validAdvances.length > 0) {
    for (const adv of validAdvances) {
      csvRows.push(['', escapeCsv(formatAdvanceEntryLabel(adv)), '', '', '', '', '', `-${formatNumber(adv.amount, doc.rounding)}`].join(','));
    }
    csvRows.push(['', 'BALANCE DUE', '', '', '', '', '', formatNumber(summary.balanceDue, doc.rounding)].join(','));
  }

  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = (doc.metadata.title || doc.metadata.clientName || 'carpentry-bill')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.download = `${safeName}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsv(val: string): string {
  if (!val) return '';
  if (val.includes(',') || val.includes('"') || val.includes('\n')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

/**
 * Renders the formatted bill sheet onto a crisp 2x HTML5 Canvas and downloads as PNG.
 * Ensures the contractor gets an instant WhatsApp-ready image matching the spreadsheet design.
 */
export function getBillSafeFilename(doc: BillDocument): string {
  return (doc.metadata.title || doc.metadata.clientName || 'carpentry-bill')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
}

export function renderBillCanvas(doc: BillDocument, summary: BillSummary): HTMLCanvasElement | null {
  const scale = 2;
  const pageWidth = 860;
  const padding = 28;
  const rowHeight = 28;
  const hasHeaderInfo = Boolean(
    (doc.metadata.siteManagerName || '').trim() ||
      (doc.metadata.siteManagerPhone || '').trim() ||
      (doc.metadata.siteCarpenterName || '').trim() ||
      doc.metadata.clientName.trim() ||
      doc.metadata.siteAddress.trim()
  );
  const showHeader =
    doc.sheetStyle === 'studio' || doc.metadata.showHeaderBlock || hasHeaderInfo;
  const subtitle = doc.metadata.contractorName || doc.metadata.title;
  const managerLine = [
    doc.metadata.siteManagerName ? `Site Manager: ${doc.metadata.siteManagerName}` : '',
    doc.metadata.siteManagerPhone ? `Mob: ${doc.metadata.siteManagerPhone}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  let headerBlockHeight = 0;
  if (showHeader) {
    const bannerH = doc.metadata.clientName ? 48 : 0;
    const leftLines =
      (subtitle ? 1 : 0) +
      (managerLine ? 1 : 0) +
      (doc.metadata.siteCarpenterName ? 1 : 0) +
      (doc.metadata.siteAddress ? 1 : 0);
    const rightLines =
      (doc.metadata.billNumber ? 1 : 0) +
      (doc.metadata.date ? 1 : 0) +
      (doc.metadata.contractorPhone ? 1 : 0);
    const detailsRows = Math.max(1, leftLines, rightLines);
    headerBlockHeight = bannerH + detailsRows * 19 + 14;
  }

  const validAdvances = doc.advances.filter((a) => Number.isFinite(a.amount) && a.amount > 0);
  const paddedItemRowsCount = Math.max(0, 5 - summary.computedRows.length);
  const extraFooterRows =
    1 + // Total row
    (doc.gstPercent > 0 ? 2 : 0) +
    (validAdvances.length > 0 ? validAdvances.length + 1 : 0) +
    2; // Bottom empty ledger rows for classic look

  const tableRowsCount = 1 + summary.computedRows.length + paddedItemRowsCount + extraFooterRows;
  const canvasHeight = padding * 2 + headerBlockHeight + tableRowsCount * rowHeight + 16;

  const canvas = document.createElement('canvas');
  canvas.width = pageWidth * scale;
  canvas.height = canvasHeight * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(scale, scale);

  // White background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, pageWidth, canvasHeight);

  let y = padding;

  // Optional header block
  if (showHeader) {
    let detailsTopY = y + 18;

    if (doc.metadata.clientName) {
      ctx.fillStyle = '#64748b';
      ctx.font = '500 10px "Public Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CUSTOMER NAME', pageWidth / 2, y + 10);

      ctx.fillStyle = '#0f172a';
      ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(doc.metadata.clientName.toUpperCase(), pageWidth / 2, y + 36, pageWidth - padding * 2);

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padding, y + 45);
      ctx.lineTo(pageWidth - padding, y + 45);
      ctx.stroke();

      detailsTopY = y + 64;
    }

    ctx.textAlign = 'left';
    let lineY = detailsTopY;

    if (subtitle) {
      ctx.fillStyle = '#1e293b';
      ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(subtitle, padding, lineY);
      lineY += 18;
    }

    ctx.fillStyle = '#0f172a';
    ctx.font = '500 12px "Public Sans", sans-serif';
    if (managerLine) {
      ctx.fillText(managerLine, padding, lineY);
      lineY += 18;
    }

    if (doc.metadata.siteCarpenterName) {
      ctx.fillText(`Site Carpenter: ${doc.metadata.siteCarpenterName}`, padding, lineY);
      lineY += 18;
    }

    ctx.fillStyle = '#475569';
    ctx.font = '400 12px "Public Sans", sans-serif';
    if (doc.metadata.siteAddress) {
      ctx.fillText(`Site Area: ${doc.metadata.siteAddress}`, padding, lineY);
    }

    ctx.textAlign = 'right';
    let rightY = detailsTopY;
    ctx.fillStyle = '#0f172a';
    ctx.font = '600 12px "IBM Plex Mono", monospace';
    if (doc.metadata.billNumber) {
      ctx.fillText(`BILL NO: ${doc.metadata.billNumber}`, pageWidth - padding, rightY);
      rightY += 18;
    }
    ctx.fillStyle = '#475569';
    if (doc.metadata.date) {
      ctx.fillText(`DATE: ${doc.metadata.date}`, pageWidth - padding, rightY);
      rightY += 18;
    }
    if (doc.metadata.contractorPhone) {
      ctx.fillText(`Ph: ${doc.metadata.contractorPhone}`, pageWidth - padding, rightY);
    }

    y += headerBlockHeight;
  }

  // Table columns matching reference sheet
  const tableWidth = pageWidth - padding * 2;
  const colWidths = [46, 260, 74, 86, 62, 68, 72, 136]; // Sums to 804 = 860 - 56
  const colStarts: number[] = [];
  let accX = padding;
  for (const w of colWidths) {
    colStarts.push(accX);
    accX += w;
  }

  const headers = [
    'SL',
    'PARTICULARS',
    'WIDTH',
    'HEIGHT',
    'SQFT',
    doc.metadata.qtyColumnLabel || 'quality',
    'RATE',
    'AMOUNT',
  ];

  // Helper to draw a table row
  const drawRow = (
    cells: string[],
    rowY: number,
    options?: { isHeader?: boolean; isBoldTotal?: boolean; bg?: string }
  ) => {
    if (options?.bg) {
      ctx.fillStyle = options.bg;
      ctx.fillRect(padding, rowY, tableWidth, rowHeight);
    }

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(padding, rowY, tableWidth, rowHeight);

    for (let i = 1; i < colStarts.length; i++) {
      ctx.beginPath();
      ctx.moveTo(colStarts[i], rowY);
      ctx.lineTo(colStarts[i], rowY + rowHeight);
      ctx.stroke();
    }

    ctx.fillStyle = '#000000';
    for (let i = 0; i < cells.length; i++) {
      const text = cells[i] || '';
      if (!text) continue;
      const cellX = colStarts[i];
      const cellW = colWidths[i];

      if (options?.isHeader) {
        ctx.font = '600 13px "Public Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(text, cellX + cellW / 2, rowY + 19, cellW - 8);
      } else if (options?.isBoldTotal && i === 7) {
        ctx.font = '700 15px "IBM Plex Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(text, cellX + cellW - 8, rowY + 19, cellW - 12);
      } else if (i === 1) {
        ctx.font = options?.isBoldTotal ? '600 13px "Public Sans", sans-serif' : '400 13px "Public Sans", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(text, cellX + 8, rowY + 19, cellW - 14);
      } else if (i === 0) {
        ctx.font = '400 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(text, cellX + cellW / 2, rowY + 19, cellW - 6);
      } else {
        ctx.font = '400 13px "IBM Plex Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(text, cellX + cellW - 8, rowY + 19, cellW - 12);
      }
    }
  };

  drawRow(headers, y, { isHeader: true, bg: doc.sheetStyle === 'studio' ? '#f1f5f9' : '#ffffff' });
  y += rowHeight;

  summary.computedRows.forEach((cr, idx) => {
    const sl = doc.metadata.showSerialNumbers ? String(idx + 1) : (cr.row.sl || '');
    drawRow(
      [
        sl,
        cr.row.particulars,
        cr.row.width,
        cr.row.height,
        cr.sqftDisplay,
        cr.row.quantity,
        cr.row.rate,
        cr.amountDisplay,
      ],
      y
    );
    y += rowHeight;
  });

  for (let p = 0; p < paddedItemRowsCount; p++) {
    const sl = doc.metadata.showSerialNumbers
      ? String(summary.computedRows.length + p + 1)
      : '';
    drawRow([sl, '', '', '', '', '', '', ''], y);
    y += rowHeight;
  }

  // Subtotal / Total row
  drawRow(
    [
      '',
      doc.gstPercent > 0 ? 'SUBTOTAL' : '',
      '',
      '',
      '',
      '',
      '',
      formatNumber(summary.subtotal, doc.rounding),
    ],
    y,
    { isBoldTotal: true }
  );
  y += rowHeight;

  if (doc.gstPercent > 0) {
    drawRow(
      ['', `GST (${doc.gstPercent}%)`, '', '', '', '', '', formatNumber(summary.gstAmount, doc.rounding)],
      y
    );
    y += rowHeight;
    drawRow(
      ['', 'GRAND TOTAL', '', '', '', '', '', formatNumber(summary.grandTotal, doc.rounding)],
      y,
      { isBoldTotal: true }
    );
    y += rowHeight;
  }

  if (validAdvances.length > 0) {
    for (const adv of validAdvances) {
      drawRow(
        ['', formatAdvanceEntryLabel(adv), '', '', '', '', '', `-${formatNumber(adv.amount, doc.rounding)}`],
        y,
        { isBoldTotal: true }
      );
      y += rowHeight;
    }
    drawRow(
      ['', doc.sheetStyle === 'studio' ? 'BALANCE DUE' : '', '', '', '', '', '', formatNumber(summary.balanceDue, doc.rounding)],
      y,
      { isBoldTotal: true }
    );
    y += rowHeight;
  }

  // Two clean blank ledger lines at bottom matching classic sheet
  drawRow(['', '', '', '', '', '', '', ''], y);
  y += rowHeight;
  drawRow(['', '', '', '', '', '', '', ''], y);

  return canvas;
}

export function exportBillToPng(doc: BillDocument, summary: BillSummary): void {
  const canvas = renderBillCanvas(doc, summary);
  if (!canvas) return;
  const link = document.createElement('a');
  link.download = `${getBillSafeFilename(doc)}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export async function renderBillPngFile(
  doc: BillDocument,
  summary: BillSummary
): Promise<File | null> {
  const canvas = renderBillCanvas(doc, summary);
  if (!canvas) return null;
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!blob) return null;
  return new File([blob], `${getBillSafeFilename(doc)}.png`, { type: 'image/png' });
}

export function formatBillShareText(doc: BillDocument, summary: BillSummary): string {
  const cur = doc.metadata.currencySymbol || '₹';
  const lines: string[] = [];
  if (doc.metadata.clientName) lines.push(`*Customer Name: ${doc.metadata.clientName}*`);
  if (doc.metadata.title) lines.push(doc.metadata.title);
  if (doc.metadata.siteManagerName || doc.metadata.siteManagerPhone) {
    lines.push(
      [
        doc.metadata.siteManagerName ? `Site Manager: ${doc.metadata.siteManagerName}` : '',
        doc.metadata.siteManagerPhone ? `Mob: ${doc.metadata.siteManagerPhone}` : '',
      ]
        .filter(Boolean)
        .join(' · ')
    );
  }
  if (doc.metadata.siteCarpenterName) lines.push(`Site Carpenter: ${doc.metadata.siteCarpenterName}`);
  if (doc.metadata.siteAddress) lines.push(`Site Area: ${doc.metadata.siteAddress}`);
  if (doc.metadata.billNumber || doc.metadata.date) {
    lines.push([doc.metadata.billNumber, doc.metadata.date].filter(Boolean).join(' · '));
  }
  lines.push('');

  summary.computedRows.forEach((cr, idx) => {
    const label = cr.row.particulars || `Item ${idx + 1}`;
    if (cr.row.isLumpsum) {
      if (cr.amount > 0) {
        lines.push(`${idx + 1}. ${label} — ${formatCurrency(cr.amount, cur, doc.rounding)}`);
      }
    } else if (cr.amount > 0) {
      lines.push(
        `${idx + 1}. ${label} (${cr.row.width}×${cr.row.height}, ${cr.sqftDisplay} sqft @ ${cr.row.rate}) — ${formatCurrency(cr.amount, cur, doc.rounding)}`
      );
    }
  });

  lines.push('');
  lines.push(`Total Area: ${summary.totalSqft.toFixed(1)} sq.ft`);
  lines.push(`Bill Total: ${formatCurrency(summary.grandTotal, cur, doc.rounding)}`);
  const validAdvances = doc.advances.filter((a) => Number.isFinite(a.amount) && a.amount > 0);
  if (validAdvances.length > 0) {
    for (const adv of validAdvances) {
      lines.push(`${formatAdvanceEntryLabel(adv)}: -${formatCurrency(adv.amount, cur, doc.rounding)}`);
    }
    lines.push(`*Balance Due: ${formatCurrency(summary.balanceDue, cur, doc.rounding)}*`);
  }

  return lines.join('\n');
}

export function encodeBillShareUrl(doc: BillDocument): string {
  const json = JSON.stringify(doc);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const encoded = btoa(binary);
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  return `${baseUrl}#bill=${encoded}`;
}

export function decodeBillFromUrlHash(): BillDocument | null {
  try {
    const hash = window.location.hash;
    if (!hash || !hash.startsWith('#bill=')) return null;
    const encoded = hash.slice('#bill='.length);
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as BillDocument;
    if (!parsed || !Array.isArray(parsed.rows) || !parsed.metadata) return null;
    return parsed;
  } catch {
    return null;
  }
}
