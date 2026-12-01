import type ExcelJS from "exceljs";

import { getLocalTodayIso } from "@/lib/date";
import type { DemoTransaction, TransactionType } from "@/lib/finance-demo";

export interface ExportTransactionsOptions {
  filterSummary?: string;
  fileName?: string;
  exportedAt?: Date;
}

const TYPE_LABELS: Record<TransactionType, string> = {
  income: "Pemasukan",
  expense: "Pengeluaran",
  transfer: "Transfer",
};

const IDR_CURRENCY_FORMAT = '"Rp "#,##0;-"Rp "#,##0;"Rp 0"';
const DATE_CELL_FORMAT = "dd mmm yyyy";

const BORDER_THIN: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFE4E4E7" } },
  bottom: { style: "thin", color: { argb: "FFE4E4E7" } },
  left: { style: "thin", color: { argb: "FFE4E4E7" } },
  right: { style: "thin", color: { argb: "FFE4E4E7" } },
};

const BORDER_HEADER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FF18181B" } },
  bottom: { style: "medium", color: { argb: "FF18181B" } },
  left: { style: "thin", color: { argb: "FF27272A" } },
  right: { style: "thin", color: { argb: "FF27272A" } },
};

function parseIsoDateToUtcDate(value: string): Date | string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) {
    return value;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return value;
  }
  return new Date(Date.UTC(year, month - 1, day));
}

