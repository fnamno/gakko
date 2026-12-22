-- ===== Enum =====
CREATE TYPE public.app_role AS ENUM ('admin', 'guru', 'murid', 'orang_tua');
CREATE TYPE public.status_hadir AS ENUM ('hadir', 'izin', 'sakit', 'alpa');

-- ===== Pengguna (profiles) =====
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nama_lengkap text NOT NULL,
  nomor_induk text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ===== Peran =====
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- ===== Kelas =====
CREATE TABLE public.kelas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama text NOT NULL,
  tahun_ajaran text NOT NULL,
  wali_kelas_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (nama, tahun_ajaran)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kelas TO authenticated;
GRANT ALL ON public.kelas TO service_role;
ALTER TABLE public.kelas ENABLE ROW LEVEL SECURITY;

-- ===== Murid =====
CREATE TABLE public.murid (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  kelas_id uuid REFERENCES public.kelas(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX murid_kelas_idx ON public.murid(kelas_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.murid TO authenticated;
GRANT ALL ON public.murid TO service_role;
ALTER TABLE public.murid ENABLE ROW LEVEL SECURITY;

-- ===== Pelajaran =====
CREATE TABLE public.pelajaran (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama text NOT NULL,
  kelas_id uuid NOT NULL REFERENCES public.kelas(id) ON DELETE CASCADE,
  guru_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (nama, kelas_id)
);
CREATE INDEX pelajaran_guru_idx ON public.pelajaran(guru_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pelajaran TO authenticated;
GRANT ALL ON public.pelajaran TO service_role;
ALTER TABLE public.pelajaran ENABLE ROW LEVEL SECURITY;

-- ===== Sesi absensi =====
CREATE TABLE public.sesi_absensi (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pelajaran_id uuid NOT NULL REFERENCES public.pelajaran(id) ON DELETE CASCADE,
  tanggal date NOT NULL DEFAULT current_date,
  dibuat_oleh uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (pelajaran_id, tanggal)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sesi_absensi TO authenticated;
GRANT ALL ON public.sesi_absensi TO service_role;
ALTER TABLE public.sesi_absensi ENABLE ROW LEVEL SECURITY;

-- ===== Catatan absensi =====
CREATE TABLE public.catatan_absensi (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sesi_id uuid NOT NULL REFERENCES public.sesi_absensi(id) ON DELETE CASCADE,
  murid_id uuid NOT NULL REFERENCES public.murid(id) ON DELETE CASCADE,
  status public.status_hadir NOT NULL DEFAULT 'hadir',
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (sesi_id, murid_id)
);
CREATE INDEX catatan_murid_idx ON public.catatan_absensi(murid_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.catatan_absensi TO authenticated;
GRANT ALL ON public.catatan_absensi TO service_role;
ALTER TABLE public.catatan_absensi ENABLE ROW LEVEL SECURITY;

-- ===== Fungsi bantu (security definer, mencegah rekursi RLS) =====
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- Guru "memegang" kelas jika ia wali kelas atau mengajar pelajaran di kelas itu
CREATE OR REPLACE FUNCTION public.is_guru_kelas(_user_id uuid, _kelas_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(_user_id, 'guru') AND (
    EXISTS (SELECT 1 FROM public.kelas WHERE id = _kelas_id AND wali_kelas_id = _user_id)
    OR EXISTS (SELECT 1 FROM public.pelajaran WHERE kelas_id = _kelas_id AND guru_id = _user_id)
  )
$$;

CREATE OR REPLACE FUNCTION public.is_guru_pelajaran(_user_id uuid, _pelajaran_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(_user_id, 'guru') AND
    EXISTS (SELECT 1 FROM public.pelajaran WHERE id = _pelajaran_id AND guru_id = _user_id)
$$;

CREATE OR REPLACE FUNCTION public.kelas_of_pelajaran(_pelajaran_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT kelas_id FROM public.pelajaran WHERE id = _pelajaran_id
$$;

CREATE OR REPLACE FUNCTION public.pelajaran_of_sesi(_sesi_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT pelajaran_id FROM public.sesi_absensi WHERE id = _sesi_id
$$;

CREATE OR REPLACE FUNCTION public.kelas_murid_saya(_user_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT kelas_id FROM public.murid WHERE profile_id = _user_id
$$;

CREATE OR REPLACE FUNCTION public.murid_id_saya(_user_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.murid WHERE profile_id = _user_id
$$;

CREATE OR REPLACE FUNCTION public.kelas_of_profile(_profile_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT kelas_id FROM public.murid WHERE profile_id = _profile_id
$$;

-- Untuk layar login: apakah admin pertama sudah dibuat? (hanya boolean, tanpa data pribadi)
CREATE OR REPLACE FUNCTION public.admin_sudah_ada()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin')
$$;
GRANT EXECUTE ON FUNCTION public.admin_sudah_ada() TO anon, authenticated;

-- ===== Policies: profiles =====
CREATE POLICY "Pengguna melihat profil sendiri" ON public.profiles
  FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "Admin melihat semua profil" ON public.profiles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Guru melihat profil murid di kelasnya" ON public.profiles
  FOR SELECT TO authenticated USING (public.is_guru_kelas(auth.uid(), public.kelas_of_profile(id)));
CREATE POLICY "Admin mengelola profil" ON public.profiles
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ===== Policies: user_roles =====
CREATE POLICY "Pengguna melihat peran sendiri" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Admin mengelola peran" ON public.user_roles
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ===== Policies: kelas =====
CREATE POLICY "Admin mengelola kelas" ON public.kelas
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Guru melihat kelasnya" ON public.kelas
  FOR SELECT TO authenticated USING (public.is_guru_kelas(auth.uid(), id));
CREATE POLICY "Murid melihat kelasnya" ON public.kelas
  FOR SELECT TO authenticated USING (id = public.kelas_murid_saya(auth.uid()));

-- ===== Policies: murid =====
CREATE POLICY "Admin mengelola murid" ON public.murid
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Guru melihat murid di kelasnya" ON public.murid
  FOR SELECT TO authenticated USING (public.is_guru_kelas(auth.uid(), kelas_id));
CREATE POLICY "Murid melihat datanya sendiri" ON public.murid
  FOR SELECT TO authenticated USING (profile_id = auth.uid());

-- ===== Policies: pelajaran =====
CREATE POLICY "Admin mengelola pelajaran" ON public.pelajaran
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Guru melihat pelajaran di kelasnya" ON public.pelajaran
  FOR SELECT TO authenticated USING (public.is_guru_kelas(auth.uid(), kelas_id));
CREATE POLICY "Murid melihat pelajaran kelasnya" ON public.pelajaran
  FOR SELECT TO authenticated USING (kelas_id = public.kelas_murid_saya(auth.uid()));

-- ===== Policies: sesi_absensi =====
CREATE POLICY "Admin mengelola sesi" ON public.sesi_absensi
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Guru melihat sesi di kelasnya" ON public.sesi_absensi
  FOR SELECT TO authenticated USING (public.is_guru_kelas(auth.uid(), public.kelas_of_pelajaran(pelajaran_id)));
CREATE POLICY "Guru membuat sesi pelajarannya" ON public.sesi_absensi
  FOR INSERT TO authenticated WITH CHECK (public.is_guru_pelajaran(auth.uid(), pelajaran_id));
CREATE POLICY "Guru mengubah sesi pelajarannya" ON public.sesi_absensi
  FOR UPDATE TO authenticated USING (public.is_guru_pelajaran(auth.uid(), pelajaran_id))
  WITH CHECK (public.is_guru_pelajaran(auth.uid(), pelajaran_id));
CREATE POLICY "Guru menghapus sesi pelajarannya" ON public.sesi_absensi
  FOR DELETE TO authenticated USING (public.is_guru_pelajaran(auth.uid(), pelajaran_id));
CREATE POLICY "Murid melihat sesi kelasnya" ON public.sesi_absensi
  FOR SELECT TO authenticated USING (public.kelas_of_pelajaran(pelajaran_id) = public.kelas_murid_saya(auth.uid()));

-- ===== Policies: catatan_absensi =====
CREATE POLICY "Admin mengelola catatan" ON public.catatan_absensi
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Guru melihat catatan di kelasnya" ON public.catatan_absensi
  FOR SELECT TO authenticated USING (public.is_guru_kelas(auth.uid(), public.kelas_of_pelajaran(public.pelajaran_of_sesi(sesi_id))));
CREATE POLICY "Guru mengisi catatan pelajarannya" ON public.catatan_absensi
  FOR INSERT TO authenticated WITH CHECK (public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id)));
CREATE POLICY "Guru mengubah catatan pelajarannya" ON public.catatan_absensi
  FOR UPDATE TO authenticated USING (public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id)))
  WITH CHECK (public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id)));
CREATE POLICY "Guru menghapus catatan pelajarannya" ON public.catatan_absensi
  FOR DELETE TO authenticated USING (public.is_guru_pelajaran(auth.uid(), public.pelajaran_of_sesi(sesi_id)));
CREATE POLICY "Murid melihat absensinya sendiri" ON public.catatan_absensi
  FOR SELECT TO authenticated USING (murid_id = public.murid_id_saya(auth.uid()));

-- ===== Trigger: updated_at =====
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER catatan_absensi_updated_at BEFORE UPDATE ON public.catatan_absensi
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ===== Trigger: buat profil saat akun dibuat =====
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, nama_lengkap, nomor_induk)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'nama_lengkap', ''), split_part(NEW.email, '@', 1)),
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'nomor_induk', ''), split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;