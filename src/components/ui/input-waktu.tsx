import * as React from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Minus, Plus } from "lucide-react";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { tanggalHariIni } from "@/lib/absensi";
import { kisiBulan } from "@/lib/kalender";
import { cn } from "@/lib/utils";

const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const dua = (n: number) => String(n).padStart(2, "0");
const lokal = (tanggal: string) => new Date(`${tanggal}T00:00:00`);
const tulis = (tanggal: string) =>
  lokal(tanggal).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

function tampilan(jenis: string, nilai: string) {
  if (!nilai) return "";
  if (jenis === "time") return nilai;
  if (jenis === "date") return tulis(nilai);
  const [t = "", j = ""] = nilai.split("T");
  return `${tulis(t)}, ${j}`;
}

/**
 * Pemilih tanggal/jam bergaya aplikasi (bukan popup bawaan HP). <input> asli tetap ada tetapi tersembunyi,
 * sehingga value, onChange, name, required, dan reset formulir bekerja seperti biasa.
 */
export const InputWaktu = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type = "date", id, disabled, required, "aria-label": namaAria, ...props }, ref) => {
    const asli = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => asli.current!);
    const [nilai, setNilai] = React.useState("");
    const [buka, setBuka] = React.useState(false);
    const [judul, setJudul] = React.useState("Pilih");
    const [tanggal, setTanggal] = React.useState("");
    const [jam, setJam] = React.useState("07:00");
    const [bulan, setBulan] = React.useState(() => new Date());
    const adaTanggal = type !== "time";
    const adaJam = type !== "date";

    React.useLayoutEffect(() => {
      const v = asli.current?.value ?? "";
      if (v !== nilai) setNilai(v);
    });
    React.useEffect(() => {
      const form = asli.current?.form;
      const ulang = () => setTimeout(() => setNilai(asli.current?.value ?? ""));
      form?.addEventListener("reset", ulang);
      return () => form?.removeEventListener("reset", ulang);
    }, []);

    function mulai(tombol: HTMLButtonElement) {
      const sekarang = asli.current?.value ?? "";
      const [t = "", j = ""] = type === "time" ? ["", sekarang] : sekarang.split("T");
      setTanggal(t || tanggalHariIni());
      setJam(j.slice(0, 5) || "07:00");
      setBulan(lokal(t || tanggalHariIni()));
      // Nama diambil dari aria-label, <label for>, atau label pembungkus.
      const label = id ? document.querySelector(`label[for="${id}"]`) : tombol.closest("label");
      setJudul(namaAria ?? label?.childNodes[0]?.textContent ?? "Pilih");
      setBuka(true);
    }

    function simpan(v: string) {
      const el = asli.current!;
      // Setter asli + event "input" agar onChange React ikut terpanggil.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, v);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      setNilai(el.value);
      setBuka(false);
    }

    const [h = 0, m = 0] = jam.split(":").map(Number);
    const aturJam = (jj: number, mm: number) => setJam(`${dua((jj + 24) % 24)}:${dua((mm + 60) % 60)}`);
    const geserBulan = (n: number) => setBulan(new Date(bulan.getFullYear(), bulan.getMonth() + n, 1));
    const Ikon = type === "time" ? Clock : CalendarDays;
    const kecil = "grid size-11 place-items-center rounded-xl border bg-card font-bold active:scale-95";

    return (
      <span className="relative block w-full min-w-0">
        <button
          type="button"
          id={id}
          disabled={disabled}
          aria-label={namaAria}
          aria-haspopup="dialog"
          onClick={(e) => mulai(e.currentTarget)}
          className={cn(
            "flex min-h-12 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-input bg-card px-3 text-left text-base shadow-soft active:scale-[0.99] focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15 disabled:opacity-50",
            className,
          )}
        >
          <span className={cn("min-w-0 truncate", !nilai && "text-muted-foreground")}>
            {tampilan(type, nilai) || (type === "time" ? "Pilih jam" : "Pilih tanggal")}
          </span>
          <Ikon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
        <input
          ref={asli}
          type={type}
          required={required}
          disabled={disabled}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px opacity-0"
          {...props}
        />
        <Dialog open={buka} onOpenChange={setBuka}>
          <DialogContent aria-describedby={undefined} className="max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{judul}</DialogTitle>
            </DialogHeader>

            {adaTanggal && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <button type="button" className={kecil} aria-label="Bulan sebelumnya" onClick={() => geserBulan(-1)}>
                    <ChevronLeft />
                  </button>
                  <p className="font-bold capitalize">{bulan.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}</p>
                  <button type="button" className={kecil} aria-label="Bulan berikutnya" onClick={() => geserBulan(1)}>
                    <ChevronRight />
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center">
                  {HARI.map((n) => (
                    <span key={n} className="text-xs font-semibold text-muted-foreground">
                      {n}
                    </span>
                  ))}
                  {kisiBulan(bulan.getFullYear(), bulan.getMonth()).map((t, i) =>
                    t ? (
                      <button
                        key={t}
                        type="button"
                        aria-label={tulis(t)}
                        aria-pressed={t === tanggal}
                        // Batas min/max dari pemakai, mis. absensi tidak boleh tanggal depan.
                        disabled={(!!props.min && t < String(props.min).slice(0, 10)) || (!!props.max && t > String(props.max).slice(0, 10))}
                        onClick={() => (adaJam ? setTanggal(t) : simpan(t))}
                        className={cn(
                          "aspect-square rounded-full text-sm font-semibold active:scale-90 disabled:opacity-30",
                          t === tanggal ? "bg-primary text-primary-foreground" : t === tanggalHariIni() && "bg-primary-soft text-primary",
                        )}
                      >
                        {Number(t.slice(8))}
                      </button>
                    ) : (
                      <span key={`kosong-${i}`} />
                    ),
                  )}
                </div>
              </div>
            )}

            {adaJam && (
              <div className="space-y-3">
                <p className="text-center text-4xl font-extrabold tabular-nums" aria-live="polite">
                  {jam}
                </p>
                <div className="grid grid-cols-6 gap-1" role="group" aria-label="Jam">
                  {Array.from({ length: 24 }, (_, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={`Jam ${i}`}
                      aria-pressed={i === h}
                      onClick={() => aturJam(i, m)}
                      className={cn("h-10 rounded-lg text-sm font-semibold", i === h ? "bg-primary text-primary-foreground" : "bg-muted")}
                    >
                      {dua(i)}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-6 gap-1" role="group" aria-label="Menit">
                  {Array.from({ length: 12 }, (_, i) => i * 5).map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-label={`Menit ${n}`}
                      aria-pressed={n === m}
                      onClick={() => aturJam(h, n)}
                      className={cn("h-10 rounded-lg text-sm font-semibold", n === m ? "bg-primary text-primary-foreground" : "bg-muted")}
                    >
                      :{dua(n)}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-center gap-4">
                  <button type="button" className={kecil} aria-label="Kurangi satu menit" onClick={() => aturJam(h, m - 1)}>
                    <Minus />
                  </button>
                  <span className="text-sm text-muted-foreground">1 menit</span>
                  <button type="button" className={kecil} aria-label="Tambah satu menit" onClick={() => aturJam(h, m + 1)}>
                    <Plus />
                  </button>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              {!required && (
                <button type="button" className="h-12 flex-1 rounded-xl border font-bold" onClick={() => simpan("")}>
                  Hapus
                </button>
              )}
              {adaJam && (
                <button
                  type="button"
                  className="h-12 flex-1 rounded-xl bg-primary font-bold text-primary-foreground"
                  onClick={() => simpan(type === "time" ? jam : `${tanggal}T${jam}`)}
                >
                  Oke
                </button>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </span>
    );
  },
);
InputWaktu.displayName = "InputWaktu";
