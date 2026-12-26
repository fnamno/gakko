import { expect, test } from "vitest";
import { pilahSimpan } from "@/lib/absensi";

test("sesi baru: semua murid dikirim", () => {
  expect(pilahSimpan(["a", "b"], new Set(), {})).toEqual({ timpa: [], isi: ["a", "b"] });
});

test("sesi lama: hanya yang diubah yang boleh menimpa", () => {
  expect(pilahSimpan(["a", "b", "c"], new Set(["b"]), { a: {}, b: {} })).toEqual({ timpa: ["b"], isi: ["c"] });
});
