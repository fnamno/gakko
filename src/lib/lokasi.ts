/** Pilihan radius (meter) yang dapat dipilih guru saat membuka absen mandiri. */
export const PILIHAN_RADIUS = [50, 100, 200, 500] as const;
export const RADIUS_BAWAAN = 100;

export type Titik = { lat: number; lng: number; akurasi: number };

/** Jarak dua titik di bumi (meter), rumus haversine — sama dengan public.jarak_meter di database. */
export function jarakMeter(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

/** Mengambil lokasi perangkat dengan pesan galat berbahasa Indonesia. */
export function ambilLokasi(): Promise<Titik> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Perangkat ini tidak mendukung lokasi."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, akurasi: pos.coords.accuracy }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error("Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di pengaturan browser."));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error("Lokasi terlalu lama didapat. Coba lagi di tempat terbuka."));
        } else {
          reject(new Error("Lokasi tidak bisa didapat. Pastikan GPS menyala."));
        }
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  });
}

/** Mengecilkan foto menjadi JPEG (sisi terpanjang maks. `maks` px) agar cepat diunggah. */
export async function kecilkanFoto(file: File, maks = 960): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Foto tidak bisa dibaca."));
      el.src = url;
    });
    const skala = Math.min(1, maks / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * skala);
    canvas.height = Math.round(img.naturalHeight * skala);
    canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Foto gagal diproses."))), "image/jpeg", 0.8),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function formatJam(iso: string): string {
  return new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}
