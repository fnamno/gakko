import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ambilLokasi } from "@/lib/lokasi";

type Status = "granted" | "denied" | "prompt" | "tidak-ada" | "tidak-aman" | "cek";
const LABEL: Record<Status, string> = {
  granted: "Sudah diizinkan",
  denied: "Ditolak",
  prompt: "Belum diizinkan",
  "tidak-ada": "Tidak didukung browser ini",
  "tidak-aman": "Diblokir: situs harus dibuka lewat HTTPS",
  cek: "Memeriksa…",
};

async function periksa(nama: "geolocation" | "notifications"): Promise<Status> {
  if (!window.isSecureContext) return "tidak-aman";
  if (nama === "notifications") {
    if (!("Notification" in window)) return "tidak-ada";
    return Notification.permission === "default" ? "prompt" : Notification.permission;
  }
  if (!navigator.geolocation) return "tidak-ada";
  try {
    return (await navigator.permissions.query({ name: nama })).state;
  } catch {
    return "prompt";
  }
}

export function Perizinan() {
  const [lokasi, setLokasi] = useState<Status>("cek");
  const [notif, setNotif] = useState<Status>("cek");

  async function segarkan() {
    setLokasi(await periksa("geolocation"));
    setNotif(await periksa("notifications"));
  }
  // Diperiksa ulang saat pengguna kembali dari pengaturan browser
  useEffect(() => {
    void segarkan();
    window.addEventListener("focus", segarkan);
    return () => window.removeEventListener("focus", segarkan);
  }, []);

  async function mintaLokasi() {
    try {
      await ambilLokasi();
      setLokasi("granted");
      toast.success("Lokasi berhasil didapat.");
    } catch (e) {
      toast.error((e as Error).message);
      setLokasi(await periksa("geolocation"));
    }
  }
  async function mintaNotif() {
    try {
      await Notification.requestPermission();
    } catch {
      toast.error("Browser ini tidak bisa meminta izin notifikasi.");
    }
    await segarkan();
  }

  const daftar = [
    { judul: "Lokasi", guna: "Untuk absen mandiri", status: lokasi, minta: mintaLokasi },
    { judul: "Notifikasi", guna: "Untuk pemberitahuan (belum aktif)", status: notif, minta: mintaNotif },
  ];
  return (
    <div className="space-y-3 rounded-3xl border bg-card p-4">
      <h2 className="font-bold">Perizinan</h2>
      {daftar.map((d) => (
        <div key={d.judul} className="space-y-2 border-t pt-3">
          <p className="font-semibold">{d.judul}</p>
          <p className="text-sm text-muted-foreground">{d.guna}</p>
          <p className="text-sm" role="status">{LABEL[d.status]}</p>
          {d.status === "prompt" && <Button onClick={d.minta}>Izinkan {d.judul.toLowerCase()}</Button>}
          {d.status === "denied" && <p className="text-sm">Ketuk ikon gembok di samping alamat situs, buka Izin, lalu izinkan {d.judul.toLowerCase()}.</p>}
        </div>
      ))}
    </div>
  );
}
