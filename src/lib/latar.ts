import { useTampilan } from "@/lib/tampilan";

export type Sasaran = "kartu" | "pulau";
export type Latar = { foto: string | null; x: number; y: number; zoom: number };

/** Latar satu sasaran. Kapsul memakai latar kartu selama "samakan" tidak dimatikan. */
export function useLatar(sasaran: Sasaran, sendiri = false): Latar {
  const sama = useTampilan("samakan-latar") !== "tidak";
  const s: Sasaran = !sendiri && sasaran === "pulau" && sama ? "kartu" : sasaran;
  const foto = useTampilan(`latar-${s}`);
  const [x = 50, y = 50] = (useTampilan(`posisi-${s}`) ?? "50% 50%").split(" ").map(parseFloat);
  const zoom = Number(useTampilan(`zoom-${s}`) ?? 1) || 1;
  return { foto, x, y, zoom };
}
