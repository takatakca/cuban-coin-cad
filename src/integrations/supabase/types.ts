export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      admin_audit_logs: {
        Row: {
          action: string;
          admin_user_id: string;
          created_at: string;
          details: Json | null;
          id: string;
          target_id: string | null;
          target_table: string | null;
        };
        Insert: {
          action: string;
          admin_user_id: string;
          created_at?: string;
          details?: Json | null;
          id?: string;
          target_id?: string | null;
          target_table?: string | null;
        };
        Update: {
          action?: string;
          admin_user_id?: string;
          created_at?: string;
          details?: Json | null;
          id?: string;
          target_id?: string | null;
          target_table?: string | null;
        };
        Relationships: [];
      };
      app_settings: {
        Row: {
          key: string;
          updated_at: string;
          updated_by: string | null;
          value: Json;
        };
        Insert: {
          key: string;
          updated_at?: string;
          updated_by?: string | null;
          value: Json;
        };
        Update: {
          key?: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: Json;
        };
        Relationships: [];
      };
      compliance_flags: {
        Row: {
          created_at: string;
          created_by: string | null;
          description: string | null;
          flag_type: string;
          id: string;
          merchant_id: string | null;
          related_transaction_id: string | null;
          resolved_at: string | null;
          resolved_by: string | null;
          severity: Database["public"]["Enums"]["flag_severity"];
          status: Database["public"]["Enums"]["flag_status"];
          title: string;
          user_id: string | null;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          flag_type: string;
          id?: string;
          merchant_id?: string | null;
          related_transaction_id?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          severity?: Database["public"]["Enums"]["flag_severity"];
          status?: Database["public"]["Enums"]["flag_status"];
          title: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          flag_type?: string;
          id?: string;
          merchant_id?: string | null;
          related_transaction_id?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          severity?: Database["public"]["Enums"]["flag_severity"];
          status?: Database["public"]["Enums"]["flag_status"];
          title?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "compliance_flags_merchant_id_fkey";
            columns: ["merchant_id"];
            isOneToOne: false;
            referencedRelation: "merchants";
            referencedColumns: ["id"];
          },
        ];
      };
      deposit_documents: {
        Row: {
          document_type: Database["public"]["Enums"]["deposit_doc_type"];
          fiat_deposit_id: string;
          file_name: string | null;
          file_url: string | null;
          id: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["deposit_doc_status"];
          uploaded_at: string;
          user_id: string;
        };
        Insert: {
          document_type?: Database["public"]["Enums"]["deposit_doc_type"];
          fiat_deposit_id: string;
          file_name?: string | null;
          file_url?: string | null;
          id?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["deposit_doc_status"];
          uploaded_at?: string;
          user_id: string;
        };
        Update: {
          document_type?: Database["public"]["Enums"]["deposit_doc_type"];
          fiat_deposit_id?: string;
          file_name?: string | null;
          file_url?: string | null;
          id?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["deposit_doc_status"];
          uploaded_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      disputes: {
        Row: {
          admin_resolution: string | null;
          created_at: string;
          customer_message: string | null;
          id: string;
          merchant_id: string;
          merchant_response: string | null;
          order_id: string;
          reason: string | null;
          resolved_at: string | null;
          status: Database["public"]["Enums"]["dispute_status"];
          updated_at: string;
          user_id: string;
        };
        Insert: {
          admin_resolution?: string | null;
          created_at?: string;
          customer_message?: string | null;
          id?: string;
          merchant_id: string;
          merchant_response?: string | null;
          order_id: string;
          reason?: string | null;
          resolved_at?: string | null;
          status?: Database["public"]["Enums"]["dispute_status"];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          admin_resolution?: string | null;
          created_at?: string;
          customer_message?: string | null;
          id?: string;
          merchant_id?: string;
          merchant_response?: string | null;
          order_id?: string;
          reason?: string | null;
          resolved_at?: string | null;
          status?: Database["public"]["Enums"]["dispute_status"];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      exchange_rates: {
        Row: {
          active: boolean;
          created_at: string;
          fiat_currency: string;
          id: string;
          rate: number;
          token: Database["public"]["Enums"]["token_symbol"];
        };
        Insert: {
          active?: boolean;
          created_at?: string;
          fiat_currency: string;
          id?: string;
          rate: number;
          token: Database["public"]["Enums"]["token_symbol"];
        };
        Update: {
          active?: boolean;
          created_at?: string;
          fiat_currency?: string;
          id?: string;
          rate?: number;
          token?: Database["public"]["Enums"]["token_symbol"];
        };
        Relationships: [];
      };
      fiat_deposits: {
        Row: {
          admin_notes: string | null;
          bank_confirmation_number: string | null;
          confirmed_at: string | null;
          confirmed_by: string | null;
          created_at: string;
          exchange_rate: number | null;
          external_payment_id: string | null;
          fiat_amount: number;
          fiat_currency: string;
          id: string;
          matched_at: string | null;
          matched_by: string | null;
          method: Database["public"]["Enums"]["deposit_method"];
          notes: string | null;
          payer_reference: string | null;
          provider_name: string | null;
          reconciliation_status: Database["public"]["Enums"]["deposit_recon_status"];
          reference_code: string;
          sender_email: string | null;
          sender_name: string | null;
          status: Database["public"]["Enums"]["deposit_status"];
          token: Database["public"]["Enums"]["token_symbol"];
          token_amount: number;
          user_id: string;
        };
        Insert: {
          admin_notes?: string | null;
          bank_confirmation_number?: string | null;
          confirmed_at?: string | null;
          confirmed_by?: string | null;
          created_at?: string;
          exchange_rate?: number | null;
          external_payment_id?: string | null;
          fiat_amount: number;
          fiat_currency?: string;
          id?: string;
          matched_at?: string | null;
          matched_by?: string | null;
          method?: Database["public"]["Enums"]["deposit_method"];
          notes?: string | null;
          payer_reference?: string | null;
          provider_name?: string | null;
          reconciliation_status?: Database["public"]["Enums"]["deposit_recon_status"];
          reference_code: string;
          sender_email?: string | null;
          sender_name?: string | null;
          status?: Database["public"]["Enums"]["deposit_status"];
          token?: Database["public"]["Enums"]["token_symbol"];
          token_amount: number;
          user_id: string;
        };
        Update: {
          admin_notes?: string | null;
          bank_confirmation_number?: string | null;
          confirmed_at?: string | null;
          confirmed_by?: string | null;
          created_at?: string;
          exchange_rate?: number | null;
          external_payment_id?: string | null;
          fiat_amount?: number;
          fiat_currency?: string;
          id?: string;
          matched_at?: string | null;
          matched_by?: string | null;
          method?: Database["public"]["Enums"]["deposit_method"];
          notes?: string | null;
          payer_reference?: string | null;
          provider_name?: string | null;
          reconciliation_status?: Database["public"]["Enums"]["deposit_recon_status"];
          reference_code?: string;
          sender_email?: string | null;
          sender_name?: string | null;
          status?: Database["public"]["Enums"]["deposit_status"];
          token?: Database["public"]["Enums"]["token_symbol"];
          token_amount?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      fraud_events: {
        Row: {
          created_at: string;
          event_type: string;
          id: string;
          ip_address: string | null;
          metadata: Json | null;
          review_notes: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          severity: Database["public"]["Enums"]["fraud_severity"];
          status: Database["public"]["Enums"]["fraud_status"];
          user_agent: string | null;
          user_id: string | null;
        };
        Insert: {
          created_at?: string;
          event_type: string;
          id?: string;
          ip_address?: string | null;
          metadata?: Json | null;
          review_notes?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          severity?: Database["public"]["Enums"]["fraud_severity"];
          status?: Database["public"]["Enums"]["fraud_status"];
          user_agent?: string | null;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          event_type?: string;
          id?: string;
          ip_address?: string | null;
          metadata?: Json | null;
          review_notes?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          severity?: Database["public"]["Enums"]["fraud_severity"];
          status?: Database["public"]["Enums"]["fraud_status"];
          user_agent?: string | null;
          user_id?: string | null;
        };
        Relationships: [];
      };
      incident_reports: {
        Row: {
          affected_merchants: number;
          affected_users: number;
          created_at: string;
          created_by: string;
          description: string | null;
          id: string;
          resolution_notes: string | null;
          resolved_at: string | null;
          resolved_by: string | null;
          severity: Database["public"]["Enums"]["incident_severity"];
          status: Database["public"]["Enums"]["incident_status"];
          title: string;
          updated_at: string;
        };
        Insert: {
          affected_merchants?: number;
          affected_users?: number;
          created_at?: string;
          created_by: string;
          description?: string | null;
          id?: string;
          resolution_notes?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          severity?: Database["public"]["Enums"]["incident_severity"];
          status?: Database["public"]["Enums"]["incident_status"];
          title: string;
          updated_at?: string;
        };
        Update: {
          affected_merchants?: number;
          affected_users?: number;
          created_at?: string;
          created_by?: string;
          description?: string | null;
          id?: string;
          resolution_notes?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          severity?: Database["public"]["Enums"]["incident_severity"];
          status?: Database["public"]["Enums"]["incident_status"];
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      kyc_cases: {
        Row: {
          address_line1: string | null;
          address_line2: string | null;
          city: string | null;
          country: string | null;
          created_at: string;
          date_of_birth: string | null;
          email: string | null;
          expected_monthly_volume: number;
          id: string;
          legal_first_name: string | null;
          legal_last_name: string | null;
          level: Database["public"]["Enums"]["kyc_level"];
          occupation: string | null;
          phone: string | null;
          postal_code: string | null;
          province_state: string | null;
          rejection_reason: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          risk_level: Database["public"]["Enums"]["risk_level"];
          risk_score: number;
          source_of_funds: string | null;
          status: Database["public"]["Enums"]["kyc_status"];
          submitted_at: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          address_line1?: string | null;
          address_line2?: string | null;
          city?: string | null;
          country?: string | null;
          created_at?: string;
          date_of_birth?: string | null;
          email?: string | null;
          expected_monthly_volume?: number;
          id?: string;
          legal_first_name?: string | null;
          legal_last_name?: string | null;
          level?: Database["public"]["Enums"]["kyc_level"];
          occupation?: string | null;
          phone?: string | null;
          postal_code?: string | null;
          province_state?: string | null;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          risk_level?: Database["public"]["Enums"]["risk_level"];
          risk_score?: number;
          source_of_funds?: string | null;
          status?: Database["public"]["Enums"]["kyc_status"];
          submitted_at?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          address_line1?: string | null;
          address_line2?: string | null;
          city?: string | null;
          country?: string | null;
          created_at?: string;
          date_of_birth?: string | null;
          email?: string | null;
          expected_monthly_volume?: number;
          id?: string;
          legal_first_name?: string | null;
          legal_last_name?: string | null;
          level?: Database["public"]["Enums"]["kyc_level"];
          occupation?: string | null;
          phone?: string | null;
          postal_code?: string | null;
          province_state?: string | null;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          risk_level?: Database["public"]["Enums"]["risk_level"];
          risk_score?: number;
          source_of_funds?: string | null;
          status?: Database["public"]["Enums"]["kyc_status"];
          submitted_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      kyc_documents: {
        Row: {
          document_type: string;
          file_name: string | null;
          file_url: string | null;
          id: string;
          kyc_case_id: string | null;
          rejection_reason: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["doc_status"];
          uploaded_at: string;
          user_id: string;
        };
        Insert: {
          document_type: string;
          file_name?: string | null;
          file_url?: string | null;
          id?: string;
          kyc_case_id?: string | null;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["doc_status"];
          uploaded_at?: string;
          user_id: string;
        };
        Update: {
          document_type?: string;
          file_name?: string | null;
          file_url?: string | null;
          id?: string;
          kyc_case_id?: string | null;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["doc_status"];
          uploaded_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "kyc_documents_kyc_case_id_fkey";
            columns: ["kyc_case_id"];
            isOneToOne: false;
            referencedRelation: "kyc_cases";
            referencedColumns: ["id"];
          },
        ];
      };
      launch_checklist: {
        Row: {
          category: string;
          created_at: string;
          id: string;
          item_key: string;
          label: string;
          notes: string | null;
          sort_order: number;
          status: Database["public"]["Enums"]["checklist_status"];
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          category?: string;
          created_at?: string;
          id?: string;
          item_key: string;
          label: string;
          notes?: string | null;
          sort_order?: number;
          status?: Database["public"]["Enums"]["checklist_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          category?: string;
          created_at?: string;
          id?: string;
          item_key?: string;
          label?: string;
          notes?: string | null;
          sort_order?: number;
          status?: Database["public"]["Enums"]["checklist_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      merchant_balances: {
        Row: {
          available_balance: number;
          held_balance: number;
          id: string;
          lifetime_volume: number;
          merchant_id: string;
          pending_balance: number;
          token_symbol: Database["public"]["Enums"]["token_symbol"];
          updated_at: string;
        };
        Insert: {
          available_balance?: number;
          held_balance?: number;
          id?: string;
          lifetime_volume?: number;
          merchant_id: string;
          pending_balance?: number;
          token_symbol: Database["public"]["Enums"]["token_symbol"];
          updated_at?: string;
        };
        Update: {
          available_balance?: number;
          held_balance?: number;
          id?: string;
          lifetime_volume?: number;
          merchant_id?: string;
          pending_balance?: number;
          token_symbol?: Database["public"]["Enums"]["token_symbol"];
          updated_at?: string;
        };
        Relationships: [];
      };
      merchant_documents: {
        Row: {
          document_type: string;
          file_name: string | null;
          file_url: string | null;
          id: string;
          merchant_id: string;
          rejection_reason: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["doc_status"];
          uploaded_at: string;
        };
        Insert: {
          document_type: string;
          file_name?: string | null;
          file_url?: string | null;
          id?: string;
          merchant_id: string;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["doc_status"];
          uploaded_at?: string;
        };
        Update: {
          document_type?: string;
          file_name?: string | null;
          file_url?: string | null;
          id?: string;
          merchant_id?: string;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["doc_status"];
          uploaded_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "merchant_documents_merchant_id_fkey";
            columns: ["merchant_id"];
            isOneToOne: false;
            referencedRelation: "merchants";
            referencedColumns: ["id"];
          },
        ];
      };
      merchant_fulfillment_profiles: {
        Row: {
          delivery_fee_amount: number;
          estimated_fulfillment: string | null;
          fulfillment_modes: string[];
          merchant_id: string;
          minimum_order_amount: number;
          service_regions: string[];
          updated_at: string;
        };
        Insert: {
          delivery_fee_amount?: number;
          estimated_fulfillment?: string | null;
          fulfillment_modes?: string[];
          merchant_id: string;
          minimum_order_amount?: number;
          service_regions?: string[];
          updated_at?: string;
        };
        Update: {
          delivery_fee_amount?: number;
          estimated_fulfillment?: string | null;
          fulfillment_modes?: string[];
          merchant_id?: string;
          minimum_order_amount?: number;
          service_regions?: string[];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "merchant_fulfillment_profiles_merchant_id_fkey";
            columns: ["merchant_id"];
            isOneToOne: true;
            referencedRelation: "merchants";
            referencedColumns: ["id"];
          },
        ];
      };
      merchants: {
        Row: {
          approved_at: string | null;
          approved_by: string | null;
          business_address: string | null;
          business_name: string;
          business_type: string | null;
          city: string | null;
          contact_email: string | null;
          contact_name: string | null;
          contact_phone: string | null;
          country: Database["public"]["Enums"]["country_code"];
          created_at: string;
          cuba_redemption_allowed: boolean;
          description: string | null;
          due_diligence_notes: string | null;
          id: string;
          legal_business_name: string | null;
          owner_user_id: string;
          rejected_reason: string | null;
          risk_level: Database["public"]["Enums"]["risk_level"];
          settlement_allowed: boolean;
          solana_wallet_address: string | null;
          solana_wallet_verified: boolean;
          solana_wallet_verified_at: string | null;
          status: Database["public"]["Enums"]["merchant_status"];
          trade_name: string | null;
          updated_at: string;
        };
        Insert: {
          approved_at?: string | null;
          approved_by?: string | null;
          business_address?: string | null;
          business_name: string;
          business_type?: string | null;
          city?: string | null;
          contact_email?: string | null;
          contact_name?: string | null;
          contact_phone?: string | null;
          country: Database["public"]["Enums"]["country_code"];
          created_at?: string;
          cuba_redemption_allowed?: boolean;
          description?: string | null;
          due_diligence_notes?: string | null;
          id?: string;
          legal_business_name?: string | null;
          owner_user_id: string;
          rejected_reason?: string | null;
          risk_level?: Database["public"]["Enums"]["risk_level"];
          settlement_allowed?: boolean;
          solana_wallet_address?: string | null;
          solana_wallet_verified?: boolean;
          solana_wallet_verified_at?: string | null;
          status?: Database["public"]["Enums"]["merchant_status"];
          trade_name?: string | null;
          updated_at?: string;
        };
        Update: {
          approved_at?: string | null;
          approved_by?: string | null;
          business_address?: string | null;
          business_name?: string;
          business_type?: string | null;
          city?: string | null;
          contact_email?: string | null;
          contact_name?: string | null;
          contact_phone?: string | null;
          country?: Database["public"]["Enums"]["country_code"];
          created_at?: string;
          cuba_redemption_allowed?: boolean;
          description?: string | null;
          due_diligence_notes?: string | null;
          id?: string;
          legal_business_name?: string | null;
          owner_user_id?: string;
          rejected_reason?: string | null;
          risk_level?: Database["public"]["Enums"]["risk_level"];
          settlement_allowed?: boolean;
          solana_wallet_address?: string | null;
          solana_wallet_verified?: boolean;
          solana_wallet_verified_at?: string | null;
          status?: Database["public"]["Enums"]["merchant_status"];
          trade_name?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          created_at: string;
          id: string;
          link: string | null;
          message: string | null;
          read_at: string | null;
          title: string;
          type: Database["public"]["Enums"]["notification_type"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          link?: string | null;
          message?: string | null;
          read_at?: string | null;
          title: string;
          type?: Database["public"]["Enums"]["notification_type"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          link?: string | null;
          message?: string | null;
          read_at?: string | null;
          title?: string;
          type?: Database["public"]["Enums"]["notification_type"];
          user_id?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          created_at: string;
          id: string;
          order_id: string;
          product_id: string;
          quantity: number;
          unit_price_cct: number;
        };
        Insert: {
          created_at?: string;
          id?: string;
          order_id: string;
          product_id: string;
          quantity: number;
          unit_price_cct: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          order_id?: string;
          product_id?: string;
          quantity?: number;
          unit_price_cct?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          created_at: string;
          customer_user_id: string;
          id: string;
          merchant_id: string;
          status: Database["public"]["Enums"]["order_status"];
          total_cct: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          customer_user_id: string;
          id?: string;
          merchant_id: string;
          status?: Database["public"]["Enums"]["order_status"];
          total_cct: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          customer_user_id?: string;
          id?: string;
          merchant_id?: string;
          status?: Database["public"]["Enums"]["order_status"];
          total_cct?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_merchant_id_fkey";
            columns: ["merchant_id"];
            isOneToOne: false;
            referencedRelation: "merchants";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_providers: {
        Row: {
          config: Json;
          created_at: string;
          id: string;
          provider_name: string;
          status: Database["public"]["Enums"]["payment_provider_status"];
          updated_at: string;
        };
        Insert: {
          config?: Json;
          created_at?: string;
          id?: string;
          provider_name: string;
          status?: Database["public"]["Enums"]["payment_provider_status"];
          updated_at?: string;
        };
        Update: {
          config?: Json;
          created_at?: string;
          id?: string;
          provider_name?: string;
          status?: Database["public"]["Enums"]["payment_provider_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      payment_webhook_events: {
        Row: {
          created_at: string;
          error_message: string | null;
          event_type: string | null;
          external_event_id: string | null;
          external_payment_id: string | null;
          fiat_deposit_id: string | null;
          id: string;
          payload: Json;
          processed_at: string | null;
          provider_name: string;
          status: Database["public"]["Enums"]["webhook_event_status"];
        };
        Insert: {
          created_at?: string;
          error_message?: string | null;
          event_type?: string | null;
          external_event_id?: string | null;
          external_payment_id?: string | null;
          fiat_deposit_id?: string | null;
          id?: string;
          payload?: Json;
          processed_at?: string | null;
          provider_name: string;
          status?: Database["public"]["Enums"]["webhook_event_status"];
        };
        Update: {
          created_at?: string;
          error_message?: string | null;
          event_type?: string | null;
          external_event_id?: string | null;
          external_payment_id?: string | null;
          fiat_deposit_id?: string | null;
          id?: string;
          payload?: Json;
          processed_at?: string | null;
          provider_name?: string;
          status?: Database["public"]["Enums"]["webhook_event_status"];
        };
        Relationships: [];
      };
      pilot_feedback: {
        Row: {
          category: string;
          created_at: string;
          id: string;
          merchant_id: string | null;
          message: string;
          rating: number | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: string;
          title: string | null;
          user_id: string | null;
        };
        Insert: {
          category: string;
          created_at?: string;
          id?: string;
          merchant_id?: string | null;
          message: string;
          rating?: number | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: string;
          title?: string | null;
          user_id?: string | null;
        };
        Update: {
          category?: string;
          created_at?: string;
          id?: string;
          merchant_id?: string | null;
          message?: string;
          rating?: number | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: string;
          title?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pilot_feedback_merchant_id_fkey";
            columns: ["merchant_id"];
            isOneToOne: false;
            referencedRelation: "merchants";
            referencedColumns: ["id"];
          },
        ];
      };
      pilot_invites: {
        Row: {
          accepted_at: string | null;
          accepted_by: string | null;
          created_at: string;
          email: string | null;
          expires_at: string;
          id: string;
          invite_code: string;
          invite_type: string;
          invited_by: string | null;
          notes: string | null;
          phone: string | null;
          status: string;
        };
        Insert: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email?: string | null;
          expires_at?: string;
          id?: string;
          invite_code?: string;
          invite_type: string;
          invited_by?: string | null;
          notes?: string | null;
          phone?: string | null;
          status?: string;
        };
        Update: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email?: string | null;
          expires_at?: string;
          id?: string;
          invite_code?: string;
          invite_type?: string;
          invited_by?: string | null;
          notes?: string | null;
          phone?: string | null;
          status?: string;
        };
        Relationships: [];
      };
      pilot_issues: {
        Row: {
          admin_notes: string | null;
          category: string;
          closed_at: string | null;
          created_at: string;
          description: string | null;
          id: string;
          related_feedback_id: string | null;
          related_user_id: string | null;
          reported_by: string | null;
          severity: string;
          status: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          admin_notes?: string | null;
          category?: string;
          closed_at?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          related_feedback_id?: string | null;
          related_user_id?: string | null;
          reported_by?: string | null;
          severity?: string;
          status?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          admin_notes?: string | null;
          category?: string;
          closed_at?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          related_feedback_id?: string | null;
          related_user_id?: string | null;
          reported_by?: string | null;
          severity?: string;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      pilot_message_templates: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          subject: string;
          template_type: string;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          body: string;
          created_at?: string;
          id?: string;
          subject: string;
          template_type: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          subject?: string;
          template_type?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      pilot_participants: {
        Row: {
          created_at: string;
          id: string;
          merchant_id: string | null;
          notes: string | null;
          onboarding_status: string;
          participant_type: string;
          status: string;
          updated_at: string;
          user_id: string | null;
        };
        Insert: {
          created_at?: string;
          id?: string;
          merchant_id?: string | null;
          notes?: string | null;
          onboarding_status?: string;
          participant_type: string;
          status?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          merchant_id?: string | null;
          notes?: string | null;
          onboarding_status?: string;
          participant_type?: string;
          status?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pilot_participants_merchant_id_fkey";
            columns: ["merchant_id"];
            isOneToOne: false;
            referencedRelation: "merchants";
            referencedColumns: ["id"];
          },
        ];
      };
      pilot_tasks: {
        Row: {
          completed_at: string | null;
          created_at: string;
          id: string;
          notes: string | null;
          participant_id: string;
          sort_order: number;
          status: string;
          task_key: string;
          task_title: string;
          updated_at: string;
        };
        Insert: {
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          notes?: string | null;
          participant_id: string;
          sort_order?: number;
          status?: string;
          task_key: string;
          task_title: string;
          updated_at?: string;
        };
        Update: {
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          notes?: string | null;
          participant_id?: string;
          sort_order?: number;
          status?: string;
          task_key?: string;
          task_title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pilot_tasks_participant_id_fkey";
            columns: ["participant_id"];
            isOneToOne: false;
            referencedRelation: "pilot_participants";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_settings: {
        Row: {
          description: string | null;
          is_dangerous: boolean;
          key: string;
          updated_at: string;
          updated_by: string | null;
          value: Json;
        };
        Insert: {
          description?: string | null;
          is_dangerous?: boolean;
          key: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: Json;
        };
        Update: {
          description?: string | null;
          is_dangerous?: boolean;
          key?: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: Json;
        };
        Relationships: [];
      };
      products: {
        Row: {
          active: boolean;
          created_at: string;
          description: string | null;
          id: string;
          image_url: string | null;
          merchant_id: string;
          price_cct: number;
          title: string;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          merchant_id: string;
          price_cct: number;
          title: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          merchant_id?: string;
          price_cct?: number;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_merchant_id_fkey";
            columns: ["merchant_id"];
            isOneToOne: false;
            referencedRelation: "merchants";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          country: Database["public"]["Enums"]["country_code"];
          created_at: string;
          display_name: string | null;
          email: string | null;
          email_verified: boolean;
          id: string;
          phone: string | null;
          phone_verified: boolean;
          phone_verified_at: string | null;
          preferred_phone: string | null;
          updated_at: string;
        };
        Insert: {
          country?: Database["public"]["Enums"]["country_code"];
          created_at?: string;
          display_name?: string | null;
          email?: string | null;
          email_verified?: boolean;
          id: string;
          phone?: string | null;
          phone_verified?: boolean;
          phone_verified_at?: string | null;
          preferred_phone?: string | null;
          updated_at?: string;
        };
        Update: {
          country?: Database["public"]["Enums"]["country_code"];
          created_at?: string;
          display_name?: string | null;
          email?: string | null;
          email_verified?: boolean;
          id?: string;
          phone?: string | null;
          phone_verified?: boolean;
          phone_verified_at?: string | null;
          preferred_phone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      rate_limit_events: {
        Row: {
          action: string;
          created_at: string;
          id: string;
          user_id: string | null;
        };
        Insert: {
          action: string;
          created_at?: string;
          id?: string;
          user_id?: string | null;
        };
        Update: {
          action?: string;
          created_at?: string;
          id?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      refunds: {
        Row: {
          admin_notes: string | null;
          amount: number;
          completed_at: string | null;
          created_at: string;
          id: string;
          merchant_id: string;
          merchant_notes: string | null;
          order_id: string;
          reason: string | null;
          requested_by: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["refund_status"];
          token_symbol: Database["public"]["Enums"]["token_symbol"];
          user_id: string;
        };
        Insert: {
          admin_notes?: string | null;
          amount: number;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          merchant_id: string;
          merchant_notes?: string | null;
          order_id: string;
          reason?: string | null;
          requested_by: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["refund_status"];
          token_symbol?: Database["public"]["Enums"]["token_symbol"];
          user_id: string;
        };
        Update: {
          admin_notes?: string | null;
          amount?: number;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          merchant_id?: string;
          merchant_notes?: string | null;
          order_id?: string;
          reason?: string | null;
          requested_by?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["refund_status"];
          token_symbol?: Database["public"]["Enums"]["token_symbol"];
          user_id?: string;
        };
        Relationships: [];
      };
      report_exports: {
        Row: {
          admin_user_id: string;
          created_at: string;
          date_from: string | null;
          date_to: string | null;
          file_name: string | null;
          filters: Json;
          id: string;
          report_type: string;
          row_count: number;
        };
        Insert: {
          admin_user_id: string;
          created_at?: string;
          date_from?: string | null;
          date_to?: string | null;
          file_name?: string | null;
          filters?: Json;
          id?: string;
          report_type: string;
          row_count?: number;
        };
        Update: {
          admin_user_id?: string;
          created_at?: string;
          date_from?: string | null;
          date_to?: string | null;
          file_name?: string | null;
          filters?: Json;
          id?: string;
          report_type?: string;
          row_count?: number;
        };
        Relationships: [];
      };
      settlement_requests: {
        Row: {
          approved_amount: number | null;
          compliance_notes: string | null;
          created_at: string;
          destination_details: Json;
          destination_type: Database["public"]["Enums"]["settlement_destination"];
          id: string;
          merchant_id: string;
          paid_at: string | null;
          paid_by: string | null;
          payment_reference: string | null;
          rejection_reason: string | null;
          requested_amount: number;
          requested_by: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["settlement_status"];
          token_symbol: Database["public"]["Enums"]["token_symbol"];
        };
        Insert: {
          approved_amount?: number | null;
          compliance_notes?: string | null;
          created_at?: string;
          destination_details?: Json;
          destination_type: Database["public"]["Enums"]["settlement_destination"];
          id?: string;
          merchant_id: string;
          paid_at?: string | null;
          paid_by?: string | null;
          payment_reference?: string | null;
          rejection_reason?: string | null;
          requested_amount: number;
          requested_by: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["settlement_status"];
          token_symbol: Database["public"]["Enums"]["token_symbol"];
        };
        Update: {
          approved_amount?: number | null;
          compliance_notes?: string | null;
          created_at?: string;
          destination_details?: Json;
          destination_type?: Database["public"]["Enums"]["settlement_destination"];
          id?: string;
          merchant_id?: string;
          paid_at?: string | null;
          paid_by?: string | null;
          payment_reference?: string | null;
          rejection_reason?: string | null;
          requested_amount?: number;
          requested_by?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["settlement_status"];
          token_symbol?: Database["public"]["Enums"]["token_symbol"];
        };
        Relationships: [];
      };
      solana_payment_requests: {
        Row: {
          amount: number;
          confirmed_at: string | null;
          created_at: string;
          detected_at: string | null;
          expires_at: string;
          id: string;
          merchant_id: string;
          mint_address: string | null;
          network: string;
          order_id: string;
          recipient_address: string;
          reference_key: string;
          signature: string | null;
          solana_pay_url: string;
          status: Database["public"]["Enums"]["solana_payment_status"];
          token_symbol: Database["public"]["Enums"]["token_symbol"];
          user_id: string;
        };
        Insert: {
          amount: number;
          confirmed_at?: string | null;
          created_at?: string;
          detected_at?: string | null;
          expires_at?: string;
          id?: string;
          merchant_id: string;
          mint_address?: string | null;
          network?: string;
          order_id: string;
          recipient_address: string;
          reference_key: string;
          signature?: string | null;
          solana_pay_url: string;
          status?: Database["public"]["Enums"]["solana_payment_status"];
          token_symbol: Database["public"]["Enums"]["token_symbol"];
          user_id: string;
        };
        Update: {
          amount?: number;
          confirmed_at?: string | null;
          created_at?: string;
          detected_at?: string | null;
          expires_at?: string;
          id?: string;
          merchant_id?: string;
          mint_address?: string | null;
          network?: string;
          order_id?: string;
          recipient_address?: string;
          reference_key?: string;
          signature?: string | null;
          solana_pay_url?: string;
          status?: Database["public"]["Enums"]["solana_payment_status"];
          token_symbol?: Database["public"]["Enums"]["token_symbol"];
          user_id?: string;
        };
        Relationships: [];
      };
      solana_token_mints: {
        Row: {
          authority_public_key: string | null;
          created_at: string;
          decimals: number;
          id: string;
          metadata_uri: string | null;
          mint_address: string;
          network: string;
          status: Database["public"]["Enums"]["solana_mint_status"];
          token_symbol: Database["public"]["Enums"]["token_symbol"];
        };
        Insert: {
          authority_public_key?: string | null;
          created_at?: string;
          decimals?: number;
          id?: string;
          metadata_uri?: string | null;
          mint_address: string;
          network?: string;
          status?: Database["public"]["Enums"]["solana_mint_status"];
          token_symbol: Database["public"]["Enums"]["token_symbol"];
        };
        Update: {
          authority_public_key?: string | null;
          created_at?: string;
          decimals?: number;
          id?: string;
          metadata_uri?: string | null;
          mint_address?: string;
          network?: string;
          status?: Database["public"]["Enums"]["solana_mint_status"];
          token_symbol?: Database["public"]["Enums"]["token_symbol"];
        };
        Relationships: [];
      };
      solana_transactions: {
        Row: {
          amount: number | null;
          confirmed_at: string | null;
          created_at: string;
          explorer_url: string | null;
          from_address: string | null;
          id: string;
          metadata: Json;
          network: string;
          signature: string | null;
          status: Database["public"]["Enums"]["solana_tx_status"];
          to_address: string | null;
          token_symbol: Database["public"]["Enums"]["token_symbol"] | null;
          transaction_type: Database["public"]["Enums"]["solana_tx_type"];
          user_id: string | null;
        };
        Insert: {
          amount?: number | null;
          confirmed_at?: string | null;
          created_at?: string;
          explorer_url?: string | null;
          from_address?: string | null;
          id?: string;
          metadata?: Json;
          network?: string;
          signature?: string | null;
          status?: Database["public"]["Enums"]["solana_tx_status"];
          to_address?: string | null;
          token_symbol?: Database["public"]["Enums"]["token_symbol"] | null;
          transaction_type: Database["public"]["Enums"]["solana_tx_type"];
          user_id?: string | null;
        };
        Update: {
          amount?: number | null;
          confirmed_at?: string | null;
          created_at?: string;
          explorer_url?: string | null;
          from_address?: string | null;
          id?: string;
          metadata?: Json;
          network?: string;
          signature?: string | null;
          status?: Database["public"]["Enums"]["solana_tx_status"];
          to_address?: string | null;
          token_symbol?: Database["public"]["Enums"]["token_symbol"] | null;
          transaction_type?: Database["public"]["Enums"]["solana_tx_type"];
          user_id?: string | null;
        };
        Relationships: [];
      };
      solana_wallet_links: {
        Row: {
          created_at: string;
          id: string;
          nonce: string | null;
          nonce_issued_at: string | null;
          user_id: string;
          verified: boolean;
          verified_at: string | null;
          wallet_address: string;
          wallet_type: Database["public"]["Enums"]["solana_wallet_type"];
        };
        Insert: {
          created_at?: string;
          id?: string;
          nonce?: string | null;
          nonce_issued_at?: string | null;
          user_id: string;
          verified?: boolean;
          verified_at?: string | null;
          wallet_address: string;
          wallet_type?: Database["public"]["Enums"]["solana_wallet_type"];
        };
        Update: {
          created_at?: string;
          id?: string;
          nonce?: string | null;
          nonce_issued_at?: string | null;
          user_id?: string;
          verified?: boolean;
          verified_at?: string | null;
          wallet_address?: string;
          wallet_type?: Database["public"]["Enums"]["solana_wallet_type"];
        };
        Relationships: [];
      };
      token_conversions: {
        Row: {
          completed_at: string | null;
          conversion_rate: number;
          created_at: string;
          from_amount: number;
          from_token: Database["public"]["Enums"]["token_symbol"];
          id: string;
          idempotency_key: string | null;
          reason: string | null;
          reversed_at: string | null;
          status: Database["public"]["Enums"]["conversion_status"];
          to_amount: number;
          to_token: Database["public"]["Enums"]["token_symbol"];
          user_id: string;
        };
        Insert: {
          completed_at?: string | null;
          conversion_rate: number;
          created_at?: string;
          from_amount: number;
          from_token: Database["public"]["Enums"]["token_symbol"];
          id?: string;
          idempotency_key?: string | null;
          reason?: string | null;
          reversed_at?: string | null;
          status?: Database["public"]["Enums"]["conversion_status"];
          to_amount: number;
          to_token: Database["public"]["Enums"]["token_symbol"];
          user_id: string;
        };
        Update: {
          completed_at?: string | null;
          conversion_rate?: number;
          created_at?: string;
          from_amount?: number;
          from_token?: Database["public"]["Enums"]["token_symbol"];
          id?: string;
          idempotency_key?: string | null;
          reason?: string | null;
          reversed_at?: string | null;
          status?: Database["public"]["Enums"]["conversion_status"];
          to_amount?: number;
          to_token?: Database["public"]["Enums"]["token_symbol"];
          user_id?: string;
        };
        Relationships: [];
      };
      token_transactions: {
        Row: {
          amount: number;
          created_at: string;
          id: string;
          memo: string | null;
          related_deposit_id: string | null;
          related_order_id: string | null;
          token: Database["public"]["Enums"]["token_symbol"];
          tx_type: Database["public"]["Enums"]["tx_type"];
          wallet_id: string;
        };
        Insert: {
          amount: number;
          created_at?: string;
          id?: string;
          memo?: string | null;
          related_deposit_id?: string | null;
          related_order_id?: string | null;
          token: Database["public"]["Enums"]["token_symbol"];
          tx_type: Database["public"]["Enums"]["tx_type"];
          wallet_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          id?: string;
          memo?: string | null;
          related_deposit_id?: string | null;
          related_order_id?: string | null;
          token?: Database["public"]["Enums"]["token_symbol"];
          tx_type?: Database["public"]["Enums"]["tx_type"];
          wallet_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "token_transactions_related_deposit_id_fkey";
            columns: ["related_deposit_id"];
            isOneToOne: false;
            referencedRelation: "fiat_deposits";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "token_transactions_wallet_id_fkey";
            columns: ["wallet_id"];
            isOneToOne: false;
            referencedRelation: "wallets";
            referencedColumns: ["id"];
          },
        ];
      };
      transaction_risk_assessments: {
        Row: {
          amount: number;
          created_at: string;
          decision: Database["public"]["Enums"]["risk_decision"];
          device_context: Json;
          id: string;
          related_id: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          risk_level: Database["public"]["Enums"]["risk_level"];
          risk_score: number;
          rules_triggered: Json;
          token_symbol: Database["public"]["Enums"]["token_symbol"] | null;
          transaction_type: string;
          user_id: string;
        };
        Insert: {
          amount?: number;
          created_at?: string;
          decision?: Database["public"]["Enums"]["risk_decision"];
          device_context?: Json;
          id?: string;
          related_id?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          risk_level?: Database["public"]["Enums"]["risk_level"];
          risk_score?: number;
          rules_triggered?: Json;
          token_symbol?: Database["public"]["Enums"]["token_symbol"] | null;
          transaction_type: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          decision?: Database["public"]["Enums"]["risk_decision"];
          device_context?: Json;
          id?: string;
          related_id?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          risk_level?: Database["public"]["Enums"]["risk_level"];
          risk_score?: number;
          rules_triggered?: Json;
          token_symbol?: Database["public"]["Enums"]["token_symbol"] | null;
          transaction_type?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_limits: {
        Row: {
          created_at: string;
          current_daily_volume: number;
          current_monthly_volume: number;
          daily_purchase_limit: number;
          id: string;
          last_daily_reset: string;
          last_monthly_reset: string;
          monthly_purchase_limit: number;
          single_transaction_limit: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          current_daily_volume?: number;
          current_monthly_volume?: number;
          daily_purchase_limit?: number;
          id?: string;
          last_daily_reset?: string;
          last_monthly_reset?: string;
          monthly_purchase_limit?: number;
          single_transaction_limit?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          current_daily_volume?: number;
          current_monthly_volume?: number;
          daily_purchase_limit?: number;
          id?: string;
          last_daily_reset?: string;
          last_monthly_reset?: string;
          monthly_purchase_limit?: number;
          single_transaction_limit?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      user_sessions: {
        Row: {
          browser: string | null;
          created_at: string;
          device_name: string | null;
          first_seen: string;
          id: string;
          last_seen: string;
          os: string | null;
          revoked_at: string | null;
          session_key: string;
          trusted: boolean;
          user_id: string;
        };
        Insert: {
          browser?: string | null;
          created_at?: string;
          device_name?: string | null;
          first_seen?: string;
          id?: string;
          last_seen?: string;
          os?: string | null;
          revoked_at?: string | null;
          session_key: string;
          trusted?: boolean;
          user_id: string;
        };
        Update: {
          browser?: string | null;
          created_at?: string;
          device_name?: string | null;
          first_seen?: string;
          id?: string;
          last_seen?: string;
          os?: string | null;
          revoked_at?: string | null;
          session_key?: string;
          trusted?: boolean;
          user_id?: string;
        };
        Relationships: [];
      };
      wallet_balances: {
        Row: {
          balance: number;
          id: string;
          token: Database["public"]["Enums"]["token_symbol"];
          updated_at: string;
          wallet_id: string;
        };
        Insert: {
          balance?: number;
          id?: string;
          token: Database["public"]["Enums"]["token_symbol"];
          updated_at?: string;
          wallet_id: string;
        };
        Update: {
          balance?: number;
          id?: string;
          token?: Database["public"]["Enums"]["token_symbol"];
          updated_at?: string;
          wallet_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wallet_balances_wallet_id_fkey";
            columns: ["wallet_id"];
            isOneToOne: false;
            referencedRelation: "wallets";
            referencedColumns: ["id"];
          },
        ];
      };
      wallets: {
        Row: {
          created_at: string;
          id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      _ensure_merchant_balance: {
        Args: {
          p_merchant: string;
          p_token: Database["public"]["Enums"]["token_symbol"];
        };
        Returns: undefined;
      };
      accept_invite: { Args: { p_code: string }; Returns: string };
      admin_approve_settlement: {
        Args: { p_approved_amount: number; p_id: string; p_notes: string };
        Returns: undefined;
      };
      admin_confirm_solana_payment: {
        Args: {
          p_override_expiry?: boolean;
          p_request_id: string;
          p_signature: string;
        };
        Returns: undefined;
      };
      admin_hold_merchant_balance: {
        Args: {
          p_amount: number;
          p_merchant_id: string;
          p_reason: string;
          p_token: Database["public"]["Enums"]["token_symbol"];
        };
        Returns: undefined;
      };
      admin_mark_settlement_paid: {
        Args: { p_id: string; p_notes: string; p_reference: string };
        Returns: undefined;
      };
      admin_mark_solana_payment: {
        Args: {
          p_notes?: string;
          p_request_id: string;
          p_status: Database["public"]["Enums"]["solana_payment_status"];
        };
        Returns: undefined;
      };
      admin_match_webhook_event: {
        Args: { p_deposit_id: string; p_event_id: string };
        Returns: undefined;
      };
      admin_reject_settlement: {
        Args: { p_id: string; p_reason: string };
        Returns: undefined;
      };
      admin_release_merchant_balance: {
        Args: {
          p_amount: number;
          p_merchant_id: string;
          p_reason: string;
          p_token: Database["public"]["Enums"]["token_symbol"];
        };
        Returns: undefined;
      };
      admin_review_settlement: {
        Args: { p_id: string; p_notes: string };
        Returns: undefined;
      };
      admin_set_deposit_recon: {
        Args: {
          p_bank_confirmation: string;
          p_deposit_id: string;
          p_notes: string;
          p_status: Database["public"]["Enums"]["deposit_recon_status"];
        };
        Returns: undefined;
      };
      approve_kyc_case: { Args: { p_kyc_case_id: string }; Returns: undefined };
      approve_merchant: { Args: { p_merchant_id: string }; Returns: undefined };
      approve_refund: {
        Args: { p_admin_notes: string; p_refund_id: string };
        Returns: undefined;
      };
      assess_transaction_risk: {
        Args: {
          p_amount: number;
          p_device?: Json;
          p_related_id?: string;
          p_token?: Database["public"]["Enums"]["token_symbol"];
          p_transaction_type: string;
        };
        Returns: Json;
      };
      confirm_deposit: { Args: { p_deposit_id: string }; Returns: undefined };
      consume_rate_limit: {
        Args: { p_action: string; p_max: number; p_window_seconds: number };
        Returns: boolean;
      };
      convert_cct_to_ccpt: {
        Args: { p_amount: number; p_idempotency_key: string };
        Returns: string;
      };
      create_compliance_flag: {
        Args: {
          p_description: string;
          p_flag_type: string;
          p_merchant_id: string;
          p_severity: Database["public"]["Enums"]["flag_severity"];
          p_title: string;
          p_user_id: string;
        };
        Returns: string;
      };
      create_notification: {
        Args: {
          p_message: string;
          p_title: string;
          p_type: Database["public"]["Enums"]["notification_type"];
          p_user_id: string;
        };
        Returns: string;
      };
      create_pending_order_for_solana_pay: {
        Args: { p_product_id: string; p_quantity: number };
        Returns: string;
      };
      create_solana_payment_request: {
        Args: {
          p_amount: number;
          p_mint: string;
          p_order_id: string;
          p_recipient: string;
          p_reference: string;
          p_solana_pay_url: string;
          p_token: Database["public"]["Enums"]["token_symbol"];
        };
        Returns: string;
      };
      grant_role: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"];
          p_user_id: string;
        };
        Returns: undefined;
      };
      guard_bypass: { Args: never; Returns: boolean };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      ingest_payment_webhook: {
        Args: {
          p_amount: number;
          p_event_type: string;
          p_external_event_id: string;
          p_external_payment_id: string;
          p_payload: Json;
          p_provider: string;
          p_reference: string;
          p_sender_email: string;
        };
        Returns: string;
      };
      link_solana_wallet: { Args: { p_address: string }; Returns: Json };
      log_report_export: {
        Args: {
          p_date_from: string;
          p_date_to: string;
          p_file_name: string;
          p_filters: Json;
          p_report_type: string;
          p_row_count: number;
        };
        Returns: string;
      };
      mark_all_notifications_read: { Args: never; Returns: undefined };
      mark_notification_read: { Args: { p_id: string }; Returns: undefined };
      mark_phone_verified: {
        Args: { p_phone: string; p_user_id: string };
        Returns: undefined;
      };
      mark_solana_wallet_verified: {
        Args: { p_address: string; p_user_id: string };
        Returns: undefined;
      };
      merchant_note_refund: {
        Args: { p_notes: string; p_refund_id: string };
        Returns: undefined;
      };
      merchant_respond_dispute: {
        Args: { p_dispute_id: string; p_response: string };
        Returns: undefined;
      };
      merchant_set_solana_wallet: {
        Args: { p_address: string; p_merchant_id: string };
        Returns: undefined;
      };
      notify_admins: {
        Args: {
          p_link?: string;
          p_message: string;
          p_title: string;
          p_type?: string;
        };
        Returns: number;
      };
      open_dispute: {
        Args: { p_message: string; p_order_id: string; p_reason: string };
        Returns: string;
      };
      purchase_product:
        | {
            Args: { p_product_id: string; p_quantity?: number };
            Returns: string;
          }
        | {
            Args: {
              p_product_id: string;
              p_quantity?: number;
              p_token?: Database["public"]["Enums"]["token_symbol"];
            };
            Returns: string;
          };
      record_fraud_event: {
        Args: {
          p_event_type: string;
          p_ip: string;
          p_metadata: Json;
          p_severity: Database["public"]["Enums"]["fraud_severity"];
          p_ua: string;
          p_user_id: string;
        };
        Returns: string;
      };
      record_solana_transaction: {
        Args: {
          p_amount: number;
          p_explorer: string;
          p_from: string;
          p_metadata: Json;
          p_signature: string;
          p_status: Database["public"]["Enums"]["solana_tx_status"];
          p_to: string;
          p_token: Database["public"]["Enums"]["token_symbol"];
          p_type: Database["public"]["Enums"]["solana_tx_type"];
          p_user_id: string;
        };
        Returns: string;
      };
      reject_kyc_case: {
        Args: { p_kyc_case_id: string; p_reason: string };
        Returns: undefined;
      };
      reject_refund: {
        Args: { p_admin_notes: string; p_refund_id: string };
        Returns: undefined;
      };
      request_refund: {
        Args: { p_amount: number; p_order_id: string; p_reason: string };
        Returns: string;
      };
      request_settlement: {
        Args: {
          p_amount: number;
          p_destination: Database["public"]["Enums"]["settlement_destination"];
          p_details: Json;
          p_merchant_id: string;
          p_token: Database["public"]["Enums"]["token_symbol"];
        };
        Returns: string;
      };
      resolve_dispute: {
        Args: {
          p_dispute_id: string;
          p_resolution: string;
          p_status: Database["public"]["Enums"]["dispute_status"];
        };
        Returns: undefined;
      };
      review_fraud_event: {
        Args: {
          p_id: string;
          p_notes: string;
          p_status: Database["public"]["Enums"]["fraud_status"];
        };
        Returns: undefined;
      };
      revoke_session: { Args: { p_id: string }; Returns: undefined };
      set_app_setting: {
        Args: { p_key: string; p_value: Json };
        Returns: undefined;
      };
      set_merchant_compliance: {
        Args: {
          p_cuba: boolean;
          p_merchant_id: string;
          p_notes: string;
          p_risk: Database["public"]["Enums"]["risk_level"];
          p_settlement: boolean;
        };
        Returns: undefined;
      };
      set_user_blocked: {
        Args: { p_blocked: boolean; p_reason: string; p_user_id: string };
        Returns: undefined;
      };
      set_user_risk_level: {
        Args: {
          p_risk_level: Database["public"]["Enums"]["risk_level"];
          p_risk_score: number;
          p_user_id: string;
        };
        Returns: undefined;
      };
      submit_kyc_case: { Args: { p_data: Json }; Returns: string };
      suspend_merchant: {
        Args: { p_merchant_id: string; p_reason: string };
        Returns: undefined;
      };
      touch_session: {
        Args: {
          p_browser?: string;
          p_device_name?: string;
          p_os?: string;
          p_session_key: string;
        };
        Returns: string;
      };
      upload_deposit_document: {
        Args: {
          p_deposit_id: string;
          p_doc_type: Database["public"]["Enums"]["deposit_doc_type"];
          p_file_name: string;
          p_file_url: string;
        };
        Returns: string;
      };
      upsert_solana_mint: {
        Args: {
          p_authority: string;
          p_decimals: number;
          p_metadata: string;
          p_mint: string;
          p_status: Database["public"]["Enums"]["solana_mint_status"];
          p_token: Database["public"]["Enums"]["token_symbol"];
        };
        Returns: string;
      };
      upsert_user_limits: {
        Args: {
          p_daily: number;
          p_monthly: number;
          p_single: number;
          p_user_id: string;
        };
        Returns: undefined;
      };
      validate_invite_code: {
        Args: { p_code: string };
        Returns: {
          email: string;
          invite_type: string;
          reason: string;
          valid: boolean;
        }[];
      };
    };
    Enums: {
      app_role: "customer" | "merchant" | "admin";
      checklist_status: "pending" | "in_progress" | "completed" | "blocked";
      conversion_status: "pending" | "completed" | "failed" | "reversed";
      country_code: "CA" | "CU" | "US" | "OTHER";
      deposit_doc_status: "pending" | "approved" | "rejected";
      deposit_doc_type: "interac_screenshot" | "bank_confirmation" | "other";
      deposit_method: "interac" | "card" | "paypal" | "manual";
      deposit_recon_status: "unmatched" | "matched" | "confirmed" | "rejected" | "needs_review";
      deposit_status:
        | "pending"
        | "awaiting_payment"
        | "confirmed"
        | "rejected"
        | "cancelled"
        | "refunded";
      dispute_status: "open" | "merchant_responded" | "admin_review" | "resolved" | "rejected";
      doc_status: "pending" | "approved" | "rejected";
      flag_severity: "low" | "medium" | "high" | "critical";
      flag_status: "open" | "reviewing" | "resolved" | "dismissed";
      fraud_severity: "low" | "medium" | "high" | "critical";
      fraud_status: "open" | "reviewed" | "dismissed";
      incident_severity: "low" | "medium" | "high" | "critical";
      incident_status: "open" | "investigating" | "resolved" | "closed";
      kyc_level: "basic" | "enhanced";
      kyc_status: "not_started" | "pending" | "in_review" | "approved" | "rejected" | "expired";
      merchant_status: "pending" | "approved" | "suspended" | "rejected";
      notification_type: "info" | "success" | "warning" | "danger";
      order_status: "pending" | "paid" | "fulfilled" | "cancelled" | "refunded";
      payment_provider_status: "active" | "disabled" | "pending_approval";
      refund_status: "requested" | "approved" | "rejected" | "completed";
      risk_decision: "allow" | "step_up" | "manual_review" | "block";
      risk_level: "low" | "medium" | "high" | "blocked";
      settlement_destination:
        | "internal_credit"
        | "bank_transfer"
        | "manual_cash"
        | "cuba_authorized_provider"
        | "other";
      settlement_status: "requested" | "in_review" | "approved" | "rejected" | "paid" | "cancelled";
      solana_mint_status: "draft" | "active" | "paused";
      solana_payment_status: "pending" | "detected" | "confirmed" | "expired" | "failed";
      solana_tx_status: "pending" | "confirmed" | "failed";
      solana_tx_type: "mint" | "transfer" | "burn" | "sync" | "payment";
      solana_wallet_type: "phantom";
      token_symbol: "CCT" | "CCPT";
      tx_type:
        | "purchase_credit"
        | "marketplace_spend"
        | "refund"
        | "merchant_settlement"
        | "adjustment"
        | "conversion"
        | "conversion_debit"
        | "conversion_credit"
        | "refund_credit"
        | "refund_debit";
      webhook_event_status: "received" | "processed" | "ignored" | "failed" | "needs_review";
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
      app_role: ["customer", "merchant", "admin"],
      checklist_status: ["pending", "in_progress", "completed", "blocked"],
      conversion_status: ["pending", "completed", "failed", "reversed"],
      country_code: ["CA", "CU", "US", "OTHER"],
      deposit_doc_status: ["pending", "approved", "rejected"],
      deposit_doc_type: ["interac_screenshot", "bank_confirmation", "other"],
      deposit_method: ["interac", "card", "paypal", "manual"],
      deposit_recon_status: ["unmatched", "matched", "confirmed", "rejected", "needs_review"],
      deposit_status: [
        "pending",
        "awaiting_payment",
        "confirmed",
        "rejected",
        "cancelled",
        "refunded",
      ],
      dispute_status: ["open", "merchant_responded", "admin_review", "resolved", "rejected"],
      doc_status: ["pending", "approved", "rejected"],
      flag_severity: ["low", "medium", "high", "critical"],
      flag_status: ["open", "reviewing", "resolved", "dismissed"],
      fraud_severity: ["low", "medium", "high", "critical"],
      fraud_status: ["open", "reviewed", "dismissed"],
      incident_severity: ["low", "medium", "high", "critical"],
      incident_status: ["open", "investigating", "resolved", "closed"],
      kyc_level: ["basic", "enhanced"],
      kyc_status: ["not_started", "pending", "in_review", "approved", "rejected", "expired"],
      merchant_status: ["pending", "approved", "suspended", "rejected"],
      notification_type: ["info", "success", "warning", "danger"],
      order_status: ["pending", "paid", "fulfilled", "cancelled", "refunded"],
      payment_provider_status: ["active", "disabled", "pending_approval"],
      refund_status: ["requested", "approved", "rejected", "completed"],
      risk_decision: ["allow", "step_up", "manual_review", "block"],
      risk_level: ["low", "medium", "high", "blocked"],
      settlement_destination: [
        "internal_credit",
        "bank_transfer",
        "manual_cash",
        "cuba_authorized_provider",
        "other",
      ],
      settlement_status: ["requested", "in_review", "approved", "rejected", "paid", "cancelled"],
      solana_mint_status: ["draft", "active", "paused"],
      solana_payment_status: ["pending", "detected", "confirmed", "expired", "failed"],
      solana_tx_status: ["pending", "confirmed", "failed"],
      solana_tx_type: ["mint", "transfer", "burn", "sync", "payment"],
      solana_wallet_type: ["phantom"],
      token_symbol: ["CCT", "CCPT"],
      tx_type: [
        "purchase_credit",
        "marketplace_spend",
        "refund",
        "merchant_settlement",
        "adjustment",
        "conversion",
        "conversion_debit",
        "conversion_credit",
        "refund_credit",
        "refund_debit",
      ],
      webhook_event_status: ["received", "processed", "ignored", "failed", "needs_review"],
    },
  },
} as const;
