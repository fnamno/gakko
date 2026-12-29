import * as React from "react";
import { Check, ChevronDown } from "lucide-react";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type Opsi = { value: string; label: string; disabled: boolean };

/** "Mata pelajaran — Kelas" ditampilkan dua baris agar nama kelas yang panjang tidak melebar. */
function Label({ teks, potong }: { teks: string; potong?: boolean }) {
  const [utama, ...sisa] = teks.split(" — ");
  return (
    <span className="min-w-0 flex-1">
      <span className={cn("block", potong ? "truncate" : "break-words")}>{utama}</span>
      {sisa.length > 0 && <span className="block break-words text-sm font-medium text-muted-foreground">{sisa.join(" — ")}</span>}
    </span>
  );
}

const teks = (n: React.ReactNode): string =>
  React.Children.toArray(n)
    .map((x) => (typeof x === "string" || typeof x === "number" ? String(x) : ""))
    .join("");

export function daftarOpsi(children: React.ReactNode): Opsi[] {
  return React.Children.toArray(children).flatMap((c) => {
    if (!React.isValidElement<React.OptionHTMLAttributes<HTMLOptionElement>>(c)) return [];
    if (c.type !== "option") return daftarOpsi(c.props.children);
    const label = teks(c.props.children);
    return [{ value: String(c.props.value ?? label), label, disabled: !!c.props.disabled }];
  });
}

/**
 * Daftar pilihan bergaya aplikasi (bukan popup bawaan HP). <select> asli tetap ada tetapi tersembunyi,
 * sehingga value, onChange, name, required, dan reset formulir bekerja seperti biasa.
 */
const NativeSelect = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, id, disabled, "aria-label": namaAria, ...props }, ref) => {
    const asli = React.useRef<HTMLSelectElement>(null);
    React.useImperativeHandle(ref, () => asli.current!);
    const [buka, setBuka] = React.useState(false);
    const [nilai, setNilai] = React.useState("");
    const [judul, setJudul] = React.useState("Pilih");
    const opsi = daftarOpsi(children);

    // Ikuti nilai <select> asli: nilai terkontrol, nilai awal, maupun opsi yang baru dimuat.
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

    function pilih(v: string) {
      const el = asli.current!;
      if (el.value !== v) {
        el.value = v;
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }
      setNilai(el.value);
      setBuka(false);
    }

    return (
      <div className="relative w-full min-w-0">
        <button
          type="button"
          id={id}
          disabled={disabled}
          aria-label={namaAria}
          aria-haspopup="dialog"
          onClick={() => {
            const label = id ? document.querySelector(`label[for="${id}"]`)?.textContent : null;
            setJudul(namaAria ?? label ?? "Pilih");
            setBuka(true);
          }}
          className={cn(
            "flex min-h-12 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-input bg-card px-4 py-2 text-left text-base shadow-soft transition-[box-shadow,border-color,transform] active:scale-[0.99] focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15 disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
        >
          <Label potong teks={(opsi.find((o) => o.value === nilai) ?? opsi[0])?.label ?? "Belum ada pilihan"} />
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
        <select
          ref={asli}
          tabIndex={-1}
          aria-hidden="true"
          disabled={disabled}
          className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px opacity-0"
          {...props}
        >
          {children}
        </select>
        <Dialog open={buka} onOpenChange={setBuka}>
          <DialogContent aria-describedby={undefined} className="max-h-[75vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{judul}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-2" role="listbox" aria-label={judul}>
              {opsi.map((o) => {
                const aktif = o.value === nilai;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="option"
                    aria-selected={aktif}
                    disabled={o.disabled}
                    onClick={() => pilih(o.value)}
                    className={cn(
                      "flex min-h-12 items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left font-semibold transition-transform active:scale-[0.98] disabled:opacity-50",
                      aktif ? "border-primary bg-primary-soft text-primary" : "bg-card",
                    )}
                  >
                    <Label teks={o.label} />
                    {aktif && <Check className="size-5 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
              {opsi.length === 0 && <p className="text-sm text-muted-foreground">Belum ada pilihan.</p>}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  },
);
NativeSelect.displayName = "NativeSelect";

export { NativeSelect };
