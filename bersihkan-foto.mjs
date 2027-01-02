// Menghapus foto absen yang melewati masa simpan. `node bersihkan-foto.mjs` (butuh env server).
import { pathToFileURL } from "node:url";

export async function bersihkanFoto(env = process.env) {
  const url = env.SUPABASE_URL;
  const kunci = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !kunci) throw new Error("SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi.");
  const headers = { apikey: kunci, "content-type": "application/json" };
  // Kunci baru (sb_secret_) bukan JWT, jadi tidak dikirim sebagai Bearer.
  if (!kunci.startsWith("sb_")) headers.authorization = `Bearer ${kunci}`;
  async function minta(jalur, method, body) {
    const r = await fetch(url + jalur, { method, headers, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`${jalur}: ${r.status} ${await r.text()}`);
    const teks = await r.text();
    return teks ? JSON.parse(teks) : null;
  }
  let total = 0;
  for (let putaran = 0; putaran < 100; putaran++) {
    const nama = await minta("/rest/v1/rpc/foto_kedaluwarsa", "POST", {});
    if (nama.length) await minta("/storage/v1/object/foto-absen", "DELETE", { prefixes: nama });
    await minta("/rest/v1/rpc/rapikan_setelah_hapus", "POST", { _nama: nama });
    total += nama.length;
    if (nama.length < 500) break;
  }
  return total;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(`${await bersihkanFoto()} foto dihapus.`);
}