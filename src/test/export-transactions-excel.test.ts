import { describe, expect, it } from "vitest";

import { buildTransactionsWorkbook } from "@/lib/export-transactions-excel";
import type { DemoTransaction } from "@/lib/finance-demo";

const SAMPLE_TRANSACTIONS: DemoTransaction[] = [
  {
    id: "tx-1",
    type: "income",
    accountId: 1,
    account: "Kas Bendahara",
    category: "Iuran Anggota",
    amount: 1000000,
    note: "Iuran kas bulan November",
    date: "2026-11-10",
  },
  {
    id: "tx-2",
    type: "expense",
    accountId: 1,
    account: "Kas Bendahara",
    category: "Perlengkapan & Jersey",
    amount: 450000,
    note: "Beli bola dan rompi latihan",
    date: "2026-11-15",
    receiptName: "nota-bola.jpg",
  },
  {
    id: "tx-3",
    type: "transfer",
    accountId: 1,
    account: "Kas Bendahara",
    destinationAccountId: 2,
    destination: "Rekening Bank",
    category: "Transfer Antar Akun",
    amount: 200000,
    note: "Setor tunai ke rekening",
    date: "2026-11-20",
  },
];

describe("buildTransactionsWorkbook", () => {
  it("builds formatted Laporan Transaksi and Ringkasan Kategori sheets", async () => {
    const workbook = await buildTransactionsWorkbook(SAMPLE_TRANSACTIONS, {
      filterSummary: "Semua transaksi",
      exportedAt: new Date("2026-12-01T06:00:00Z"),
    });

    const reportSheet = workbook.getWorksheet("Laporan Transaksi");
    const categorySheet = workbook.getWorksheet("Ringkasan Kategori");

    expect(reportSheet).toBeDefined();
    expect(categorySheet).toBeDefined();
    if (!reportSheet || !categorySheet) return;

    // Title & KPI summary checks
    expect(reportSheet.getCell("A1").value).toBe("LAPORAN TRANSAKSI KEUANGAN");
    expect(reportSheet.getCell("A6").value).toBe(1000000);
    expect(reportSheet.getCell("C6").value).toBe(450000);
    expect(reportSheet.getCell("E6").value).toBe(200000);
    expect(reportSheet.getCell("G6").value).toBe(550000);
    expect(reportSheet.getCell("I6").value).toBe(3);

    // Header row & data rows
    expect(reportSheet.getRow(8).getCell(4).value).toBe("Catatan / Keterangan");
    expect(reportSheet.getRow(8).getCell(9).value).toBe("Nominal");

    expect(reportSheet.getRow(9).getCell(3).value).toBe("Pemasukan");
    expect(reportSheet.getRow(9).getCell(9).value).toBe(1000000);
    expect(reportSheet.getRow(10).getCell(8).value).toBe("nota-bola.jpg");
    expect(reportSheet.getRow(11).getCell(7).value).toBe("Rekening Bank");

    // Totals footer formulas
    expect(reportSheet.getRow(12).getCell(1).value).toBe("TOTAL PEMASUKAN");
    expect(reportSheet.getRow(12).getCell(9).value).toEqual({
      formula: 'SUMIF(C9:C11,"Pemasukan",I9:I11)',
      result: 1000000,
    });
    expect(reportSheet.getRow(13).getCell(1).value).toBe("TOTAL PENGELUARAN");
    expect(reportSheet.getRow(14).getCell(1).value).toBe(
      "SELISIH BERSIH (PEMASUKAN - PENGELUARAN)",
    );

    // Ringkasan Kategori sorted descending by total
    expect(categorySheet.getRow(5).getCell(3).value).toBe("Iuran Anggota");
    expect(categorySheet.getRow(5).getCell(5).value).toBe(1000000);
    expect(categorySheet.getRow(6).getCell(3).value).toBe("Perlengkapan & Jersey");
    expect(categorySheet.getRow(7).getCell(3).value).toBe("Transfer Antar Akun");

    // Ensure valid xlsx buffer can be generated
    const buffer = await workbook.xlsx.writeBuffer();
    expect(buffer.byteLength).toBeGreaterThan(0);
  }, 15000);
});
