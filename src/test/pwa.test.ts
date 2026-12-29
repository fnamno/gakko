import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { adalahIos } from "@/lib/pasang";
import { MANIFEST, WORKBOX } from "@/pwa-config";

describe("manifest", () => {
  it("berisi data dasar agar bisa dipasang", () => {
    expect(MANIFEST).toMatchObject({
      name: "GAKKO",
      display: "standalone",
      start_url: "/beranda",
      scope: "/",
    });
    expect(MANIFEST.icons.map((i) => `${i.sizes} ${i.purpose}`)).toEqual([
      "192x192 any",
      "512x512 any",
      "512x512 maskable",
    ]);
  });

  it("setiap ikon ada dan ukuran PNG-nya sesuai", () => {
    for (const { src, sizes } of MANIFEST.icons) {
      const png = readFileSync(`public${src}`);
      expect(png.subarray(1, 4).toString()).toBe("PNG");
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(sizes);
    }
    expect(existsSync("public/apple-touch-icon.png")).toBe(true);
  });
});

describe("service worker", () => {
  it("hanya navigasi yang di-cache saat berjalan, tidak ada aturan untuk Supabase", () => {
    expect(WORKBOX.runtimeCaching).toHaveLength(1);
    const [aturan] = WORKBOX.runtimeCaching;
    expect(aturan).toMatchObject({
      handler: "NetworkFirst",
      options: { networkTimeoutSeconds: 3 },
    });
    const cocok = (url: string, mode: string) =>
      aturan!.urlPattern({ request: { url, mode } as unknown as Request });
    expect(cocok("https://x.supabase.co/rest/v1/murid", "cors")).toBe(false);
    expect(cocok("https://gakko.test/beranda", "navigate")).toBe(true);
    expect(JSON.stringify(WORKBOX)).not.toMatch(/supabase/i);
  });

  it("halaman offline berbahasa Indonesia tersedia", () => {
    expect(
      readFileSync(
        `public${WORKBOX.runtimeCaching[0]!.options.precacheFallback.fallbackURL}`,
        "utf8",
      ),
    ).toContain("Tidak ada koneksi internet");
  });
});

it("mengenali iPhone dan iPad", () => {
  expect(adalahIos("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)", 5)).toBe(true);
  expect(adalahIos("Mozilla/5.0 (Macintosh; Intel Mac OS X)", 5)).toBe(true);
  expect(adalahIos("Mozilla/5.0 (Macintosh; Intel Mac OS X)", 0)).toBe(false);
  expect(adalahIos("Mozilla/5.0 (Linux; Android 14)", 5)).toBe(false);
});
