// Simulasi jam masuk: login lalu cek absen terbuka. Pakai akun UJI, bukan akun murid asli.
// node scripts/uji-beban.mjs akun-uji.csv 2000 300   (berkas "nomor_induk,sandi", jumlah, sebaran detik)
import { readFileSync } from "node:fs";

const [berkas, jumlah = "100", detik = "60"] = process.argv.slice(2);
const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: kunci } = process.env;
if (!berkas || !url || !kunci) {
  console.error("Butuh berkas CSV serta env SUPABASE_URL dan SUPABASE_PUBLISHABLE_KEY.");
  process.exit(1);
}
const domain = /DOMAIN_SINTETIS\s*=\s*["']([^"']+)["']/.exec(readFileSync("src/lib/akun.ts", "utf8"))?.[1];
if (!domain) throw new Error("DOMAIN_SINTETIS tidak ditemukan di src/lib/akun.ts");
const akun = readFileSync(berkas, "utf8").split(/\r?\n/).filter((b) => b.includes(",") && !b.startsWith("nomor"));
const hasil = {};
const lama = [];

async function satu(i) {
  const [nomor, sandi] = akun[i % akun.length].split(",").map((s) => s.trim());
  const mulai = performance.now();
  try {
    const masuk = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: kunci, "content-type": "application/json" },
      body: JSON.stringify({ email: nomor.includes("@") ? nomor : `${nomor.toLowerCase()}@${domain}`, password: sandi }),
    });
    if (!masuk.ok) return (hasil[`login ${masuk.status}`] = (hasil[`login ${masuk.status}`] ?? 0) + 1);
    const { access_token } = await masuk.json();
    const r = await fetch(`${url}/rest/v1/rpc/sesi_mandiri_saya`, {
      method: "POST",
      headers: { apikey: kunci, authorization: `Bearer ${access_token}`, "content-type": "application/json" },
      body: "{}",
    });
    await r.arrayBuffer();
    hasil[`cek ${r.status}`] = (hasil[`cek ${r.status}`] ?? 0) + 1;
  } catch {
    hasil["gagal jaringan"] = (hasil["gagal jaringan"] ?? 0) + 1;
  } finally {
    lama.push(performance.now() - mulai);
  }
}

const n = Number(jumlah);
await Promise.all(
  Array.from({ length: n }, (_, i) => new Promise((ok) => setTimeout(() => satu(i).then(ok), (i / n) * Number(detik) * 1000))),
);
lama.sort((a, b) => a - b);
const p = (x) => Math.round(lama[Math.min(lama.length - 1, Math.floor(lama.length * x))] ?? 0);
console.log(hasil, `p50 ${p(0.5)} ms, p95 ${p(0.95)} ms`);
console.log("429 = batas Supabase tercapai. Naikkan rate limit atau sebarkan jam login.");