import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { buka } from "@/lib/lampiran";

const tombol = "min-h-11 rounded-xl border px-3 font-semibold";

export function Pratinjau({ path, unduh = true }: { path: string | null | undefined; unduh?: boolean }) {
  const q = useQuery({
    queryKey: ["berkas", path],
    enabled: !!path,
    staleTime: 8 * 60_000,
    refetchInterval: 9 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("tugas").createSignedUrl(path!, 600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  if (!path) return null;
  const gambar = /\.(jpe?g|png|webp|gif)$/i.test(path);
  return (
    <div className="space-y-2">
      {gambar && q.data && <img src={q.data} alt="Lampiran" className="max-h-96 w-full rounded-xl object-contain" />}
      {!gambar && q.data && <a href={q.data} target="_blank" rel="noreferrer" className="block text-primary underline">Lihat {path.slice(path.lastIndexOf("/") + 38)}</a>}
      {q.isError && <p className="text-sm">Lampiran tidak bisa dimuat.</p>}
      {unduh && <button type="button" className={tombol} onClick={() => buka(path)}>Unduh</button>}
    </div>
  );
}

const AWAL = { putar: 0, kiri: 0, kanan: 0, atas: 0, bawah: 0 };

/** Input file; gambar bisa dipotong dan diputar sebelum dikirim. */
export function PilihFile({ name, accept, className, label }: { name: string; accept?: string; className?: string; label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const kanvas = useRef<HTMLCanvasElement>(null);
  const [asli, setAsli] = useState<File | null>(null);
  const [img, setImg] = useState<ImageBitmap | null>(null);
  const [edit, setEdit] = useState(AWAL);

  useEffect(() => {
    const form = input.current?.form;
    const bersih = () => { setImg(null); setAsli(null); setEdit(AWAL); };
    form?.addEventListener("reset", bersih);
    return () => form?.removeEventListener("reset", bersih);
  }, []);

  async function pilih(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    setEdit(AWAL);
    setImg(null);
    setAsli(f ?? null);
    if (f && /^image\/(jpeg|png|webp)$/.test(f.type)) setImg(await createImageBitmap(f).catch(() => null));
  }

  useEffect(() => {
    const c = kanvas.current;
    if (!c || !img || !asli) return;
    const miring = edit.putar % 180 !== 0;
    const skala = Math.min(1, 1600 / Math.max(img.width, img.height));
    const w = img.width * skala, h = img.height * skala;
    const lebar = miring ? h : w, tinggi = miring ? w : h;
    c.width = Math.round(lebar * (1 - (edit.kiri + edit.kanan) / 100));
    c.height = Math.round(tinggi * (1 - (edit.atas + edit.bawah) / 100));
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.translate(lebar / 2 - (lebar * edit.kiri) / 100, tinggi / 2 - (tinggi * edit.atas) / 100);
    g.rotate((edit.putar * Math.PI) / 180);
    g.drawImage(img, -w / 2, -h / 2, w, h);
    let batal = false;
    c.toBlob((b) => {
      if (batal || !b || !input.current) return;
      const dt = new DataTransfer();
      dt.items.add(new File([b], asli.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }));
      input.current.files = dt.files;
    }, "image/jpeg", 0.85);
    return () => { batal = true; };
  }, [img, edit, asli]);

  return (
    <div className="space-y-2">
      <input ref={input} type="file" name={name} accept={accept} aria-label={label} className={className} onChange={pilih} />
      {img && (
        <div className="space-y-2">
          <canvas ref={kanvas} className="max-h-80 w-full object-contain" />
          <button type="button" className={tombol} onClick={() => setEdit({ ...AWAL, putar: (edit.putar + 90) % 360 })}>Putar</button>{" "}
          <button type="button" className={tombol} onClick={() => setEdit(AWAL)}>Ulangi</button>
          {(["kiri", "kanan", "atas", "bawah"] as const).map((s) => (
            <label key={s} className="flex items-center gap-2 text-sm">
              <span className="w-28">Potong {s}</span>
              <input type="range" min={0} max={45} value={edit[s]} className="flex-1" onChange={(e) => setEdit({ ...edit, [s]: Number(e.target.value) })} />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
