export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          avatar_url: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          avatar_url?: string | null;
          created_at?: string;
        };
        Update: {
          display_name?: string;
          avatar_url?: string | null;
        };
      };
      groups: {
        Row: {
          id: string;
          name: string;
          created_by: string;
          invite_code: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          created_by: string;
          invite_code?: string;
          created_at?: string;
        };
        Update: {
          name?: string;
        };
      };
      group_members: {
        Row: {
          group_id: string;
          user_id: string;
          role: "owner" | "member";
          is_active: boolean;
          joined_at: string;
        };
        Insert: {
          group_id: string;
          user_id: string;
          role?: "owner" | "member";
          is_active?: boolean;
          joined_at?: string;
        };
        Update: {
          role?: "owner" | "member";
          is_active?: boolean;
        };
      };
      member_monthly_availability: {
        Row: {
          group_id: string;
          user_id: string;
          year: number;
          month: number;
          status: "available" | "unavailable";
          updated_at: string;
        };
        Insert: {
          group_id: string;
          user_id: string;
          year: number;
          month: number;
          status: "available" | "unavailable";
          updated_at?: string;
        };
        Update: {
          status?: "available" | "unavailable";
          updated_at?: string;
        };
      };
      monthly_selections: {
        Row: {
          id: string;
          group_id: string;
          year: number;
          month: number;
          selected_user_id: string;
          selected_at: string;
          selection_source: "initial" | "replacement";
          replaced_user_id: string | null;
        };
        Insert: {
          id?: string;
          group_id: string;
          year: number;
          month: number;
          selected_user_id: string;
          selected_at?: string;
          selection_source?: "initial" | "replacement";
          replaced_user_id?: string | null;
        };
        Update: {
          selected_user_id?: string;
          selected_at?: string;
          selection_source?: "initial" | "replacement";
          replaced_user_id?: string | null;
        };
      };
      restaurants: {
        Row: {
          id: string;
          name: string;
          instagram_url: string | null;
          menu_url: string | null;
          location_name: string | null;
          address: string | null;
          latitude: number | null;
          longitude: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          instagram_url?: string | null;
          menu_url?: string | null;
          location_name?: string | null;
          address?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          created_at?: string;
        };
        Update: {
          name?: string;
          instagram_url?: string | null;
          menu_url?: string | null;
          location_name?: string | null;
          address?: string | null;
          latitude?: number | null;
          longitude?: number | null;
        };
      };
      restaurant_visits: {
        Row: {
          id: string;
          group_id: string;
          restaurant_id: string;
          chosen_by_user_id: string;
          year: number;
          month: number;
          visit_date: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          restaurant_id: string;
          chosen_by_user_id: string;
          year: number;
          month: number;
          visit_date?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          visit_date?: string | null;
          notes?: string | null;
        };
      };
      reviews: {
        Row: {
          id: string;
          visit_id: string;
          user_id: string;
          rating: number;
          comment: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          visit_id: string;
          user_id: string;
          rating: number;
          comment?: string | null;
          created_at?: string;
        };
        Update: {
          rating?: number;
          comment?: string | null;
        };
      };
    };
    Views: {
      yearly_restaurant_rankings: {
        Row: {
          group_id: string;
          year: number;
          restaurant_id: string;
          restaurant_name: string;
          avg_rating: number | null;
          reviews_count: number;
          visits_count: number;
        };
      };
    };
    Functions: {
      spin_monthly_selector: {
        Args: {
          p_group_id: string;
          p_year: number;
          p_month: number;
        };
        Returns: {
          id: string;
          group_id: string;
          year: number;
          month: number;
          selected_user_id: string;
          selected_at: string;
          selection_source: "initial" | "replacement";
          replaced_user_id: string | null;
        };
      };
      create_group_with_owner: {
        Args: {
          p_name: string;
        };
        Returns: string;
      };
      join_group_by_invite_code: {
        Args: {
          p_invite_code: string;
        };
        Returns: string;
      };
    };
  };
}
