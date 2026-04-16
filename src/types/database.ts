/**
 * Supabase Postgres types (snake_case columns).
 * Use with: createClient<Database>(...)
 */

export type OrgRole = "owner" | "admin" | "member";

export type RenewalType = "auto_renew" | "manual_renew" | "expiry_only";

export type RenewalStatus =
  | "active"
  | "due_soon"
  | "overdue"
  | "completed"
  | "archived";

export type ReminderChannel = "email";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type PmRiskBucket = "revenue" | "compliance" | "operational";

export type RenewalItemRow = {
  id: string;
  organization_id: string;
  title: string;
  vendor_or_provider: string | null;
  category_id: string | null;
  renewal_type: RenewalType;
  start_date: string | null;
  renewal_date: string | null;
  expiry_date: string | null;
  cost: string | null;
  currency: string;
  status: RenewalStatus;
  notes: string | null;
  attachment_url: string | null;
  owner_user_id: string | null;
  created_by_user_id: string | null;
  pm_risk_bucket: PmRiskBucket | null;
  created_at: string;
  updated_at: string;
};

export type RenewalItemWithDeadlineRow = RenewalItemRow & {
  next_deadline: string | null;
};

export type OrgDashboardStatsRow = {
  organization_id: string;
  renewals_upcoming_30d: number;
  renewals_overdue: number;
  renewals_completed_last_30d: number;
};

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          stripe_price_id: string | null;
          plan_key: string | null;
          subscription_status: string | null;
          subscription_current_period_end: string | null;
          trial_ends_at: string | null;
          business_type: string | null;
          team_size: string | null;
          onboarding_completed_at: string | null;
          reminder_timezone: string;
          reminder_include_same_day: boolean;
          reminder_include_overdue: boolean;
          notification_email: string | null;
          pm_portfolio_type: string | null;
          pm_obligations: unknown | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          stripe_price_id?: string | null;
          plan_key?: string | null;
          subscription_status?: string | null;
          subscription_current_period_end?: string | null;
          trial_ends_at?: string | null;
          business_type?: string | null;
          team_size?: string | null;
          onboarding_completed_at?: string | null;
          reminder_timezone?: string;
          reminder_include_same_day?: boolean;
          reminder_include_overdue?: boolean;
          notification_email?: string | null;
          pm_portfolio_type?: string | null;
          pm_obligations?: unknown | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          stripe_price_id?: string | null;
          plan_key?: string | null;
          subscription_status?: string | null;
          subscription_current_period_end?: string | null;
          trial_ends_at?: string | null;
          business_type?: string | null;
          team_size?: string | null;
          onboarding_completed_at?: string | null;
          reminder_timezone?: string;
          reminder_include_same_day?: boolean;
          reminder_include_overdue?: boolean;
          notification_email?: string | null;
          pm_portfolio_type?: string | null;
          pm_obligations?: unknown | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      organization_members: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string;
          role: OrgRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          user_id: string;
          role?: OrgRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          user_id?: string;
          role?: OrgRole;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      renewal_categories: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          name?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      renewal_items: {
        Row: RenewalItemRow;
        Insert: {
          id?: string;
          organization_id: string;
          title: string;
          vendor_or_provider?: string | null;
          category_id?: string | null;
          renewal_type?: RenewalType;
          start_date?: string | null;
          renewal_date?: string | null;
          expiry_date?: string | null;
          cost?: string | null;
          currency?: string;
          status?: RenewalStatus;
          notes?: string | null;
          attachment_url?: string | null;
          owner_user_id?: string | null;
          created_by_user_id?: string | null;
          pm_risk_bucket?: PmRiskBucket | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          title?: string;
          vendor_or_provider?: string | null;
          category_id?: string | null;
          renewal_type?: RenewalType;
          start_date?: string | null;
          renewal_date?: string | null;
          expiry_date?: string | null;
          cost?: string | null;
          currency?: string;
          status?: RenewalStatus;
          notes?: string | null;
          attachment_url?: string | null;
          owner_user_id?: string | null;
          created_by_user_id?: string | null;
          pm_risk_bucket?: PmRiskBucket | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      renewal_reminders: {
        Row: {
          id: string;
          organization_id: string;
          renewal_item_id: string;
          offset_days: number;
          channel: ReminderChannel;
          is_active: boolean;
          last_sent_at: string | null;
          last_sent_for_deadline: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          renewal_item_id: string;
          offset_days: number;
          channel?: ReminderChannel;
          is_active?: boolean;
          last_sent_at?: string | null;
          last_sent_for_deadline?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          renewal_item_id?: string;
          offset_days?: number;
          channel?: ReminderChannel;
          is_active?: boolean;
          last_sent_at?: string | null;
          last_sent_for_deadline?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      reminder_deliveries: {
        Row: {
          id: string;
          organization_id: string;
          renewal_item_id: string;
          renewal_reminder_id: string;
          anchor_deadline_date: string;
          recipient_email: string;
          resend_message_id: string | null;
          status: string;
          error_message: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          renewal_item_id: string;
          renewal_reminder_id: string;
          anchor_deadline_date: string;
          recipient_email: string;
          resend_message_id?: string | null;
          status?: string;
          error_message?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          renewal_item_id?: string;
          renewal_reminder_id?: string;
          anchor_deadline_date?: string;
          recipient_email?: string;
          resend_message_id?: string | null;
          status?: string;
          error_message?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      renewal_attachments: {
        Row: {
          id: string;
          organization_id: string;
          renewal_item_id: string;
          storage_path: string;
          file_name: string;
          content_type: string;
          file_size_bytes: number;
          created_by_user_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          renewal_item_id: string;
          storage_path: string;
          file_name: string;
          content_type: string;
          file_size_bytes: number;
          created_by_user_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          renewal_item_id?: string;
          storage_path?: string;
          file_name?: string;
          content_type?: string;
          file_size_bytes?: number;
          created_by_user_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      activity_logs: {
        Row: {
          id: string;
          organization_id: string;
          actor_user_id: string | null;
          entity_type: string;
          entity_id: string;
          action: string;
          metadata: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          actor_user_id?: string | null;
          entity_type: string;
          entity_id: string;
          action: string;
          metadata?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          actor_user_id?: string | null;
          entity_type?: string;
          entity_id?: string;
          action?: string;
          metadata?: Json | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      renewal_items_with_deadline: {
        Row: RenewalItemWithDeadlineRow;
        Relationships: [];
      };
      v_renewals_upcoming_30d: {
        Row: RenewalItemWithDeadlineRow;
        Relationships: [];
      };
      v_renewals_overdue: {
        Row: RenewalItemWithDeadlineRow;
        Relationships: [];
      };
      v_org_dashboard_stats: {
        Row: OrgDashboardStatsRow;
        Relationships: [];
      };
    };
    Functions: {
      user_organization_ids: {
        Args: Record<string, never>;
        Returns: string[];
      };
      user_has_org_access: {
        Args: { p_organization_id: string };
        Returns: boolean;
      };
      user_org_role: {
        Args: { p_organization_id: string };
        Returns: OrgRole | null;
      };
      user_has_any_org_role: {
        Args: { p_organization_id: string; p_roles: OrgRole[] };
        Returns: boolean;
      };
      renewal_next_deadline: {
        Args: {
          renewal_type: RenewalType;
          renewal_date: string | null;
          expiry_date: string | null;
        };
        Returns: string | null;
      };
    };
    Enums: {
      org_role: OrgRole;
      renewal_type: RenewalType;
      renewal_status: RenewalStatus;
      reminder_channel: ReminderChannel;
    };
  };
}

export type OrganizationRow = Database["public"]["Tables"]["organizations"]["Row"];
export type OrganizationMemberRow =
  Database["public"]["Tables"]["organization_members"]["Row"];
export type RenewalCategoryRow =
  Database["public"]["Tables"]["renewal_categories"]["Row"];
export type RenewalReminderRow =
  Database["public"]["Tables"]["renewal_reminders"]["Row"];
export type ReminderDeliveryRow =
  Database["public"]["Tables"]["reminder_deliveries"]["Row"];
export type ActivityLogRow = Database["public"]["Tables"]["activity_logs"]["Row"];
export type RenewalAttachmentRow =
  Database["public"]["Tables"]["renewal_attachments"]["Row"];
