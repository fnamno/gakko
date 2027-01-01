/** Sapaan menurut jam lokal (0–23): pagi 4–10, siang 11–14, sore 15–17, sisanya malam. */
export function sapaan(jam: number): string {
  if (jam >= 4 && jam < 11) return "Selamat pagi";
  if (jam >= 11 && jam < 15) return "Selamat siang";
  if (jam >= 15 && jam < 18) return "Selamat sore";
  return "Selamat malam";
}
