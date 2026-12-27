type Pelajaran = { nama: string; kelas_id: string; guru_id: string | null };

export const kunciMapel = (nama: string) =>
  nama.trim().replace(/\s+/g, " ").toLowerCase();

/** Mengelompokkan pelajaran per mata pelajaran (MGMP), tanpa membedakan huruf besar-kecil. */
export function kelompokkanMapel<T extends Pelajaran>(pelajaran: T[]) {
  const peta = new Map<string, T[]>();
  for (const p of pelajaran) {
    const k = kunciMapel(p.nama);
    peta.set(k, [...(peta.get(k) ?? []), p]);
  }
  return [...peta]
    .map(([kunci, daftar]) => ({
      kunci,
      nama: daftar[0]!.nama.trim(),
      daftar,
      jumlahKelas: new Set(daftar.map((p) => p.kelas_id)).size,
      jumlahGuru: new Set(daftar.flatMap((p) => (p.guru_id ? [p.guru_id] : [])))
        .size,
    }))
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}
