/**
 * Hand-written to match supabase/migrations/*.sql. Once a real Supabase
 * project exists, regenerate with:
 *   pnpm dlx supabase gen types typescript --project-id <id> > types/database.types.ts
 * and diff before committing -- this file must never drift from the schema.
 */

export type StaffRole = "owner" | "manager" | "host";

export type WaitlistStatus = "waiting" | "notified" | "seated" | "cancelled" | "no_show";

export type WaitlistEventType =
  "created" | "notified" | "seated" | "cancelled" | "no_show" | "updated";

export type SmsDirection = "outbound" | "inbound";

export type SmsStatus = "queued" | "sent" | "delivered" | "failed" | "undelivered";

export type SubscriptionStatus =
  "trialing" | "active" | "past_due" | "canceled" | "unpaid" | "incomplete";

export type TakeoutOrderStatus = "pending" | "preparing" | "ready" | "completed" | "cancelled";

export type PrepMode = "normal" | "busy" | "very_busy";

// Keyed "0".."6" (Sun-Sat) -- see 20260701000025_settings_and_branding.sql.
export type BusinessHours = Record<string, { open: string; close: string; closed: boolean }>;

export type SocialLinks = {
  website?: string;
  instagram?: string;
  facebook?: string;
};

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          timezone_default: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          timezone_default: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organizations"]["Insert"]>;
        Relationships: [];
      };
      locations: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          slug: string;
          address: string | null;
          phone: string | null;
          timezone: string;
          twilio_from_number: string | null;
          quoted_wait_settings: Record<string, unknown>;
          is_active: boolean;
          tax_rate_percent: number;
          prep_mode: PrepMode;
          default_prep_minutes: number;
          busy_prep_minutes: number;
          very_busy_prep_minutes: number;
          hero_image_url: string | null;
          logo_url: string | null;
          accent_color: string | null;
          tagline: string | null;
          about_text: string | null;
          business_hours: BusinessHours;
          social_links: SocialLinks;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          slug: string;
          address?: string | null;
          phone?: string | null;
          timezone: string;
          twilio_from_number?: string | null;
          quoted_wait_settings?: Record<string, unknown>;
          is_active?: boolean;
          tax_rate_percent?: number;
          prep_mode?: PrepMode;
          default_prep_minutes?: number;
          busy_prep_minutes?: number;
          very_busy_prep_minutes?: number;
          hero_image_url?: string | null;
          logo_url?: string | null;
          accent_color?: string | null;
          tagline?: string | null;
          about_text?: string | null;
          business_hours?: BusinessHours;
          social_links?: SocialLinks;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["locations"]["Insert"]>;
        Relationships: [];
      };
      staff_profiles: {
        Row: {
          id: string;
          full_name: string | null;
          phone: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          phone?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["staff_profiles"]["Insert"]>;
        Relationships: [];
      };
      staff_assignments: {
        Row: {
          id: string;
          user_id: string;
          organization_id: string;
          location_id: string | null;
          role: StaffRole;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          organization_id: string;
          location_id?: string | null;
          role: StaffRole;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["staff_assignments"]["Insert"]>;
        Relationships: [];
      };
      waitlist_entries: {
        Row: {
          id: string;
          location_id: string;
          guest_name: string;
          guest_phone: string;
          party_size: number;
          notes: string | null;
          status: WaitlistStatus;
          quoted_wait_minutes: number | null;
          sort_order: number;
          sms_consent: boolean;
          sms_consent_text: string | null;
          sms_consent_at: string | null;
          ticket_token: string;
          joined_at: string;
          notified_at: string | null;
          seated_at: string | null;
          cancelled_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          location_id: string;
          guest_name: string;
          guest_phone: string;
          party_size: number;
          notes?: string | null;
          status?: WaitlistStatus;
          quoted_wait_minutes?: number | null;
          sort_order?: number;
          sms_consent?: boolean;
          sms_consent_text?: string | null;
          sms_consent_at?: string | null;
          ticket_token?: string;
          joined_at?: string;
          notified_at?: string | null;
          seated_at?: string | null;
          cancelled_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["waitlist_entries"]["Insert"]>;
        Relationships: [];
      };
      waitlist_events: {
        Row: {
          id: string;
          waitlist_entry_id: string;
          event_type: WaitlistEventType;
          actor_id: string | null;
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          waitlist_entry_id: string;
          event_type: WaitlistEventType;
          actor_id?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["waitlist_events"]["Insert"]>;
        Relationships: [];
      };
      sms_messages: {
        Row: {
          id: string;
          waitlist_entry_id: string | null;
          takeout_order_id: string | null;
          location_id: string;
          direction: SmsDirection;
          twilio_sid: string | null;
          to_number: string;
          from_number: string;
          body: string;
          status: SmsStatus;
          error: string | null;
          created_at: string;
          retry_count: number;
          next_retry_at: string | null;
        };
        Insert: {
          id?: string;
          waitlist_entry_id?: string | null;
          takeout_order_id?: string | null;
          location_id: string;
          direction: SmsDirection;
          twilio_sid?: string | null;
          to_number: string;
          from_number: string;
          body: string;
          status?: SmsStatus;
          error?: string | null;
          created_at?: string;
          retry_count?: number;
          next_retry_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["sms_messages"]["Insert"]>;
        Relationships: [];
      };
      sms_opt_outs: {
        Row: {
          id: string;
          location_id: string;
          phone_number: string;
          opted_out_at: string;
        };
        Insert: {
          id?: string;
          location_id: string;
          phone_number: string;
          opted_out_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["sms_opt_outs"]["Insert"]>;
        Relationships: [];
      };
      plans: {
        Row: {
          id: string;
          name: string;
          stripe_product_id: string;
          stripe_price_id: string;
          max_locations: number | null;
          price_monthly_cents: number;
          currency: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id: string;
          name: string;
          stripe_product_id: string;
          stripe_price_id: string;
          max_locations?: number | null;
          price_monthly_cents: number;
          currency?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["plans"]["Insert"]>;
        Relationships: [];
      };
      subscriptions: {
        Row: {
          id: string;
          organization_id: string;
          plan_id: string | null;
          stripe_customer_id: string;
          stripe_subscription_id: string | null;
          status: SubscriptionStatus;
          current_period_end: string | null;
          cancel_at_period_end: boolean;
          trial_end: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          plan_id?: string | null;
          stripe_customer_id: string;
          stripe_subscription_id?: string | null;
          status?: SubscriptionStatus;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
          trial_end?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["subscriptions"]["Insert"]>;
        Relationships: [];
      };
      menu_categories: {
        Row: {
          id: string;
          location_id: string;
          name: string;
          slug: string;
          description: string | null;
          hero_image_url: string | null;
          sort_order: number;
          is_active: boolean;
          available_days: number[];
          available_start_time: string | null;
          available_end_time: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          location_id: string;
          name: string;
          slug: string;
          description?: string | null;
          hero_image_url?: string | null;
          sort_order?: number;
          is_active?: boolean;
          available_days?: number[];
          available_start_time?: string | null;
          available_end_time?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["menu_categories"]["Insert"]>;
        Relationships: [];
      };
      menu_items: {
        Row: {
          id: string;
          category_id: string;
          name: string;
          description: string | null;
          price_cents: number;
          calorie_min: number | null;
          calorie_max: number | null;
          is_vegetarian: boolean;
          is_gluten_friendly: boolean;
          image_url: string | null;
          is_sold_out: boolean;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id: string;
          name: string;
          description?: string | null;
          price_cents: number;
          calorie_min?: number | null;
          calorie_max?: number | null;
          is_vegetarian?: boolean;
          is_gluten_friendly?: boolean;
          image_url?: string | null;
          is_sold_out?: boolean;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["menu_items"]["Insert"]>;
        Relationships: [];
      };
      menu_item_ingredients: {
        Row: {
          id: string;
          menu_item_id: string;
          label: string;
          sort_order: number;
        };
        Insert: {
          id?: string;
          menu_item_id: string;
          label: string;
          sort_order?: number;
        };
        Update: Partial<Database["public"]["Tables"]["menu_item_ingredients"]["Insert"]>;
        Relationships: [];
      };
      takeout_orders: {
        Row: {
          id: string;
          location_id: string;
          guest_name: string;
          guest_phone: string;
          status: TakeoutOrderStatus;
          subtotal_cents: number;
          tax_cents: number;
          tip_cents: number;
          total_cents: number;
          prep_minutes_quoted: number;
          sms_consent: boolean;
          sms_consent_text: string | null;
          sms_consent_at: string | null;
          notes: string | null;
          ticket_token: string;
          placed_at: string;
          ready_at: string | null;
          completed_at: string | null;
          cancelled_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          location_id: string;
          guest_name: string;
          guest_phone: string;
          status?: TakeoutOrderStatus;
          subtotal_cents: number;
          tax_cents?: number;
          tip_cents?: number;
          total_cents: number;
          prep_minutes_quoted: number;
          sms_consent?: boolean;
          sms_consent_text?: string | null;
          sms_consent_at?: string | null;
          notes?: string | null;
          ticket_token?: string;
          placed_at?: string;
          ready_at?: string | null;
          completed_at?: string | null;
          cancelled_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["takeout_orders"]["Insert"]>;
        Relationships: [];
      };
      takeout_order_items: {
        Row: {
          id: string;
          order_id: string;
          menu_item_id: string | null;
          item_name: string;
          unit_price_cents: number;
          quantity: number;
          removed_ingredient_labels: string[];
          special_note: string | null;
        };
        Insert: {
          id?: string;
          order_id: string;
          menu_item_id?: string | null;
          item_name: string;
          unit_price_cents: number;
          quantity: number;
          removed_ingredient_labels?: string[];
          special_note?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["takeout_order_items"]["Insert"]>;
        Relationships: [];
      };
      customers: {
        Row: {
          id: string;
          location_id: string;
          phone: string;
          notes: string | null;
          is_vip: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          location_id: string;
          phone: string;
          notes?: string | null;
          is_vip?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["customers"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      bootstrap_organization: {
        Args: {
          p_owner_id: string;
          p_org_name: string;
          p_org_slug: string;
          p_location_name: string;
          p_location_slug: string;
          p_location_timezone: string;
        };
        Returns: { organization_id: string; location_id: string }[];
      };
      get_waitlist_status: {
        Args: { status_token: string };
        Returns: {
          guest_name: string;
          party_size: number;
          status: WaitlistStatus;
          quoted_wait_minutes: number | null;
          joined_at: string;
          queue_position: number;
        }[];
      };
      get_takeout_order_status: {
        Args: { status_token: string };
        Returns: {
          guest_name: string;
          status: TakeoutOrderStatus;
          subtotal_cents: number;
          tax_cents: number;
          tip_cents: number;
          total_cents: number;
          prep_minutes_quoted: number;
          placed_at: string;
          items: { itemName: string; quantity: number; unitPriceCents: number }[];
        }[];
      };
      get_sales_daily_summary: {
        Args: {
          p_location_id: string;
          p_start_date: string;
          p_end_date: string;
          p_timezone: string;
        };
        Returns: {
          day: string;
          order_count: number;
          cancelled_count: number;
          gross_revenue_cents: number;
          tax_cents: number;
          tip_cents: number;
        }[];
      };
      get_sales_top_items: {
        Args: {
          p_location_id: string;
          p_start_date: string;
          p_end_date: string;
          p_timezone: string;
          p_limit?: number;
        };
        Returns: { item_name: string; quantity_sold: number; revenue_cents: number }[];
      };
      get_sales_hourly_breakdown: {
        Args: {
          p_location_id: string;
          p_start_date: string;
          p_end_date: string;
          p_timezone: string;
        };
        Returns: { hour_of_day: number; order_count: number; revenue_cents: number }[];
      };
      get_org_sales_summary: {
        Args: {
          p_organization_id: string;
          p_start_date: string;
          p_end_date: string;
          p_timezone: string;
        };
        Returns: { gross_revenue_cents: number; order_count: number }[];
      };
      get_customer_directory: {
        Args: { p_location_id: string };
        Returns: {
          phone: string;
          name: string;
          visit_count: number;
          order_count: number;
          total_spent_cents: number;
          last_seen_at: string;
          notes: string | null;
          is_vip: boolean;
        }[];
      };
      get_customer_history: {
        Args: { p_location_id: string; p_phone: string };
        Returns: {
          kind: "waitlist" | "order";
          occurred_at: string;
          summary: string;
          detail_id: string;
        }[];
      };
    };
    Enums: {
      staff_role: StaffRole;
      waitlist_status: WaitlistStatus;
      waitlist_event_type: WaitlistEventType;
      sms_direction: SmsDirection;
      sms_status: SmsStatus;
      subscription_status: SubscriptionStatus;
      takeout_order_status: TakeoutOrderStatus;
    };
  };
}
