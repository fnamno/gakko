// Gagal bila ada kunci rahasia Supabase di bundle client.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const akar = "dist/client";
const rahasia = process.env.SUPABASE_SERVICE_ROLE_KEY;
let bocor = 0;
let diperiksa = 0;

for (const nama of readdirSync(akar, { recursive: true })) {
  if (!/\.(js|mjs|html|json|map|css)$/.test(nama)) continue;
  const isi = readFileSync(path.join(akar, nama), "utf8");
  diperiksa++;
  const jwtService = (isi.match(/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g) ?? []).some((token) => {
    try {
      return JSON.parse(Buffer.from(token.split(".")[1], "base64url")).role === "service_role";
    } catch {
      return false;
    }
  });
  if (jwtService || /sb_secret_[\w-]{10,}/.test(isi) || (rahasia && isi.includes(rahasia))) {
    console.error(`BOCOR: ${nama}`);
    bocor++;
  }
}

if (bocor || !diperiksa) process.exit(1);
console.log(`Aman: ${diperiksa} file client diperiksa.`);
