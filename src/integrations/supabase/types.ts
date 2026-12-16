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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ai_credit_usage: {
        Row: {
          created_at: string
          credits: number
          id: string
          period: string
          request_key: string
          result: Json | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits: number
          id?: string
          period: string
          request_key: string
          result?: Json | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credits?: number
          id?: string
          period?: string
          request_key?: string
          result?: Json | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_gateway_blocks: {
        Row: {
          id: string
          message: string
          status: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id: string
          message: string
          status: number
          updated_at?: string
        }
        Update: {
          id?: string
          message?: string
          status?: number
          updated_at?: string
        }
        Relationships: []
      }
      ai_yoto_drafts: {
        Row: {
          chapters: NonNullable<Json>
          id: string
          source_public_id: string | null
          title: string
          updated_at: string
          user_id: string
          yoto_card_id: string | null
        }
        ComputedFields: never
        Insert: {
          chapters?: NonNullable<Json>
          id?: string
          source_public_id?: string | null
          title?: string
          updated_at?: string
          user_id: string
          yoto_card_id?: string | null
        }
        Update: {
          chapters?: NonNullable<Json>
          id?: string
          source_public_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          yoto_card_id?: string | null
        }
        Relationships: []
      }
      analytics_page_visits: {
        Row: {
          id: string
          page_path: string
          user_id: string
          visited_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          page_path: string
          user_id: string
          visited_at?: string
        }
        Update: {
          id?: string
          page_path?: string
          user_id?: string
          visited_at?: string
        }
        Relationships: []
      }
      announcement_dismissals: {
        Row: {
          dismissed_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          dismissed_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          dismissed_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcement_dismissals_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "news_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_accounts: {
        Row: {
          stripe_customer_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          stripe_customer_id: string
          user_id: string
        }
        Update: {
          stripe_customer_id?: string
          user_id?: string
        }
        Relationships: []
      }
      checkpoints: {
        Row: {
          audio_duration: number | null
          audio_name: string | null
          audio_path: string | null
          audio_size: number | null
          auto_advance: boolean
          auto_target: string | null
          created_at: string
          icon: string | null
          id: string
          is_checkpoint: boolean
          is_start: boolean
          left_action: string
          left_target: string | null
          loop_audio: boolean
          order_index: number
          pos_x: number
          pos_y: number
          project_id: string
          right_action: string
          right_target: string | null
          title: string
          updated_at: string
          user_id: string
          volume: number
          waypoints: NonNullable<Json>
          yoto_track: Json | null
        }
        ComputedFields: never
        Insert: {
          audio_duration?: number | null
          audio_name?: string | null
          audio_path?: string | null
          audio_size?: number | null
          auto_advance?: boolean
          auto_target?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_checkpoint?: boolean
          is_start?: boolean
          left_action?: string
          left_target?: string | null
          loop_audio?: boolean
          order_index?: number
          pos_x?: number
          pos_y?: number
          project_id: string
          right_action?: string
          right_target?: string | null
          title?: string
          updated_at?: string
          user_id: string
          volume?: number
          waypoints?: NonNullable<Json>
          yoto_track?: Json | null
        }
        Update: {
          audio_duration?: number | null
          audio_name?: string | null
          audio_path?: string | null
          audio_size?: number | null
          auto_advance?: boolean
          auto_target?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_checkpoint?: boolean
          is_start?: boolean
          left_action?: string
          left_target?: string | null
          loop_audio?: boolean
          order_index?: number
          pos_x?: number
          pos_y?: number
          project_id?: string
          right_action?: string
          right_target?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          volume?: number
          waypoints?: NonNullable<Json>
          yoto_track?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "checkpoints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "studio_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      community_comments: {
        Row: {
          author_avatar: string | null
          author_name: string
          body: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_avatar?: string | null
          author_name?: string
          body: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          author_avatar?: string | null
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "news_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      email_batches: {
        Row: {
          created_at: string
          id: string
          sender_email: string
          subject_template: string
          total_recipients: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          sender_email: string
          subject_template: string
          total_recipients?: number
        }
        Update: {
          created_at?: string
          id?: string
          sender_email?: string
          subject_template?: string
          total_recipients?: number
        }
        Relationships: []
      }
      families: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      family_invites: {
        Row: {
          accepted_at: string | null
          can_edit: boolean
          created_at: string
          email: string
          family_id: string
          id: string
          invited_by: string
          role: Database["public"]["Enums"]["family_role"]
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          can_edit?: boolean
          created_at?: string
          email: string
          family_id: string
          id?: string
          invited_by: string
          role?: Database["public"]["Enums"]["family_role"]
        }
        Update: {
          accepted_at?: string | null
          can_edit?: boolean
          created_at?: string
          email?: string
          family_id?: string
          id?: string
          invited_by?: string
          role?: Database["public"]["Enums"]["family_role"]
        }
        Relationships: [
          {
            foreignKeyName: "family_invites_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      family_members: {
        Row: {
          can_edit: boolean
          created_at: string
          display_name: string | null
          email: string | null
          family_id: string
          id: string
          role: Database["public"]["Enums"]["family_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          can_edit?: boolean
          created_at?: string
          display_name?: string | null
          email?: string | null
          family_id: string
          id?: string
          role?: Database["public"]["Enums"]["family_role"]
          user_id: string
        }
        Update: {
          can_edit?: boolean
          created_at?: string
          display_name?: string | null
          email?: string | null
          family_id?: string
          id?: string
          role?: Database["public"]["Enums"]["family_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_members_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      family_shared_playlists: {
        Row: {
          artwork: string | null
          can_edit: boolean
          card_id: string
          created_at: string
          family_id: string
          id: string
          shared_by: string
          title: string
        }
        ComputedFields: never
        Insert: {
          artwork?: string | null
          can_edit?: boolean
          card_id: string
          created_at?: string
          family_id: string
          id?: string
          shared_by: string
          title: string
        }
        Update: {
          artwork?: string | null
          can_edit?: boolean
          card_id?: string
          created_at?: string
          family_id?: string
          id?: string
          shared_by?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_shared_playlists_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          created_at: string
          id: string
          kind: string
          message: string
          page: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          message: string
          page?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          message?: string
          page?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      membership_grants: {
        Row: {
          created_at: string
          expires_at: string | null
          granted_by: string
          plan: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          granted_by: string
          plan: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          granted_by?: string
          plan?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      news_posts: {
        Row: {
          author_avatar: string | null
          author_id: string
          author_name: string
          body: string
          created_at: string
          id: string
          pinned: boolean
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          author_avatar?: string | null
          author_id?: string
          author_name?: string
          body: string
          created_at?: string
          id?: string
          pinned?: boolean
          status?: string
          title: string
        }
        Update: {
          author_avatar?: string | null
          author_id?: string
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          pinned?: boolean
          status?: string
          title?: string
        }
        Relationships: []
      }
      playback_bookmarks: {
        Row: {
          created_at: string
          id: string
          label: string
          state: NonNullable<Json>
          target: string
          target_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label?: string
          state: NonNullable<Json>
          target: string
          target_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          state?: NonNullable<Json>
          target?: string
          target_id?: string
          user_id?: string
        }
        Relationships: []
      }
      playback_checkpoints: {
        Row: {
          id: string
          state: NonNullable<Json>
          target: string
          target_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          state?: NonNullable<Json>
          target: string
          target_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          state?: NonNullable<Json>
          target?: string
          target_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      player_alarms: {
        Row: {
          created_at: string
          days: number[]
          device_id: string
          enabled: boolean
          id: string
          label: string
          sound_card_id: string | null
          sound_title: string | null
          sound_type: string
          time: string
          updated_at: string
          user_id: string
          volume: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days?: number[]
          device_id: string
          enabled?: boolean
          id?: string
          label?: string
          sound_card_id?: string | null
          sound_title?: string | null
          sound_type?: string
          time?: string
          updated_at?: string
          user_id: string
          volume?: number
        }
        Update: {
          created_at?: string
          days?: number[]
          device_id?: string
          enabled?: boolean
          id?: string
          label?: string
          sound_card_id?: string | null
          sound_title?: string | null
          sound_type?: string
          time?: string
          updated_at?: string
          user_id?: string
          volume?: number
        }
        Relationships: []
      }
      playlist_comments: {
        Row: {
          author_name: string
          body: string
          created_at: string
          id: string
          playlist_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          body: string
          created_at?: string
          id?: string
          playlist_id: string
          user_id: string
        }
        Update: {
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          playlist_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlist_comments_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "public_playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      public_playlists: {
        Row: {
          author: string
          chapters: NonNullable<Json>
          cover_url: string | null
          created_at: string
          description: string
          id: string
          is_public: boolean
          source: string
          source_url: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author?: string
          chapters?: NonNullable<Json>
          cover_url?: string | null
          created_at?: string
          description?: string
          id?: string
          is_public?: boolean
          source?: string
          source_url?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          author?: string
          chapters?: NonNullable<Json>
          cover_url?: string | null
          created_at?: string
          description?: string
          id?: string
          is_public?: boolean
          source?: string
          source_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sent_emails: {
        Row: {
          batch_id: string
          error_message: string | null
          first_opened_at: string | null
          gmail_message_id: string | null
          id: string
          last_opened_at: string | null
          open_count: number
          recipient_email: string
          recipient_label: string
          sent_at: string
          status: string
          subject: string
          tracking_token: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          error_message?: string | null
          first_opened_at?: string | null
          gmail_message_id?: string | null
          id?: string
          last_opened_at?: string | null
          open_count?: number
          recipient_email: string
          recipient_label?: string
          sent_at?: string
          status?: string
          subject: string
          tracking_token: string
        }
        Update: {
          batch_id?: string
          error_message?: string | null
          first_opened_at?: string | null
          gmail_message_id?: string | null
          id?: string
          last_opened_at?: string | null
          open_count?: number
          recipient_email?: string
          recipient_label?: string
          sent_at?: string
          status?: string
          subject?: string
          tracking_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "sent_emails_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "email_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_projects: {
        Row: {
          created_at: string
          description: string | null
          id: string
          title: string
          updated_at: string
          user_id: string
          yoto_card_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id: string
          yoto_card_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
          yoto_card_id?: string | null
        }
        Relationships: []
      }
      terms_acceptances: {
        Row: {
          accepted_at: string
          id: string
          terms_version: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          id?: string
          terms_version: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          accepted_at?: string
          id?: string
          terms_version?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      yoto_connections: {
        Row: {
          access_token_ciphertext: string
          created_at: string
          expires_at: string
          id: string
          refresh_token_ciphertext: string
          scope: string | null
          token_type: string | null
          updated_at: string
          user_id: string
          yoto_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_token_ciphertext: string
          created_at?: string
          expires_at: string
          id?: string
          refresh_token_ciphertext: string
          scope?: string | null
          token_type?: string | null
          updated_at?: string
          user_id: string
          yoto_user_id?: string | null
        }
        Update: {
          access_token_ciphertext?: string
          created_at?: string
          expires_at?: string
          id?: string
          refresh_token_ciphertext?: string
          scope?: string | null
          token_type?: string | null
          updated_at?: string
          user_id?: string
          yoto_user_id?: string | null
        }
        Relationships: []
      }
      yoto_oauth_states: {
        Row: {
          code_verifier: string
          created_at: string
          expires_at: string
          redirect_to: string | null
          state: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code_verifier: string
          created_at?: string
          expires_at?: string
          redirect_to?: string | null
          state: string
          user_id: string
        }
        Update: {
          code_verifier?: string
          created_at?: string
          expires_at?: string
          redirect_to?: string | null
          state?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      community_post_stats: {
        Row: {
          last_reply_at: string | null
          post_id: string | null
          reply_count: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "community_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "news_posts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      accept_terms: {
        Args: { p_terms_version: string; p_user_agent?: string }
        Returns: string
      }
      get_community_admin_ids: {
        Args: { author_ids: string[] }
        Returns: {
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_family_admin: {
        Args: { _family_id: string; _user_id: string }
        Returns: boolean
      }
      is_family_member: {
        Args: { _family_id: string; _user_id: string }
        Returns: boolean
      }
      record_email_open: { Args: { _token: string }; Returns: boolean }
      reserve_ai_credits: {
        Args: {
          p_allowance: number
          p_cost: number
          p_key: string
          p_period: string
          p_user: string
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "user"
      family_role: "admin" | "member"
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
      app_role: ["admin", "user"],
      family_role: ["admin", "member"],
    },
  },
} as const
