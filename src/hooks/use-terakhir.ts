import { useRef } from "react";

/** Menyimpan nilai terakhir yang tidak null, agar isi jendela tidak hilang saat animasi tutup. */
export function useTerakhir<T>(nilai: T | null): T | null {
  const simpan = useRef(nilai);
  if (nilai !== null) simpan.current = nilai;
  return simpan.current;
}
