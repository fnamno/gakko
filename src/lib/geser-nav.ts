/** Menu yang berada di bawah jari; lebar dibagi rata agar tidak berubah saat label melebar. */
export function indeksDariX(
  x: number,
  kiri: number,
  lebar: number,
  jumlah: number,
) {
  return Math.max(
    0,
    Math.min(jumlah - 1, Math.floor(((x - kiri) / lebar) * jumlah)),
  );
}
