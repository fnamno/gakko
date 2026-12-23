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
      kelas: {
        Row: {
          created_at: string
          id: string
          nama: string
          tahun_ajaran: string
          wali_kelas_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nama: string
          tahun_ajaran: string
          wali_kelas_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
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
      profiles: {
        Row: {
          created_at: string
          id: string
          nama_lengkap: string
          nomor_induk: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          nama_lengkap: string
          nomor_induk: string
        }
        Update: {
          created_at?: string
          id?: string
          nama_lengkap?: string
          nomor_induk?: string
        }
        Relationships: []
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
          dibuka_oleh?: string | null
          dibuka_pada?: string
          lokasi_lat: number
          lokasi_lng: number
          radius_m?: number
          sesi_id: string
        }
        Update: {
          aktif?: boolean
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
      orang_tua_murid: {
        Row: {
          orang_tua_id: string
          murid_id: string
        }
        Insert: {
          orang_tua_id?: string
          murid_id?: string
        }
        Update: {
          orang_tua_id?: string
          murid_id?: string
        }
        Relationships: [{ foreignKeyName: "otm_murid"; columns: ["murid_id"]; isOneToOne: false; referencedRelation: "murid"; referencedColumns: ["id"] },]
      }
      tugas: {
        Row: {
          terbit_pada: string
          lampiran_path: string | null
          id: string
          pelajaran_id: string
          judul: string
          deskripsi: string
          tenggat: string
        }
        Insert: {
          terbit_pada?: string
          lampiran_path?: string | null
          id?: string
          pelajaran_id?: string
          judul?: string
          deskripsi?: string
          tenggat?: string
        }
        Update: {
          terbit_pada?: string
          lampiran_path?: string | null
          id?: string
          pelajaran_id?: string
          judul?: string
          deskripsi?: string
          tenggat?: string
        }
        Relationships: [{ foreignKeyName: "tugas_pel"; columns: ["pelajaran_id"]; isOneToOne: false; referencedRelation: "pelajaran"; referencedColumns: ["id"] },]
      }
      pengumpulan: {
        Row: {
          id: string
          tugas_id: string
          murid_id: string
          pesan: string
          lampiran_path: string | null
          dikirim_pada: string
        }
        Insert: {
          id?: string
          tugas_id?: string
          murid_id?: string
          pesan?: string
          lampiran_path?: string | null
          dikirim_pada?: string
        }
        Update: {
          id?: string
          tugas_id?: string
          murid_id?: string
          pesan?: string
          lampiran_path?: string | null
          dikirim_pada?: string
        }
        Relationships: [{ foreignKeyName: "kump_tugas"; columns: ["tugas_id"]; isOneToOne: false; referencedRelation: "tugas"; referencedColumns: ["id"] },{ foreignKeyName: "kump_murid"; columns: ["murid_id"]; isOneToOne: false; referencedRelation: "murid"; referencedColumns: ["id"] },]
      }
      pengumuman: {
        Row: {
          id: string
          judul: string
          isi: string
          tanggal: string
          wajib: boolean
          jam: string | null
          jam_selesai: string | null
          dibuat_pada: string | null
        }
        Insert: {
          id?: string
          judul?: string
          isi?: string
          tanggal?: string
          wajib?: boolean
          jam?: string | null
          jam_selesai?: string | null
          dibuat_pada?: string | null
        }
        Update: {
          id?: string
          judul?: string
          isi?: string
          tanggal?: string
          wajib?: boolean
          jam?: string | null
          jam_selesai?: string | null
          dibuat_pada?: string | null
        }
        Relationships: []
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
      jarak_meter: {
        Args: { lat1: number; lat2: number; lng1: number; lng2: number }
        Returns: number
      }
      kelas_murid_saya: { Args: { _user_id: string }; Returns: string }
      kelas_of_pelajaran: { Args: { _pelajaran_id: string }; Returns: string }
      kelas_of_profile: { Args: { _profile_id: string }; Returns: string }
      murid_id_saya: { Args: { _user_id: string }; Returns: string }
      pelajaran_of_sesi: { Args: { _sesi_id: string }; Returns: string }
      sesi_mandiri_saya: {
        Args: Record<PropertyKey, never>
        Returns: {
          cara: string
          dibuka_pada: string
          pelajaran: string
          radius_m: number
          sesi_id: string
          status: Database["public"]["Enums"]["status_hadir"]
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "guru" | "murid" | "orang_tua" | "kepala_sekolah" | "kesiswaan"
      status_hadir: "hadir" | "izin" | "sakit" | "alpa"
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
      app_role: ["admin", "guru", "murid", "orang_tua"],
      status_hadir: ["hadir", "izin", "sakit", "alpa"],
    },
  },
} as const
