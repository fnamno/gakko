// Tanpa karakter yang mirip (0/O, 1/l/I) dan tanpa simbol pemicu rumus spreadsheet.
const ABJAD = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function sandiAcak(panjang = 12) {
  const batas = 256 - (256 % ABJAD.length); // buang nilai yang membuat sebaran tidak rata
  let hasil = "";
  while (hasil.length < panjang) {
    for (const b of crypto.getRandomValues(new Uint8Array(panjang))) {
      if (b < batas && hasil.length < panjang) hasil += ABJAD[b % ABJAD.length];
    }
  }
  return hasil;
}
