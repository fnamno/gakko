type Hasil<T> = { data: T[] | null; error: unknown };

/**
 * Mengambil semua baris per potongan, melewati batas max-rows PostgREST.
 * Query wajib punya urutan yang unik supaya tidak ada baris ganda atau terlewat.
 */
export async function ambilSemua<T>(
  potong: (dari: number, sampai: number) => PromiseLike<Hasil<T>>,
): Promise<T[]> {
  const semua: T[] = [];
  for (;;) {
    const { data, error } = await potong(semua.length, semua.length + 999);
    if (error) throw error;
    // Berhenti hanya saat kosong: batas server bisa lebih kecil dari 1000.
    if (!data?.length) return semua;
    semua.push(...data);
  }
}
