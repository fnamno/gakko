import { expect, it } from "vitest";
import { rentangPrasetel } from "./rentang";

it("prasetel rentang: pekan mulai Senin dan bulan sampai tanggal terakhir", () => {
  const minggu = new Date(2027, 0, 3); // Minggu
  expect(rentangPrasetel("Hari ini", minggu)).toEqual({
    awal: "2027-01-03",
    akhir: "2027-01-03",
  });
  expect(rentangPrasetel("Pekan ini", minggu)).toEqual({
    awal: "2026-12-28",
    akhir: "2027-01-03",
  });
  expect(rentangPrasetel("Bulan ini", new Date(2028, 1, 10))).toEqual({
    awal: "2028-02-01",
    akhir: "2028-02-29",
  });
});
