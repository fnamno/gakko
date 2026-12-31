import type { Latar } from "@/lib/latar";

/** Foto latar dengan posisi dan zoom. Induknya harus `relative overflow-hidden`. */
export function GambarLatar({ foto, x, y, zoom }: Latar) {
  if (!foto) return null;
  return (
    <img
      src={foto}
      alt=""
      aria-hidden="true"
      draggable={false}
      className="pointer-events-none absolute inset-0 size-full object-cover"
      style={{ objectPosition: `${x}% ${y}%`, transform: `scale(${zoom})`, transformOrigin: `${x}% ${y}%` }}
    />
  );
}
