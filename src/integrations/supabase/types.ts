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
      admin_audit_logs: {
        Row: {
          action: string
          admin_user_id: string
          created_at: string
          details: Json | null
          id: string
          target_id: string | null
          target_table: string | null
        }
        Insert: {
          action: string
          admin_user_id: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_table?: string | null
        }
        Update: {
          action?: string
          admin_user_id?: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_table?: string | null
        }
        Relationships: []
      }
      exchange_rates: {
        Row: {
          active: boolean
          created_at: string
          fiat_currency: string
          id: string
          rate: number
          token: Database["public"]["Enums"]["token_symbol"]
        }
        Insert: {
          active?: boolean
          created_at?: string
          fiat_currency: string
          id?: string
          rate: number
          token: Database["public"]["Enums"]["token_symbol"]
        }
        Update: {
          active?: boolean
          created_at?: string
          fiat_currency?: string
          id?: string
          rate?: number
          token?: Database["public"]["Enums"]["token_symbol"]
        }
        Relationships: []
      }
      fiat_deposits: {
        Row: {
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          fiat_amount: number
          fiat_currency: string
          id: string
          method: Database["public"]["Enums"]["deposit_method"]
          notes: string | null
          reference_code: string
          status: Database["public"]["Enums"]["deposit_status"]
          token: Database["public"]["Enums"]["token_symbol"]
          token_amount: number
          user_id: string
        }
        Insert: {
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          fiat_amount: number
          fiat_currency?: string
          id?: string
          method?: Database["public"]["Enums"]["deposit_method"]
          notes?: string | null
          reference_code: string
          status?: Database["public"]["Enums"]["deposit_status"]
          token?: Database["public"]["Enums"]["token_symbol"]
          token_amount: number
          user_id: string
        }
        Update: {
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          fiat_amount?: number
          fiat_currency?: string
          id?: string
          method?: Database["public"]["Enums"]["deposit_method"]
          notes?: string | null
          reference_code?: string
          status?: Database["public"]["Enums"]["deposit_status"]
          token?: Database["public"]["Enums"]["token_symbol"]
          token_amount?: number
          user_id?: string
        }
        Relationships: []
      }
      merchants: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          business_name: string
          contact_email: string | null
          contact_phone: string | null
          country: Database["public"]["Enums"]["country_code"]
          created_at: string
          description: string | null
          id: string
          owner_user_id: string
          status: Database["public"]["Enums"]["merchant_status"]
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          business_name: string
          contact_email?: string | null
          contact_phone?: string | null
          country: Database["public"]["Enums"]["country_code"]
          created_at?: string
          description?: string | null
          id?: string
          owner_user_id: string
          status?: Database["public"]["Enums"]["merchant_status"]
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          business_name?: string
          contact_email?: string | null
          contact_phone?: string | null
          country?: Database["public"]["Enums"]["country_code"]
          created_at?: string
          description?: string | null
          id?: string
          owner_user_id?: string
          status?: Database["public"]["Enums"]["merchant_status"]
          updated_at?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string
          product_id: string
          quantity: number
          unit_price_cct: number
        }
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          product_id: string
          quantity: number
          unit_price_cct: number
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          product_id?: string
          quantity?: number
          unit_price_cct?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          customer_user_id: string
          id: string
          merchant_id: string
          status: Database["public"]["Enums"]["order_status"]
          total_cct: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_user_id: string
          id?: string
          merchant_id: string
          status?: Database["public"]["Enums"]["order_status"]
          total_cct: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_user_id?: string
          id?: string
          merchant_id?: string
          status?: Database["public"]["Enums"]["order_status"]
          total_cct?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          merchant_id: string
          price_cct: number
          title: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          merchant_id: string
          price_cct: number
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          merchant_id?: string
          price_cct?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          country: Database["public"]["Enums"]["country_code"]
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          country?: Database["public"]["Enums"]["country_code"]
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          country?: Database["public"]["Enums"]["country_code"]
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      token_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          memo: string | null
          related_deposit_id: string | null
          related_order_id: string | null
          token: Database["public"]["Enums"]["token_symbol"]
          tx_type: Database["public"]["Enums"]["tx_type"]
          wallet_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          memo?: string | null
          related_deposit_id?: string | null
          related_order_id?: string | null
          token: Database["public"]["Enums"]["token_symbol"]
          tx_type: Database["public"]["Enums"]["tx_type"]
          wallet_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          memo?: string | null
          related_deposit_id?: string | null
          related_order_id?: string | null
          token?: Database["public"]["Enums"]["token_symbol"]
          tx_type?: Database["public"]["Enums"]["tx_type"]
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "token_transactions_related_deposit_id_fkey"
            columns: ["related_deposit_id"]
            isOneToOne: false
            referencedRelation: "fiat_deposits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "token_transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      wallet_balances: {
        Row: {
          balance: number
          id: string
          token: Database["public"]["Enums"]["token_symbol"]
          updated_at: string
          wallet_id: string
        }
        Insert: {
          balance?: number
          id?: string
          token: Database["public"]["Enums"]["token_symbol"]
          updated_at?: string
          wallet_id: string
        }
        Update: {
          balance?: number
          id?: string
          token?: Database["public"]["Enums"]["token_symbol"]
          updated_at?: string
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_balances_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      wallets: {
        Row: {
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      approve_merchant: { Args: { p_merchant_id: string }; Returns: undefined }
      confirm_deposit: { Args: { p_deposit_id: string }; Returns: undefined }
      grant_role: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"]
          p_user_id: string
        }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      purchase_product: {
        Args: { p_product_id: string; p_quantity?: number }
        Returns: string
      }
    }
    Enums: {
      app_role: "customer" | "merchant" | "admin"
      country_code: "CA" | "CU" | "US" | "OTHER"
      deposit_method: "interac" | "card" | "paypal" | "manual"
      deposit_status:
        | "pending"
        | "awaiting_payment"
        | "confirmed"
        | "rejected"
        | "cancelled"
      merchant_status: "pending" | "approved" | "suspended" | "rejected"
      order_status: "pending" | "paid" | "fulfilled" | "cancelled" | "refunded"
      token_symbol: "CCT" | "CCPT"
      tx_type:
        | "purchase_credit"
        | "marketplace_spend"
        | "refund"
        | "merchant_settlement"
        | "adjustment"
        | "conversion"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["customer", "merchant", "admin"],
      country_code: ["CA", "CU", "US", "OTHER"],
      deposit_method: ["interac", "card", "paypal", "manual"],
      deposit_status: [
        "pending",
        "awaiting_payment",
        "confirmed",
        "rejected",
        "cancelled",
      ],
      merchant_status: ["pending", "approved", "suspended", "rejected"],
      order_status: ["pending", "paid", "fulfilled", "cancelled", "refunded"],
      token_symbol: ["CCT", "CCPT"],
      tx_type: [
        "purchase_credit",
        "marketplace_spend",
        "refund",
        "merchant_settlement",
        "adjustment",
        "conversion",
      ],
    },
  },
} as const
