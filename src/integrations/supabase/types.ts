export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      catatan_absensi: {
        Row: {
          cara: string
          foto_path: string | null
          id: string
          jarak_m: number | null
          murid_id: string
          sesi_id: string
          status: Database["public"]["Enums"]["status_hadir"]
          updated_at: string
          waktu_absen: string | null
        }
        ComputedFields: never
        Insert: {
          cara?: string
          foto_path?: string | null
          id?: string
          jarak_m?: number | null
          murid_id: string
          sesi_id: string
          status?: Database["public"]["Enums"]["status_hadir"]
          updated_at?: string
          waktu_absen?: string | null
        }
        Update: {
          cara?: string
          foto_path?: string | null
          id?: string
          jarak_m?: number | null
          murid_id?: string
          sesi_id?: string
          status?: Database["public"]["Enums"]["status_hadir"]
          updated_at?: string
          waktu_absen?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "catatan_absensi_murid_id_fkey"
            columns: ["murid_id"]
            isOneToOne: false
            referencedRelation: "murid"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catatan_absensi_sesi_id_fkey"
            columns: ["sesi_id"]
            isOneToOne: false
            referencedRelation: "sesi_absensi"
            referencedColumns: ["id"]
          },
        ]
      }
      jurusan: {
        Row: {
          created_at: string
          id: string
          nama: string
          singkatan: string
        }
        Insert: {
          created_at?: string
          id?: string
          nama: string
          singkatan: string
        }
        Update: {
          created_at?: string
          id?: string
          nama?: string
          singkatan?: string
        }
        Relationships: []
      }
      pengaturan_sekolah: {
        Row: {
          id: boolean
          jurusan_aktif: boolean
        }
        Insert: {
          id?: boolean
          jurusan_aktif?: boolean
        }
        Update: {
          id?: boolean
          jurusan_aktif?: boolean
        }
        Relationships: []
      }
      kelas: {
        Row: {
          created_at: string
          id: string
          jurusan_id: string | null
          nama: string
          tahun_ajaran: string
          wali_kelas_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          jurusan_id?: string | null
          nama: string
          tahun_ajaran: string
          wali_kelas_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          jurusan_id?: string | null
          nama?: string
          tahun_ajaran?: string
          wali_kelas_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kelas_wali_kelas_id_fkey"
            columns: ["wali_kelas_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      murid: {
        Row: {
          created_at: string
          id: string
          kelas_id: string | null
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kelas_id?: string | null
          profile_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kelas_id?: string | null
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "murid_kelas_id_fkey"
            columns: ["kelas_id"]
            isOneToOne: false
            referencedRelation: "kelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "murid_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      orang_tua_murid: {
        Row: {
          murid_id: string
          orang_tua_id: string
        }
        ComputedFields: never
        Insert: {
          murid_id: string
          orang_tua_id: string
        }
        Update: {
          murid_id?: string
          orang_tua_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orang_tua_murid_murid_id_fkey"
            columns: ["murid_id"]
            isOneToOne: false
            referencedRelation: "murid"
            referencedColumns: ["id"]
          },
        ]
      }
      pelajaran: {
        Row: {
          created_at: string
          guru_id: string | null
          id: string
          kelas_id: string
          nama: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guru_id?: string | null
          id?: string
          kelas_id: string
          nama: string
        }
        Update: {
          created_at?: string
          guru_id?: string | null
          id?: string
          kelas_id?: string
          nama?: string
        }
        Relationships: [
          {
            foreignKeyName: "pelajaran_guru_id_fkey"
            columns: ["guru_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pelajaran_kelas_id_fkey"
            columns: ["kelas_id"]
            isOneToOne: false
            referencedRelation: "kelas"
            referencedColumns: ["id"]
          },
        ]
      }
      pengajuan_izin: {
        Row: {
          alasan: string
          dibuat_pada: string
          id: string
          jenis: Database["public"]["Enums"]["status_hadir"]
          lampiran_path: string | null
          mulai: string
          murid_id: string
          selesai: string
          status: string
        }
        ComputedFields: never
        Insert: {
          alasan: string
          dibuat_pada?: string
          id?: string
          jenis: Database["public"]["Enums"]["status_hadir"]
          lampiran_path?: string | null
          mulai: string
          murid_id: string
          selesai: string
          status?: string
        }
        Update: {
          alasan?: string
          dibuat_pada?: string
          id?: string
          jenis?: Database["public"]["Enums"]["status_hadir"]
          lampiran_path?: string | null
          mulai?: string
          murid_id?: string
          selesai?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "pengajuan_izin_murid_id_fkey"
            columns: ["murid_id"]
            isOneToOne: false
            referencedRelation: "murid"
            referencedColumns: ["id"]
          },
        ]
      }
      pengumpulan: {
        Row: {
          dikirim_pada: string
          id: string
          lampiran_path: string | null
          murid_id: string
          pesan: string
          tugas_id: string
        }
        ComputedFields: never
        Insert: {
          dikirim_pada?: string
          id?: string
          lampiran_path?: string | null
          murid_id: string
          pesan?: string
          tugas_id: string
        }
        Update: {
          dikirim_pada?: string
          id?: string
          lampiran_path?: string | null
          murid_id?: string
          pesan?: string
          tugas_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pengumpulan_murid_id_fkey"
            columns: ["murid_id"]
            isOneToOne: false
            referencedRelation: "murid"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pengumpulan_tugas_id_fkey"
            columns: ["tugas_id"]
            isOneToOne: false
            referencedRelation: "tugas"
            referencedColumns: ["id"]
          },
        ]
      }
      pengumuman: {
        Row: {
          dibuat_pada: string | null
          id: string
          isi: string
          jam: string | null
          jam_selesai: string | null
          judul: string
          lampiran_path: string | null
          tanggal: string
          wajib: boolean
        }
        ComputedFields: never
        Insert: {
          dibuat_pada?: string | null
          id?: string
          isi?: string
          jam?: string | null
          jam_selesai?: string | null
          judul: string
          lampiran_path?: string | null
          tanggal: string
          wajib?: boolean
        }
        Update: {
          dibuat_pada?: string | null
          id?: string
          isi?: string
          jam?: string | null
          jam_selesai?: string | null
          judul?: string
          lampiran_path?: string | null
          tanggal?: string
          wajib?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          harus_ganti_sandi: boolean
          id: string
          nama_lengkap: string
          nomor_induk: string
          nonaktif: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          harus_ganti_sandi?: boolean
          id: string
          nama_lengkap: string
          nomor_induk: string
          nonaktif?: boolean
        }
        Update: {
          created_at?: string
          harus_ganti_sandi?: boolean
          id?: string
          nama_lengkap?: string
          nomor_induk?: string
          nonaktif?: boolean
        }
        Relationships: []
      }
      riwayat_perubahan_absensi: {
        Row: {
          catatan_id: string
          dibuat_pada: string
          diubah_oleh: string | null
          id: string
          murid_id: string
          sesi_id: string
          status_baru: Database["public"]["Enums"]["status_hadir"]
          status_lama: Database["public"]["Enums"]["status_hadir"]
        }
        Insert: {
          catatan_id: string
          dibuat_pada?: string
          diubah_oleh?: string | null
          id?: string
          murid_id: string
          sesi_id: string
          status_baru: Database["public"]["Enums"]["status_hadir"]
          status_lama: Database["public"]["Enums"]["status_hadir"]
        }
        Update: {
          catatan_id?: string
          dibuat_pada?: string
          diubah_oleh?: string | null
          id?: string
          murid_id?: string
          sesi_id?: string
          status_baru?: Database["public"]["Enums"]["status_hadir"]
          status_lama?: Database["public"]["Enums"]["status_hadir"]
        }
        Relationships: [
          {
            foreignKeyName: "riwayat_perubahan_absensi_catatan_id_fkey"
            columns: ["catatan_id"]
            referencedRelation: "catatan_absensi"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "riwayat_perubahan_absensi_murid_id_fkey"
            columns: ["murid_id"]
            referencedRelation: "murid"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "riwayat_perubahan_absensi_sesi_id_fkey"
            columns: ["sesi_id"]
            referencedRelation: "sesi_absensi"
            referencedColumns: ["id"]
          },
        ]
      }
      sesi_absensi: {
        Row: {
          created_at: string
          dibuat_oleh: string | null
          id: string
          pelajaran_id: string
          tanggal: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dibuat_oleh?: string | null
          id?: string
          pelajaran_id: string
          tanggal?: string
        }
        Update: {
          created_at?: string
          dibuat_oleh?: string | null
          id?: string
          pelajaran_id?: string
          tanggal?: string
        }
        Relationships: [
          {
            foreignKeyName: "sesi_absensi_dibuat_oleh_fkey"
            columns: ["dibuat_oleh"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sesi_absensi_pelajaran_id_fkey"
            columns: ["pelajaran_id"]
            isOneToOne: false
            referencedRelation: "pelajaran"
            referencedColumns: ["id"]
          },
        ]
      }
      sesi_mandiri: {
        Row: {
          aktif: boolean
          berakhir_pada: string
          dibuka_oleh: string | null
          dibuka_pada: string
          lokasi_lat: number
          lokasi_lng: number
          radius_m: number
          sesi_id: string
        }
        ComputedFields: never
        Insert: {
          aktif?: boolean
          berakhir_pada?: string
          dibuka_oleh?: string | null
          dibuka_pada?: string
          lokasi_lat: number
          lokasi_lng: number
          radius_m?: number
          sesi_id: string
        }
        Update: {
          aktif?: boolean
          berakhir_pada?: string
          dibuka_oleh?: string | null
          dibuka_pada?: string
          lokasi_lat?: number
          lokasi_lng?: number
          radius_m?: number
          sesi_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sesi_mandiri_dibuka_oleh_fkey"
            columns: ["dibuka_oleh"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sesi_mandiri_sesi_id_fkey"
            columns: ["sesi_id"]
            isOneToOne: true
            referencedRelation: "sesi_absensi"
            referencedColumns: ["id"]
          },
        ]
      }
      tugas: {
        Row: {
          deskripsi: string
          id: string
          judul: string
          lampiran_path: string | null
          pelajaran_id: string
          tenggat: string
          terbit_pada: string
        }
        ComputedFields: never
        Insert: {
          deskripsi?: string
          id?: string
          judul: string
          lampiran_path?: string | null
          pelajaran_id: string
          tenggat: string
          terbit_pada?: string
        }
        Update: {
          deskripsi?: string
          id?: string
          judul?: string
          lampiran_path?: string | null
          pelajaran_id?: string
          tenggat?: string
          terbit_pada?: string
        }
        Relationships: [
          {
            foreignKeyName: "tugas_pelajaran_id_fkey"
            columns: ["pelajaran_id"]
            isOneToOne: false
            referencedRelation: "pelajaran"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      akun_aktif: { Args: { _uid?: string }; Returns: boolean }
      absen_mandiri: {
        Args: {
          _foto_path: string
          _lat: number
          _lng: number
          _sesi_id: string
        }
        Returns: number
      }
      admin_sudah_ada: { Args: Record<PropertyKey, never>; Returns: boolean }
      boleh_lihat_tugas: { Args: { _pel: string }; Returns: boolean }
      boleh_lihat_riwayat: {
        Args: { _murid_id: string; _sesi_id: string }
        Returns: boolean
      }
      cari_akun: {
        Args: { _cari?: string; _peran?: string }
        Returns: {
          id: string
          kelas_id: string
          kelas_nama: string
          murid_id: string
          nama_lengkap: string
          nomor_induk: string
          peran: string
        }[]
      }
      guru_pengampu: { Args: { _pel: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_guru_kelas: {
        Args: { _kelas_id: string; _user_id: string }
        Returns: boolean
      }
      is_guru_pelajaran: {
        Args: { _pelajaran_id: string; _user_id: string }
        Returns: boolean
      }
      izin_kelas: {
        Args: { _kelas: string; _tanggal: string }
        Returns: {
          jenis: Database["public"]["Enums"]["status_hadir"]
          murid_id: string
        }[]
      }
      jarak_meter: {
        Args: { lat1: number; lat2: number; lng1: number; lng2: number }
        Returns: number
      }
      kepatuhan_guru: {
        Args: { _tanggal: string }
        Returns: Json
      }
      klaim_admin_pertama: {
        Args: { _user_id: string }
        Returns: boolean
      }
      jumlah_pengumpulan: { Args: Record<PropertyKey, never>; Returns: Json }
      kelas_murid_saya: { Args: { _user_id: string }; Returns: string }
      kelas_of_pelajaran: { Args: { _pelajaran_id: string }; Returns: string }
      kelas_of_profile: { Args: { _profile_id: string }; Returns: string }
      label_pelajaran: {
        Args: Record<PropertyKey, never>
        Returns: {
          guru: string
          id: string
          nama: string
        }[]
      }
      murid_id_saya: { Args: { _user_id: string }; Returns: string }
      pelajaran_of_sesi: { Args: { _sesi_id: string }; Returns: string }
      pimpinan: { Args: Record<PropertyKey, never>; Returns: boolean }
      putuskan_izin: {
        Args: { _id: string; _setuju: boolean }
        Returns: undefined
      }
      rekap_kelas: {
        Args: { _akhir: string; _awal: string }
        Returns: Json
      }
      rekap_pekan: {
        Args: { _akhir: string; _awal: string; _kelas?: string }
        Returns: Json
      }
      ringkasan_absensi: {
        Args: { _murid_ids: string[] }
        Returns: {
          alpa: number
          hadir: number
          izin: number
          murid_id: string
          pulang_awal: number
          sakit: number
          terlambat: number
        }[]
      }
      riwayat_anak: {
        Args: { _murid: string }
        Returns: {
          id: string
          pelajaran: string
          status: Database["public"]["Enums"]["status_hadir"]
          tanggal: string
        }[]
      }
      riwayat_absensi: {
        Args: { _murid_id: string; _sesi_id: string }
        Returns: {
          dibuat_pada: string
          id: string
          nama_pengubah: string
          status_baru: Database["public"]["Enums"]["status_hadir"]
          status_lama: Database["public"]["Enums"]["status_hadir"]
        }[]
      }
      selesai_ganti_sandi: {
        Args: never
        Returns: boolean
      }
      sesi_mandiri_saya: {
        Args: Record<PropertyKey, never>
        Returns: {
          cara: string
          berakhir_pada: string
          dibuka_pada: string
          pelajaran: string
          radius_m: number
          sesi_id: string
          sisa_detik: number
          status: Database["public"]["Enums"]["status_hadir"]
        }[]
      }
      statistik_tugas: {
        Args: Record<PropertyKey, never>
        Returns: {
          murid_id: string
          nama: string
          selesai: number
          total: number
        }[]
      }
      wali_dari_kelas: { Args: { _kelas: string }; Returns: boolean }
      wali_dari_murid: { Args: { _murid: string }; Returns: boolean }
      wali_dari_profil: { Args: { _profil: string }; Returns: boolean }
      wali_kelas_murid: { Args: { _murid: string }; Returns: boolean }
      wali_kelas_sesi: { Args: { _sesi: string }; Returns: boolean }
    }
    Enums: {
      app_role:
        | "admin"
        | "guru"
        | "murid"
        | "orang_tua"
        | "kepala_sekolah"
        | "kesiswaan"
      status_hadir: "hadir" | "izin" | "sakit" | "alpa" | "terlambat" | "pulang_awal"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "guru",
        "murid",
        "orang_tua",
        "kepala_sekolah",
        "kesiswaan",
      ],
      status_hadir: ["hadir", "izin", "sakit", "alpa", "terlambat", "pulang_awal"],
    },
  },
} as const
