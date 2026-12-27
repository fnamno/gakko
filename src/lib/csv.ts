// Awalan ' mencegah isi sel dijalankan sebagai rumus
const sel = (v: string | number) =>
  `"${String(v)
    .replace(/^[=+\-@]/, "'$&")
    .replace(/"/g, '""')}"`;

export function unduhCsv(nama: string, baris: (string | number)[][]) {
  const teks = "\ufeff" + baris.map((b) => b.map(sel).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([teks], { type: "text/csv" }));
  Object.assign(document.createElement("a"), {
    href: url,
    download: nama,
  }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
