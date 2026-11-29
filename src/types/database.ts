export type AppRole = 'admin' | 'teacher';

export type UserRoleRow = {
  user_id: string;
  role: AppRole;
  created_at: string;
};

export type Profile = {
  id: string;
  user_id: string;
  full_name: string;
  specialty: string;
  institution: string;
  biography: string;
  academic_background: string;
  avatar_path: string | null;
  created_at: string;
  updated_at: string;
};

export type Project = {
  id: string;
  title: string;
  description: string;
  file_path: string;
  original_filename: string;
  file_size: number;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      user_roles: {
        Row: UserRoleRow;
        Insert: {
          user_id: string;
          role: AppRole;
          created_at?: string;
        };
        Update: {
          role?: AppRole;
        };
        Relationships: [];
      };
      profiles: {
        Row: Profile;
        Insert: {
          id?: string;
          user_id: string;
          full_name?: string;
          specialty?: string;
          institution?: string;
          biography?: string;
          academic_background?: string;
          avatar_path?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          specialty?: string;
          institution?: string;
          biography?: string;
          academic_background?: string;
          avatar_path?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      projects: {
        Row: Project;
        Insert: {
          id?: string;
          title: string;
          description?: string;
          file_path: string;
          original_filename: string;
          file_size: number;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          description?: string;
          file_path?: string;
          original_filename?: string;
          file_size?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_my_role: {
        Args: Record<PropertyKey, never>;
        Returns: AppRole | null;
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_authorized_user: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
    };
    Enums: {
      app_role: AppRole;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