function formatReadableDate(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function getAmountColorArgb(type: TransactionType): string {
  if (type === "income") return "FF15803D";
  if (type === "expense") return "FFB91C1C";
  return "FF3F3F46";
}

function estimateRowHeight(text: string, colWidth: number, baseHeight = 21): number {
  const lines = text.split(/\r?\n/).reduce((total, line) => {
    const wrapped = Math.max(1, Math.ceil(line.length / Math.max(10, colWidth - 3)));
    return total + wrapped;
  }, 0);
  return Math.max(baseHeight, lines * 15 + 6);
}

export async function buildTransactionsWorkbook(
  transactions: DemoTransaction[],
  options: ExportTransactionsOptions = {},
): Promise<ExcelJS.Workbook> {
  const ExcelJSModule = await import("exceljs");
  const WorkbookCtor = ExcelJSModule.Workbook ?? ExcelJSModule.default?.Workbook;
  const workbook = new WorkbookCtor();

  const exportedAt = options.exportedAt ?? new Date();
  workbook.creator = "Patapari Finance";
  workbook.created = exportedAt;
  workbook.modified = exportedAt;

  const sheet = workbook.addWorksheet("Laporan Transaksi", {
    views: [{ state: "frozen", ySplit: 8 }],
    pageSetup: {
      orientation: "landscape",
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  sheet.columns = [
    { key: "no", width: 6 },
    { key: "date", width: 15 },
    { key: "type", width: 14 },
    { key: "note", width: 40 },
    { key: "category", width: 24 },
    { key: "account", width: 20 },
    { key: "destination", width: 20 },
    { key: "receipt", width: 20 },
    { key: "amount", width: 20 },
  ];

  // Title banner
  sheet.mergeCells("A1:I1");
  const titleCell = sheet.getCell("A1");
  titleCell.value = "LAPORAN TRANSAKSI KEUANGAN";
  titleCell.font = { name: "Calibri", size: 14, bold: true, color: { argb: "FFFFFFFF" } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF18181B" } };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  sheet.getRow(1).height = 28;

  sheet.mergeCells("A2:I2");
  const subtitleCell = sheet.getCell("A2");
  subtitleCell.value = "Alumni PATAPARI 2019 · Rekap Mutasi Kas";
  subtitleCell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF3F3F46" } };
  subtitleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF4F4F5" } };
  subtitleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  sheet.getRow(2).height = 20;

  sheet.mergeCells("A3:I3");
  const metaCell = sheet.getCell("A3");
  const filterText = options.filterSummary?.trim() || "Semua transaksi";
  metaCell.value = `Tanggal Unduh: ${formatReadableDate(exportedAt)}  |  Filter: ${filterText}  |  Jumlah Data: ${transactions.length} transaksi`;
  metaCell.font = { name: "Calibri", size: 9, color: { argb: "FF52525B" } };
  metaCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFAFAFA" } };
  metaCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  sheet.getRow(3).height = 18;
  sheet.getRow(4).height = 8;

  // Compute totals for summary bar
  let totalIncome = 0;
  let totalExpense = 0;
  let totalTransfer = 0;
  for (const item of transactions) {
    if (item.type === "income") totalIncome += item.amount;
    else if (item.type === "expense") totalExpense += item.amount;
    else totalTransfer += item.amount;
  }
  const netCashflow = totalIncome - totalExpense;

  const summaryBlocks: {
    labelMerge?: string;
    valueMerge?: string;
    labelCell: string;
    valueCell: string;
    label: string;
    value: number;
    numFmt: string;
    bgArgb: string;
    valueColorArgb: string;
  }[] = [
    {
      labelMerge: "A5:B5",
      valueMerge: "A6:B6",
      labelCell: "A5",
      valueCell: "A6",
      label: "Total Pemasukan",
      value: totalIncome,
      numFmt: IDR_CURRENCY_FORMAT,
      bgArgb: "FFF0FDF4",
      valueColorArgb: "FF15803D",
    },
    {
      labelMerge: "C5:D5",
      valueMerge: "C6:D6",
      labelCell: "C5",
      valueCell: "C6",
      label: "Total Pengeluaran",
      value: totalExpense,
      numFmt: IDR_CURRENCY_FORMAT,
      bgArgb: "FFFEF2F2",
      valueColorArgb: "FFB91C1C",
    },
    {
      labelMerge: "E5:F5",
      valueMerge: "E6:F6",
      labelCell: "E5",
      valueCell: "E6",
      label: "Total Transfer",
      value: totalTransfer,
      numFmt: IDR_CURRENCY_FORMAT,
      bgArgb: "FFF4F4F5",
      valueColorArgb: "FF3F3F46",
    },
    {
      labelMerge: "G5:H5",
      valueMerge: "G6:H6",
      labelCell: "G5",
      valueCell: "G6",
      label: "Arus Kas Bersih (Masuk - Keluar)",
      value: netCashflow,
      numFmt: IDR_CURRENCY_FORMAT,
      bgArgb: "FFF8FAFC",
      valueColorArgb: netCashflow >= 0 ? "FF15803D" : "FFB91C1C",
    },
    {
      labelCell: "I5",
      valueCell: "I6",
      label: "Jumlah Transaksi",
      value: transactions.length,
      numFmt: "#,##0",
      bgArgb: "FFFAFAFA",
      valueColorArgb: "FF18181B",
    },
  ];

  sheet.getRow(5).height = 18;
  sheet.getRow(6).height = 24;
  for (const block of summaryBlocks) {
    if (block.labelMerge && block.valueMerge) {
      sheet.mergeCells(block.labelMerge);
      sheet.mergeCells(block.valueMerge);
    }
    const lblCell = sheet.getCell(block.labelCell);
    lblCell.value = block.label;
    lblCell.font = { name: "Calibri", size: 9, bold: true, color: { argb: "FF52525B" } };
    lblCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: block.bgArgb } };
    lblCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

    const valCell = sheet.getCell(block.valueCell);
    valCell.value = block.value;
    valCell.numFmt = block.numFmt;
    valCell.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: block.valueColorArgb },
    };
    valCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: block.bgArgb } };
    valCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  }

  for (let col = 1; col <= 9; col += 1) {
    sheet.getRow(5).getCell(col).border = {
      top: { style: "thin", color: { argb: "FFD4D4D8" } },
      left: { style: "thin", color: { argb: "FFD4D4D8" } },
      right: { style: "thin", color: { argb: "FFD4D4D8" } },
    };
    sheet.getRow(6).getCell(col).border = {
      bottom: { style: "thin", color: { argb: "FFD4D4D8" } },
      left: { style: "thin", color: { argb: "FFD4D4D8" } },
      right: { style: "thin", color: { argb: "FFD4D4D8" } },
    };
  }

  sheet.getRow(7).height = 10;

  // Table header row (row 8)
  const headerRowIndex = 8;
  const headers = [
    "No",
    "Tanggal",
    "Tipe",
    "Catatan / Keterangan",
    "Kategori",
    "Akun Sumber",
    "Akun Tujuan",
    "Lampiran",
    "Nominal",
  ];
  const headerRow = sheet.getRow(headerRowIndex);
  headerRow.height = 24;
  headers.forEach((heading, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = heading;
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF18181B" } };
    cell.border = BORDER_HEADER;
    cell.alignment = {
      vertical: "middle",
      horizontal: idx === 0 || idx === 1 || idx === 2 ? "center" : idx === 8 ? "right" : "left",
    };
  });

  // Data rows
  const firstDataRow = headerRowIndex + 1;
  transactions.forEach((item, idx) => {
    const rowIndex = firstDataRow + idx;
    const row = sheet.getRow(rowIndex);
    const isAlt = idx % 2 === 1;
    const rowBg = isAlt ? "FFFAFAFA" : "FFFFFFFF";
    const parsedDate = parseIsoDateToUtcDate(item.date);

    row.values = [
      idx + 1,
      parsedDate,
      TYPE_LABELS[item.type],
      item.note,
      item.category,
      item.account,
      item.destination || "-",
      item.receiptName || "-",
      item.amount,
    ];

    row.height = estimateRowHeight(item.note, 40);

    for (let col = 1; col <= 9; col += 1) {
      const cell = row.getCell(col);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowBg } };
      cell.border = BORDER_THIN;
      cell.font = { name: "Calibri", size: 10, color: { argb: "FF18181B" } };
      cell.alignment = { vertical: "middle", horizontal: "left", wrapText: col === 4 || col === 5 };
    }

    row.getCell(1).alignment = { vertical: "middle", horizontal: "center" };
    row.getCell(2).alignment = { vertical: "middle", horizontal: "center" };
    if (parsedDate instanceof Date) {
      row.getCell(2).numFmt = DATE_CELL_FORMAT;
    }

    const typeColor = getAmountColorArgb(item.type);
    row.getCell(3).alignment = { vertical: "middle", horizontal: "center" };
    row.getCell(3).font = { name: "Calibri", size: 10, bold: true, color: { argb: typeColor } };

    row.getCell(9).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(9).numFmt = IDR_CURRENCY_FORMAT;
    row.getCell(9).font = { name: "Calibri", size: 10, bold: true, color: { argb: typeColor } };
  });

  const lastDataRow = Math.max(firstDataRow, firstDataRow + transactions.length - 1);
  sheet.autoFilter = {
    from: { row: headerRowIndex, column: 1 },
    to: { row: lastDataRow, column: 9 },
  };

  // Summary footer rows inside the table
  if (transactions.length > 0) {
    const summaryRows: {
      label: string;
      formula: string;
      result: number;
      colorArgb: string;
      bgArgb: string;
    }[] = [
      {
        label: "TOTAL PEMASUKAN",
        formula: `SUMIF(C${firstDataRow}:C${lastDataRow},"Pemasukan",I${firstDataRow}:I${lastDataRow})`,
        result: totalIncome,
        colorArgb: "FF15803D",
        bgArgb: "FFF0FDF4",
      },
      {
        label: "TOTAL PENGELUARAN",
        formula: `SUMIF(C${firstDataRow}:C${lastDataRow},"Pengeluaran",I${firstDataRow}:I${lastDataRow})`,
        result: totalExpense,
        colorArgb: "FFB91C1C",
        bgArgb: "FFFEF2F2",
      },
      {
        label: "SELISIH BERSIH (PEMASUKAN - PENGELUARAN)",
        formula: `I${lastDataRow + 1}-I${lastDataRow + 2}`,
        result: netCashflow,
        colorArgb: netCashflow >= 0 ? "FF15803D" : "FFB91C1C",
        bgArgb: "FFF4F4F5",
      },
    ];

    summaryRows.forEach((summary, offset) => {
      const rowIndex = lastDataRow + 1 + offset;
      sheet.mergeCells(`A${rowIndex}:H${rowIndex}`);
      const row = sheet.getRow(rowIndex);
      row.height = 22;

      const labelCell = row.getCell(1);
      labelCell.value = summary.label;
      labelCell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF18181B" } };
      labelCell.alignment = { vertical: "middle", horizontal: "right" };
      labelCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: summary.bgArgb } };

      const valueCell = row.getCell(9);
      valueCell.value = { formula: summary.formula, result: summary.result };
      valueCell.numFmt = IDR_CURRENCY_FORMAT;
      valueCell.font = {
        name: "Calibri",
        size: 10,
        bold: true,
        color: { argb: summary.colorArgb },
      };
      valueCell.alignment = { vertical: "middle", horizontal: "right" };
      valueCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: summary.bgArgb } };

      for (let col = 1; col <= 9; col += 1) {
        row.getCell(col).border = {
          top: { style: offset === 0 ? "medium" : "thin", color: { argb: "FFD4D4D8" } },
          bottom: {
            style: offset === summaryRows.length - 1 ? "medium" : "thin",
            color: { argb: "FFD4D4D8" },
          },
          left: { style: "thin", color: { argb: "FFE4E4E7" } },
          right: { style: "thin", color: { argb: "FFE4E4E7" } },
        };
      }
    });
  }

  // Second sheet: Ringkasan Kategori
  const categorySheet = workbook.addWorksheet("Ringkasan Kategori", {
    views: [{ state: "frozen", ySplit: 4 }],
  });
  categorySheet.columns = [
    { key: "no", width: 6 },
    { key: "type", width: 16 },
    { key: "category", width: 32 },
    { key: "count", width: 18 },
    { key: "total", width: 22 },
  ];

  categorySheet.mergeCells("A1:E1");
  const catTitle = categorySheet.getCell("A1");
  catTitle.value = "RINGKASAN TRANSAKSI PER KATEGORI";
  catTitle.font = { name: "Calibri", size: 13, bold: true, color: { argb: "FFFFFFFF" } };
  catTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF18181B" } };
  catTitle.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  categorySheet.getRow(1).height = 26;

  categorySheet.mergeCells("A2:E2");
  const catSub = categorySheet.getCell("A2");
  catSub.value = `Alumni PATAPARI 2019 · Filter: ${filterText}`;
  catSub.font = { name: "Calibri", size: 9, color: { argb: "FF52525B" } };
  catSub.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF4F4F5" } };
  catSub.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  categorySheet.getRow(2).height = 18;
  categorySheet.getRow(3).height = 8;

  const catHeaders = ["No", "Tipe", "Kategori", "Jumlah Transaksi", "Total Nominal"];
  const catHeaderRow = categorySheet.getRow(4);
  catHeaderRow.height = 22;
  catHeaders.forEach((heading, idx) => {
    const cell = catHeaderRow.getCell(idx + 1);
    cell.value = heading;
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF18181B" } };
    cell.border = BORDER_HEADER;
    cell.alignment = {
      vertical: "middle",
      horizontal: idx === 0 || idx === 1 ? "center" : idx >= 3 ? "right" : "left",
    };
  });

  const grouped = new Map<
    string,
    { type: TransactionType; category: string; count: number; total: number }
  >();
  for (const item of transactions) {
    const key = `${item.type}::${item.category}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.count += 1;
      existing.total += item.amount;
    } else {
      grouped.set(key, {
        type: item.type,
        category: item.category,
        count: 1,
        total: item.amount,
      });
    }
  }

  const sortedCategories = [...grouped.values()].sort((a, b) => b.total - a.total);
  sortedCategories.forEach((entry, idx) => {
    const row = categorySheet.getRow(5 + idx);
    row.height = 21;
    const rowBg = idx % 2 === 1 ? "FFFAFAFA" : "FFFFFFFF";
    row.values = [idx + 1, TYPE_LABELS[entry.type], entry.category, entry.count, entry.total];

    for (let col = 1; col <= 5; col += 1) {
      const cell = row.getCell(col);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowBg } };
      cell.border = BORDER_THIN;
      cell.font = { name: "Calibri", size: 10, color: { argb: "FF18181B" } };
      cell.alignment = { vertical: "middle", horizontal: "left" };
    }

    const typeColor = getAmountColorArgb(entry.type);
    row.getCell(1).alignment = { vertical: "middle", horizontal: "center" };
    row.getCell(2).alignment = { vertical: "middle", horizontal: "center" };
    row.getCell(2).font = { name: "Calibri", size: 10, bold: true, color: { argb: typeColor } };
    row.getCell(4).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(4).numFmt = "#,##0";
    row.getCell(5).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(5).numFmt = IDR_CURRENCY_FORMAT;
    row.getCell(5).font = { name: "Calibri", size: 10, bold: true, color: { argb: typeColor } };
  });

  return workbook;
}

export async function exportTransactionsToExcel(
  transactions: DemoTransaction[],
  options: ExportTransactionsOptions = {},
): Promise<string> {
  const workbook = await buildTransactionsWorkbook(transactions, options);
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const fileName =
    options.fileName ?? `laporan-transaksi-patapari-${getLocalTodayIso(options.exportedAt)}.xlsx`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return fileName;
}
