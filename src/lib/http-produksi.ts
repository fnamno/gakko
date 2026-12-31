/** Header keamanan dan health check. Kompresi sengaja tidak di sini: ditangani reverse proxy (Caddy). */
export const HEADER_KEAMANAN: Record<string, string> = {
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
};

export function beriHeaderKeamanan(response: Response): Response {
  // Salin dulu: header sebagian respons tidak bisa diubah.
  const hasil = new Response(response.body, response);
  for (const [nama, nilai] of Object.entries(HEADER_KEAMANAN)) hasil.headers.set(nama, nilai);
  return hasil;
}

/** Hanya memeriksa proses server hidup, tidak memeriksa koneksi Supabase. */
export function cekSehat(request: Request): Response | null {
  if (new URL(request.url).pathname !== "/healthz") return null;
  return new Response("ok", {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}
