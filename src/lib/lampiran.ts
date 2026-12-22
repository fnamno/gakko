import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export async function unggah(userId: string, file: FormDataEntryValue | null): Promise<string | null> {
  if (!(file instanceof File) || !file.size) return null;
  if (file.size > 5 * 1024 * 1024) throw new Error("Ukuran file maksimal 5 MB.");
  const path = `${userId}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const { error } = await supabase.storage.from("tugas").upload(path, file);
  if (error) throw new Error("File gagal diunggah.");
  return path;
}

export async function buka(path: string) {
  const { data, error } = await supabase.storage.from("tugas").createSignedUrl(path, 600, { download: true });
  if (error) return void toast.error("File tidak dapat dibuka.");
  window.location.assign(data.signedUrl);
}
