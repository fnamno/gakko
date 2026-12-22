CREATE TABLE public.sesi_mandiri (
  sesi_id uuid PRIMARY KEY REFERENCES public.sesi_absensi(id) ON DELETE CASCADE,
  lokasi_lat double precision NOT NULL CHECK (lokasi_lat BETWEEN -90 AND 90),
  lokasi_lng double precision NOT NULL CHECK (lokasi_lng BETWEEN -180 AND 180),
  radius_m integer NOT NULL DEFAULT 100 CHECK (radius_m BETWEEN 10 AND 2000),
  aktif boolean NOT NULL DEFAULT true,
  dibuka_pada timestamptz NOT NULL DEFAULT now(),
  dibuka_oleh uuid REFERENCES public.profiles(id) ON DELETE SET NULL
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.sesi_mandiri TO authenticated;
GRANT ALL ON public.sesi_mandiri TO service_role;

ALTER TABLE public.sesi_mandiri ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin mengelola sesi mandiri" ON public.sesi_mandiri FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Guru melihat sesi mandiri di kelasnya" ON public.sesi_mandiri FOR SELECT TO authenticated
  USING (public.is_guru_kelas(auth.uid(), public.kelas_of_pelajaran(public.pelajaran_of_sesi(sesi_id))));
CREATE POLICY "Guru membuka sesi mandiri pelajarannya" ON public.sesi_mandiri FOR INSERT TO authenticated
  WITH CHECK (public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id)));
CREATE POLICY "Guru mengubah sesi mandiri pelajarannya" ON public.sesi_mandiri FOR UPDATE TO authenticated
  USING (public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id)))
  WITH CHECK (public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id)));
CREATE POLICY "Guru menghapus sesi mandiri pelajarannya" ON public.sesi_mandiri FOR DELETE TO authenticated
  USING (public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id)));

ALTER TABLE public.catatan_absensi
  ADD COLUMN cara text NOT NULL DEFAULT 'guru' CHECK (cara IN ('guru', 'mandiri')),
  ADD COLUMN foto_path text,
  ADD COLUMN jarak_m integer,
  ADD COLUMN waktu_absen timestamptz;

CREATE OR REPLACE FUNCTION public.jarak_meter(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
RETURNS double precision
LANGUAGE sql IMMUTABLE
SET search_path = public
AS $$
  SELECT 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ))
$$;

CREATE OR REPLACE FUNCTION public.sesi_mandiri_saya()
RETURNS TABLE (sesi_id uuid, pelajaran text, radius_m integer, dibuka_pada timestamptz, status public.status_hadir, cara text)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT sm.sesi_id, p.nama, sm.radius_m, sm.dibuka_pada, c.status, c.cara
  FROM public.sesi_mandiri sm
  JOIN public.sesi_absensi sa ON sa.id = sm.sesi_id
  JOIN public.pelajaran p ON p.id = sa.pelajaran_id
  JOIN public.murid m ON m.profile_id = auth.uid() AND m.kelas_id = p.kelas_id
  LEFT JOIN public.catatan_absensi c ON c.sesi_id = sm.sesi_id AND c.murid_id = m.id
  WHERE sm.aktif AND sm.dibuka_pada > now() - interval '12 hours'
  ORDER BY sm.dibuka_pada DESC
$$;

CREATE OR REPLACE FUNCTION public.absen_mandiri(_sesi_id uuid, _lat double precision, _lng double precision, _foto_path text)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_murid uuid;
  v_kelas uuid;
  v_sm public.sesi_mandiri%ROWTYPE;
  v_kelas_sesi uuid;
  v_jarak double precision;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Silakan masuk terlebih dahulu.';
  END IF;

  SELECT id, kelas_id INTO v_murid, v_kelas FROM public.murid WHERE profile_id = auth.uid();
  IF v_murid IS NULL THEN
    RAISE EXCEPTION 'Akun ini bukan akun murid.';
  END IF;

  SELECT * INTO v_sm FROM public.sesi_mandiri WHERE sesi_id = _sesi_id;
  v_kelas_sesi := public.kelas_of_pelajaran(public.pelajaran_of_sesi(_sesi_id));
  IF v_sm.sesi_id IS NULL OR v_kelas_sesi IS DISTINCT FROM v_kelas THEN
    RAISE EXCEPTION 'Absen mandiri tidak ditemukan untuk kelasmu.';
  END IF;
  IF NOT v_sm.aktif OR v_sm.dibuka_pada <= now() - interval '12 hours' THEN
    RAISE EXCEPTION 'Absen mandiri untuk pelajaran ini sudah ditutup.';
  END IF;

  IF _lat IS NULL OR _lng IS NULL OR abs(_lat) > 90 OR abs(_lng) > 180 THEN
    RAISE EXCEPTION 'Lokasi tidak valid.';
  END IF;
  v_jarak := public.jarak_meter(v_sm.lokasi_lat, v_sm.lokasi_lng, _lat, _lng);
  IF v_jarak > v_sm.radius_m THEN
    RAISE EXCEPTION 'Kamu berada % m dari lokasi guru, batasnya % m.', round(v_jarak)::int, v_sm.radius_m;
  END IF;

  IF _foto_path IS NULL
     OR split_part(_foto_path, '/', 1) <> auth.uid()::text
     OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'foto-absen' AND o.name = _foto_path) THEN
    RAISE EXCEPTION 'Foto belum terunggah. Coba ambil foto lagi.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.catatan_absensi WHERE sesi_id = _sesi_id AND murid_id = v_murid) THEN
    RAISE EXCEPTION 'Kehadiranmu untuk pelajaran ini sudah tercatat.';
  END IF;

  INSERT INTO public.catatan_absensi (sesi_id, murid_id, status, cara, foto_path, jarak_m, waktu_absen)
  VALUES (_sesi_id, v_murid, 'hadir', 'mandiri', _foto_path, round(v_jarak)::int, now());

  RETURN round(v_jarak)::int;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.absen_mandiri(uuid, double precision, double precision, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.absen_mandiri(uuid, double precision, double precision, text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.sesi_mandiri_saya() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sesi_mandiri_saya() TO authenticated;

CREATE POLICY "Murid mengunggah foto absen sendiri" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'foto-absen'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.has_role(auth.uid(), 'murid')
  );
CREATE POLICY "Melihat foto absen" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'foto-absen'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_role(auth.uid(), 'admin')
      OR public.is_guru_kelas(auth.uid(), public.kelas_of_profile(((storage.foldername(name))[1])::uuid))
    )
  );
CREATE POLICY "Admin menghapus foto absen" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'foto-absen' AND public.has_role(auth.uid(), 'admin'));