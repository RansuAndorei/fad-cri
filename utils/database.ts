export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5";
  };
  public: {
    Tables: {
      appointment_completion_table: {
        Row: {
          appointment_completion_appointment_id: string;
          appointment_completion_date_created: string;
          appointment_completion_id: string;
          appointment_completion_image_attachment_id: string | null;
          appointment_completion_price: number;
        };
        Insert: {
          appointment_completion_appointment_id: string;
          appointment_completion_date_created?: string;
          appointment_completion_id?: string;
          appointment_completion_image_attachment_id?: string | null;
          appointment_completion_price: number;
        };
        Update: {
          appointment_completion_appointment_id?: string;
          appointment_completion_date_created?: string;
          appointment_completion_id?: string;
          appointment_completion_image_attachment_id?: string | null;
          appointment_completion_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "appointment_completion_table_appointment_completion_appoin_fkey";
            columns: ["appointment_completion_appointment_id"];
            isOneToOne: true;
            referencedRelation: "appointment_table";
            referencedColumns: ["appointment_id"];
          },
          {
            foreignKeyName: "appointment_completion_table_appointment_completion_image__fkey";
            columns: ["appointment_completion_image_attachment_id"];
            isOneToOne: false;
            referencedRelation: "attachment_table";
            referencedColumns: ["attachment_id"];
          },
        ];
      };
      appointment_detail_table: {
        Row: {
          appointment_detail_appointment_id: string;
          appointment_detail_id: string;
          appointment_detail_inspo_attachment_id: string | null;
          appointment_detail_is_removal_done_by_fad_cri: boolean;
          appointment_detail_is_with_reconstruction: boolean;
          appointment_detail_is_with_removal: boolean;
          appointment_detail_type: string;
        };
        Insert: {
          appointment_detail_appointment_id: string;
          appointment_detail_id?: string;
          appointment_detail_inspo_attachment_id?: string | null;
          appointment_detail_is_removal_done_by_fad_cri?: boolean;
          appointment_detail_is_with_reconstruction: boolean;
          appointment_detail_is_with_removal: boolean;
          appointment_detail_type: string;
        };
        Update: {
          appointment_detail_appointment_id?: string;
          appointment_detail_id?: string;
          appointment_detail_inspo_attachment_id?: string | null;
          appointment_detail_is_removal_done_by_fad_cri?: boolean;
          appointment_detail_is_with_reconstruction?: boolean;
          appointment_detail_is_with_removal?: boolean;
          appointment_detail_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "appointment_detail_table_appointment_detail_appointment_id_fkey";
            columns: ["appointment_detail_appointment_id"];
            isOneToOne: true;
            referencedRelation: "appointment_table";
            referencedColumns: ["appointment_id"];
          },
          {
            foreignKeyName: "appointment_detail_table_appointment_detail_inspo_attachme_fkey";
            columns: ["appointment_detail_inspo_attachment_id"];
            isOneToOne: false;
            referencedRelation: "attachment_table";
            referencedColumns: ["attachment_id"];
          },
        ];
      };
      appointment_table: {
        Row: {
          appointment_date_created: string;
          appointment_date_updated: string | null;
          appointment_id: string;
          appointment_is_disabled: boolean;
          appointment_is_rescheduled: boolean;
          appointment_schedule: string;
          appointment_schedule_note: string | null;
          appointment_status: Database["public"]["Enums"]["appointment_status"];
          appointment_user_id: string;
        };
        Insert: {
          appointment_date_created?: string;
          appointment_date_updated?: string | null;
          appointment_id?: string;
          appointment_is_disabled?: boolean;
          appointment_is_rescheduled?: boolean;
          appointment_schedule: string;
          appointment_schedule_note?: string | null;
          appointment_status?: Database["public"]["Enums"]["appointment_status"];
          appointment_user_id: string;
        };
        Update: {
          appointment_date_created?: string;
          appointment_date_updated?: string | null;
          appointment_id?: string;
          appointment_is_disabled?: boolean;
          appointment_is_rescheduled?: boolean;
          appointment_schedule?: string;
          appointment_schedule_note?: string | null;
          appointment_status?: Database["public"]["Enums"]["appointment_status"];
          appointment_user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "appointment_table_appointment_user_id_fkey";
            columns: ["appointment_user_id"];
            isOneToOne: false;
            referencedRelation: "user_table";
            referencedColumns: ["user_id"];
          },
        ];
      };
      attachment_table: {
        Row: {
          attachment_bucket: string;
          attachment_date_created: string;
          attachment_id: string;
          attachment_is_disabled: boolean;
          attachment_mime_type: string | null;
          attachment_name: string;
          attachment_path: string;
          attachment_size: number | null;
        };
        Insert: {
          attachment_bucket: string;
          attachment_date_created?: string;
          attachment_id?: string;
          attachment_is_disabled?: boolean;
          attachment_mime_type?: string | null;
          attachment_name: string;
          attachment_path: string;
          attachment_size?: number | null;
        };
        Update: {
          attachment_bucket?: string;
          attachment_date_created?: string;
          attachment_id?: string;
          attachment_is_disabled?: boolean;
          attachment_mime_type?: string | null;
          attachment_name?: string;
          attachment_path?: string;
          attachment_size?: number | null;
        };
        Relationships: [];
      };
      banned_user_table: {
        Row: {
          banned_user_banned_by_user_id: string;
          banned_user_date_created: string;
          banned_user_id: string;
          banned_user_is_active: boolean;
          banned_user_reason: string;
          banned_user_unbanned_at: string | null;
          banned_user_unbanned_by_user_id: string | null;
          banned_user_user_id: string;
        };
        Insert: {
          banned_user_banned_by_user_id: string;
          banned_user_date_created?: string;
          banned_user_id?: string;
          banned_user_is_active?: boolean;
          banned_user_reason: string;
          banned_user_unbanned_at?: string | null;
          banned_user_unbanned_by_user_id?: string | null;
          banned_user_user_id: string;
        };
        Update: {
          banned_user_banned_by_user_id?: string;
          banned_user_date_created?: string;
          banned_user_id?: string;
          banned_user_is_active?: boolean;
          banned_user_reason?: string;
          banned_user_unbanned_at?: string | null;
          banned_user_unbanned_by_user_id?: string | null;
          banned_user_user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "banned_user_table_banned_user_banned_by_user_id_fkey";
            columns: ["banned_user_banned_by_user_id"];
            isOneToOne: false;
            referencedRelation: "user_table";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "banned_user_table_banned_user_unbanned_by_user_id_fkey";
            columns: ["banned_user_unbanned_by_user_id"];
            isOneToOne: false;
            referencedRelation: "user_table";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "banned_user_table_banned_user_user_id_fkey";
            columns: ["banned_user_user_id"];
            isOneToOne: false;
            referencedRelation: "user_table";
            referencedColumns: ["user_id"];
          },
        ];
      };
      blocked_schedule_table: {
        Row: {
          blocked_schedule_date: string;
          blocked_schedule_date_created: string;
          blocked_schedule_id: string;
          blocked_schedule_time: string | null;
        };
        Insert: {
          blocked_schedule_date: string;
          blocked_schedule_date_created?: string;
          blocked_schedule_id?: string;
          blocked_schedule_time?: string | null;
        };
        Update: {
          blocked_schedule_date?: string;
          blocked_schedule_date_created?: string;
          blocked_schedule_id?: string;
          blocked_schedule_time?: string | null;
        };
        Relationships: [];
      };
      email_resend_table: {
        Row: {
          email_resend_date_created: string;
          email_resend_email: string;
          email_resend_id: string;
        };
        Insert: {
          email_resend_date_created?: string;
          email_resend_email: string;
          email_resend_id?: string;
        };
        Update: {
          email_resend_date_created?: string;
          email_resend_email?: string;
          email_resend_id?: string;
        };
        Relationships: [];
      };
      error_table: {
        Row: {
          error_date_created: string;
          error_function: string;
          error_id: string;
          error_message: string;
          error_url: string;
          error_user_email: string | null;
          error_user_id: string | null;
        };
        Insert: {
          error_date_created?: string;
          error_function: string;
          error_id?: string;
          error_message: string;
          error_url: string;
          error_user_email?: string | null;
          error_user_id?: string | null;
        };
        Update: {
          error_date_created?: string;
          error_function?: string;
          error_id?: string;
          error_message?: string;
          error_url?: string;
          error_user_email?: string | null;
          error_user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "error_table_error_user_id_fkey";
            columns: ["error_user_id"];
            isOneToOne: false;
            referencedRelation: "user_table";
            referencedColumns: ["user_id"];
          },
        ];
      };
      faq_table: {
        Row: {
          faq_answer: string;
          faq_category: Database["public"]["Enums"]["faq_category"];
          faq_date_created: string;
          faq_id: string;
          faq_order: number;
          faq_question: string;
        };
        Insert: {
          faq_answer: string;
          faq_category: Database["public"]["Enums"]["faq_category"];
          faq_date_created?: string;
          faq_id?: string;
          faq_order: number;
          faq_question: string;
        };
        Update: {
          faq_answer?: string;
          faq_category?: Database["public"]["Enums"]["faq_category"];
          faq_date_created?: string;
          faq_id?: string;
          faq_order?: number;
          faq_question?: string;
        };
        Relationships: [];
      };
      payment_table: {
        Row: {
          payment_amount: number;
          payment_appointment_id: string;
          payment_checkout_id: string | null;
          payment_checkout_url: string | null;
          payment_currency: string;
          payment_date_created: string;
          payment_date_paid: string | null;
          payment_date_updated: string;
          payment_description: string | null;
          payment_external_id: string | null;
          payment_failure_code: string | null;
          payment_failure_message: string | null;
          payment_id: string;
          payment_intent_id: string | null;
          payment_method: string;
          payment_status: Database["public"]["Enums"]["payment_status"];
        };
        Insert: {
          payment_amount: number;
          payment_appointment_id: string;
          payment_checkout_id?: string | null;
          payment_checkout_url?: string | null;
          payment_currency?: string;
          payment_date_created?: string;
          payment_date_paid?: string | null;
          payment_date_updated?: string;
          payment_description?: string | null;
          payment_external_id?: string | null;
          payment_failure_code?: string | null;
          payment_failure_message?: string | null;
          payment_id?: string;
          payment_intent_id?: string | null;
          payment_method: string;
          payment_status: Database["public"]["Enums"]["payment_status"];
        };
        Update: {
          payment_amount?: number;
          payment_appointment_id?: string;
          payment_checkout_id?: string | null;
          payment_checkout_url?: string | null;
          payment_currency?: string;
          payment_date_created?: string;
          payment_date_paid?: string | null;
          payment_date_updated?: string;
          payment_description?: string | null;
          payment_external_id?: string | null;
          payment_failure_code?: string | null;
          payment_failure_message?: string | null;
          payment_id?: string;
          payment_intent_id?: string | null;
          payment_method?: string;
          payment_status?: Database["public"]["Enums"]["payment_status"];
        };
        Relationships: [
          {
            foreignKeyName: "payment_table_payment_appointment_id_fkey";
            columns: ["payment_appointment_id"];
            isOneToOne: false;
            referencedRelation: "appointment_table";
            referencedColumns: ["appointment_id"];
          },
        ];
      };
      reminder_table: {
        Row: {
          reminder_date_created: string;
          reminder_id: string;
          reminder_order: number;
          reminder_value: string;
        };
        Insert: {
          reminder_date_created?: string;
          reminder_id?: string;
          reminder_order: number;
          reminder_value: string;
        };
        Update: {
          reminder_date_created?: string;
          reminder_id?: string;
          reminder_order?: number;
          reminder_value?: string;
        };
        Relationships: [];
      };
      schedule_slot_table: {
        Row: {
          schedule_slot_day: Database["public"]["Enums"]["day"];
          schedule_slot_id: string;
          schedule_slot_note: string | null;
          schedule_slot_time: string;
        };
        Insert: {
          schedule_slot_day: Database["public"]["Enums"]["day"];
          schedule_slot_id?: string;
          schedule_slot_note?: string | null;
          schedule_slot_time: string;
        };
        Update: {
          schedule_slot_day?: Database["public"]["Enums"]["day"];
          schedule_slot_id?: string;
          schedule_slot_note?: string | null;
          schedule_slot_time?: string;
        };
        Relationships: [];
      };
      service_type_table: {
        Row: {
          service_type_benefits: string[];
          service_type_date_created: string;
          service_type_date_updated: string | null;
          service_type_description: string;
          service_type_features: string[];
          service_type_id: string;
          service_type_ideal_for_description: string;
          service_type_is_active: boolean;
          service_type_is_disabled: boolean;
          service_type_label: string;
          service_type_maximum_price: number;
          service_type_maximum_time_minutes: number;
          service_type_minimum_price: number;
          service_type_minimum_time_minutes: number;
          service_type_subtext: string;
        };
        Insert: {
          service_type_benefits: string[];
          service_type_date_created?: string;
          service_type_date_updated?: string | null;
          service_type_description: string;
          service_type_features: string[];
          service_type_id?: string;
          service_type_ideal_for_description: string;
          service_type_is_active?: boolean;
          service_type_is_disabled?: boolean;
          service_type_label: string;
          service_type_maximum_price: number;
          service_type_maximum_time_minutes: number;
          service_type_minimum_price: number;
          service_type_minimum_time_minutes: number;
          service_type_subtext: string;
        };
        Update: {
          service_type_benefits?: string[];
          service_type_date_created?: string;
          service_type_date_updated?: string | null;
          service_type_description?: string;
          service_type_features?: string[];
          service_type_id?: string;
          service_type_ideal_for_description?: string;
          service_type_is_active?: boolean;
          service_type_is_disabled?: boolean;
          service_type_label?: string;
          service_type_maximum_price?: number;
          service_type_maximum_time_minutes?: number;
          service_type_minimum_price?: number;
          service_type_minimum_time_minutes?: number;
          service_type_subtext?: string;
        };
        Relationships: [];
      };
      system_setting_table: {
        Row: {
          system_setting_date_created: string;
          system_setting_date_updated: string | null;
          system_setting_id: string;
          system_setting_key: Database["public"]["Enums"]["settings"];
          system_setting_value: string;
        };
        Insert: {
          system_setting_date_created?: string;
          system_setting_date_updated?: string | null;
          system_setting_id?: string;
          system_setting_key: Database["public"]["Enums"]["settings"];
          system_setting_value: string;
        };
        Update: {
          system_setting_date_created?: string;
          system_setting_date_updated?: string | null;
          system_setting_id?: string;
          system_setting_key?: Database["public"]["Enums"]["settings"];
          system_setting_value?: string;
        };
        Relationships: [];
      };
      user_table: {
        Row: {
          user_avatar: string | null;
          user_birth_date: string;
          user_date_created: string;
          user_email: string;
          user_first_name: string;
          user_gender: Database["public"]["Enums"]["gender"];
          user_id: string;
          user_is_disabled: boolean;
          user_last_name: string;
          user_phone_number: string;
          user_role: Database["public"]["Enums"]["user_role"];
        };
        Insert: {
          user_avatar?: string | null;
          user_birth_date: string;
          user_date_created?: string;
          user_email: string;
          user_first_name: string;
          user_gender: Database["public"]["Enums"]["gender"];
          user_id?: string;
          user_is_disabled?: boolean;
          user_last_name: string;
          user_phone_number: string;
          user_role?: Database["public"]["Enums"]["user_role"];
        };
        Update: {
          user_avatar?: string | null;
          user_birth_date?: string;
          user_date_created?: string;
          user_email?: string;
          user_first_name?: string;
          user_gender?: Database["public"]["Enums"]["gender"];
          user_id?: string;
          user_is_disabled?: boolean;
          user_last_name?: string;
          user_phone_number?: string;
          user_role?: Database["public"]["Enums"]["user_role"];
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      cancel_appointment_schedule: {
        Args: { input_data: Json };
        Returns: undefined;
      };
      complete_schedule: { Args: { input_data: Json }; Returns: undefined };
      fetch_appointment_list: { Args: { input_data: Json }; Returns: Json };
      fetch_schedule_slot_time_range_per_day: { Args: never; Returns: Json };
      get_appointment: { Args: { input_data: Json }; Returns: Json };
      get_appointment_by_admin: { Args: { input_data: Json }; Returns: Json };
      get_appointment_status_count: {
        Args: { input_data: Json };
        Returns: Json;
      };
      get_appointment_status_monthly_count: {
        Args: { input_data: Json };
        Returns: Json;
      };
      get_appointment_total_count: {
        Args: { input_data: Json };
        Returns: number;
      };
      get_banned_users: { Args: { input_data: Json }; Returns: Json };
      get_dashboard_client_list: { Args: { input_data: Json }; Returns: Json };
      get_dashboard_type_list: { Args: { input_data: Json }; Returns: Json };
      get_email_resend_timer: { Args: { input_data: Json }; Returns: number };
      get_schedule: { Args: { input_data: Json }; Returns: Json };
      get_server_time: { Args: never; Returns: string };
      get_unbanned_users: { Args: never; Returns: Json };
      insert_appointment: { Args: { input_data: Json }; Returns: string };
      is_admin: { Args: never; Returns: boolean };
      update_appointment_payment: { Args: { input_data: Json }; Returns: Json };
      update_system_settings: {
        Args: { input_data: Json };
        Returns: {
          system_setting_date_created: string;
          system_setting_date_updated: string | null;
          system_setting_id: string;
          system_setting_key: Database["public"]["Enums"]["settings"];
          system_setting_value: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "system_setting_table";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      upsert_faqs: { Args: { input_data: Json }; Returns: undefined };
      upsert_reminders: { Args: { input_data: Json }; Returns: undefined };
      upsert_schedule_slot: { Args: { input_data: Json }; Returns: undefined };
    };
    Enums: {
      appointment_status: "PENDING" | "SCHEDULED" | "COMPLETED" | "CANCELLED";
      day: "SUNDAY" | "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY";
      faq_category:
        | "GENERAL_INFORMATION"
        | "BOOKING_AND_APPOINTMENTS"
        | "PRICING_AND_PAYMENT"
        | "SERVICES_AND_NAIL_CARE"
        | "HEALTH_AND_SAFETY"
        | "CONTACT_AND_SUPPORT";
      gender: "MALE" | "FEMALE" | "OTHER";
      payment_status: "PENDING" | "PAID" | "FAILED" | "CANCELLED";
      settings:
        | "BOOKING_FEE"
        | "MAX_SCHEDULE_DATE_MONTH"
        | "LATE_FEE_1"
        | "LATE_FEE_2"
        | "LATE_FEE_3"
        | "LATE_FEE_4"
        | "SPECIFIC_ADDRESS"
        | "PIN_LOCATION"
        | "CONTACT_NUMBER"
        | "EMAIL";
      user_role: "ADMIN" | "MEMBER";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      appointment_status: ["PENDING", "SCHEDULED", "COMPLETED", "CANCELLED"],
      day: ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"],
      faq_category: [
        "GENERAL_INFORMATION",
        "BOOKING_AND_APPOINTMENTS",
        "PRICING_AND_PAYMENT",
        "SERVICES_AND_NAIL_CARE",
        "HEALTH_AND_SAFETY",
        "CONTACT_AND_SUPPORT",
      ],
      gender: ["MALE", "FEMALE", "OTHER"],
      payment_status: ["PENDING", "PAID", "FAILED", "CANCELLED"],
      settings: [
        "BOOKING_FEE",
        "MAX_SCHEDULE_DATE_MONTH",
        "LATE_FEE_1",
        "LATE_FEE_2",
        "LATE_FEE_3",
        "LATE_FEE_4",
        "SPECIFIC_ADDRESS",
        "PIN_LOCATION",
        "CONTACT_NUMBER",
        "EMAIL",
      ],
      user_role: ["ADMIN", "MEMBER"],
    },
  },
} as const;
