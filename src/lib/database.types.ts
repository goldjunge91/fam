export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      account_deletion_requests: {
        Row: {
          delete_accepted_at: string | null;
          delete_requested_at: string;
          delete_verified_at: string | null;
          posthog_person_ids: string[];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          delete_accepted_at?: string | null;
          delete_requested_at?: string;
          delete_verified_at?: string | null;
          posthog_person_ids?: string[];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          delete_accepted_at?: string | null;
          delete_requested_at?: string;
          delete_verified_at?: string | null;
          posthog_person_ids?: string[];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      ai_consents: {
        Row: {
          consent_version: number;
          granted_at: string;
          revoked_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          consent_version: number;
          granted_at?: string;
          revoked_at?: string | null;
          user_id: string;
        };
        Update: {
          consent_version?: number;
          granted_at?: string;
          revoked_at?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      ai_credit_bookings: {
        Row: {
          action: string;
          created_at: string;
          credits: number;
          household_id: string | null;
          request_id: string;
          subscriber_user_id: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          created_at?: string;
          credits: number;
          household_id?: string | null;
          request_id: string;
          subscriber_user_id: string;
        };
        Update: {
          action?: string;
          created_at?: string;
          credits?: number;
          household_id?: string | null;
          request_id?: string;
          subscriber_user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_credit_bookings_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ai_credit_bookings_subscriber_user_id_fkey";
            columns: ["subscriber_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ai_credit_refunds: {
        Row: {
          created_at: string;
          request_id: string;
          subscriber_user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          request_id: string;
          subscriber_user_id: string;
        };
        Update: {
          created_at?: string;
          request_id?: string;
          subscriber_user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_credit_refunds_subscriber_user_id_request_id_fkey";
            columns: ["subscriber_user_id", "request_id"];
            isOneToOne: true;
            referencedRelation: "ai_credit_bookings";
            referencedColumns: ["subscriber_user_id", "request_id"];
          },
        ];
      };
      ai_usage_events: {
        Row: {
          completion_tokens: number | null;
          cost_source: string | null;
          created_at: string;
          household_id: string | null;
          is_test: boolean;
          model: string;
          prompt_tokens: number | null;
          provider: string;
          provider_call_index: number;
          provider_cost_usd: number | null;
          request_id: string;
          skill: string;
          subscriber_user_id: string | null;
          total_tokens: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          completion_tokens?: number | null;
          cost_source?: string | null;
          created_at?: string;
          household_id?: string | null;
          is_test?: boolean;
          model: string;
          prompt_tokens?: number | null;
          provider: string;
          provider_call_index: number;
          provider_cost_usd?: number | null;
          request_id: string;
          skill: string;
          subscriber_user_id?: string | null;
          total_tokens?: number | null;
          user_id: string;
        };
        Update: {
          completion_tokens?: number | null;
          cost_source?: string | null;
          created_at?: string;
          household_id?: string | null;
          is_test?: boolean;
          model?: string;
          prompt_tokens?: number | null;
          provider?: string;
          provider_call_index?: number;
          provider_cost_usd?: number | null;
          request_id?: string;
          skill?: string;
          subscriber_user_id?: string | null;
          total_tokens?: number | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_usage_events_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ai_usage_events_subscriber_user_id_fkey";
            columns: ["subscriber_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ai_usage_events_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      allergen_taxonomy: {
        Row: {
          created_at: string;
          id: string;
          legal_name_de: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id: string;
          legal_name_de: string;
          sort_order: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          legal_name_de?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      apple_auth_tokens: {
        Row: {
          created_at: string;
          refresh_token: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          refresh_token: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          refresh_token?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      assistant_message_origins: {
        Row: {
          content_hash: string;
          created_at: string;
          household_id: string;
          message_id: string;
          message_role: string;
          synced_by_user_id: string | null;
          thread_id: string;
        };
        ComputedFields: never;
        Insert: {
          content_hash: string;
          created_at?: string;
          household_id: string;
          message_id: string;
          message_role: string;
          synced_by_user_id?: string | null;
          thread_id: string;
        };
        Update: {
          content_hash?: string;
          created_at?: string;
          household_id?: string;
          message_id?: string;
          message_role?: string;
          synced_by_user_id?: string | null;
          thread_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assistant_message_origins_household_id_thread_id_fkey";
            columns: ["household_id", "thread_id"];
            isOneToOne: false;
            referencedRelation: "assistant_threads";
            referencedColumns: ["household_id", "thread_id"];
          },
          {
            foreignKeyName: "assistant_message_origins_synced_by_user_id_fkey";
            columns: ["synced_by_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      assistant_threads: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          household_id: string;
          messages: NonNullable<Json>;
          model: string;
          thread_id: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at: string;
          deleted_at?: string | null;
          household_id: string;
          messages?: NonNullable<Json>;
          model: string;
          thread_id: string;
          title: string;
          updated_at: string;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          household_id?: string;
          messages?: NonNullable<Json>;
          model?: string;
          thread_id?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assistant_threads_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      brochure_availability: {
        Row: {
          brochure_id: string;
          zip_code: string;
        };
        ComputedFields: never;
        Insert: {
          brochure_id: string;
          zip_code: string;
        };
        Update: {
          brochure_id?: string;
          zip_code?: string;
        };
        Relationships: [
          {
            foreignKeyName: "brochure_availability_regional_brochure_fk";
            columns: ["brochure_id", "zip_code"];
            isOneToOne: false;
            referencedRelation: "brochures";
            referencedColumns: ["id", "source_zip_code"];
          },
        ];
      };
      brochure_pages: {
        Row: {
          brochure_id: string;
          created_at: string;
          hotspots: NonNullable<Json>;
          id: string;
          image_url: string;
          page_number: number;
          thumbnail_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          brochure_id: string;
          created_at?: string;
          hotspots?: NonNullable<Json>;
          id: string;
          image_url: string;
          page_number: number;
          thumbnail_url?: string | null;
        };
        Update: {
          brochure_id?: string;
          created_at?: string;
          hotspots?: NonNullable<Json>;
          id?: string;
          image_url?: string;
          page_number?: number;
          thumbnail_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "brochure_pages_brochure_id_fkey";
            columns: ["brochure_id"];
            isOneToOne: false;
            referencedRelation: "brochures";
            referencedColumns: ["id"];
          },
        ];
      };
      brochure_stores: {
        Row: {
          active: boolean;
          created_at: string;
          id: string;
          logo_url: string | null;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          created_at?: string;
          id: string;
          logo_url?: string | null;
          name: string;
        };
        Update: {
          active?: boolean;
          created_at?: string;
          id?: string;
          logo_url?: string | null;
          name?: string;
        };
        Relationships: [];
      };
      brochure_zip_scans: {
        Row: {
          attempt_count: number;
          last_error: string | null;
          last_successful_at: string | null;
          next_attempt_at: string;
          requested_at: string;
          updated_at: string;
          zip_code: string;
        };
        ComputedFields: never;
        Insert: {
          attempt_count?: number;
          last_error?: string | null;
          last_successful_at?: string | null;
          next_attempt_at?: string;
          requested_at?: string;
          updated_at?: string;
          zip_code: string;
        };
        Update: {
          attempt_count?: number;
          last_error?: string | null;
          last_successful_at?: string | null;
          next_attempt_at?: string;
          requested_at?: string;
          updated_at?: string;
          zip_code?: string;
        };
        Relationships: [];
      };
      brochures: {
        Row: {
          cover_image: string;
          created_at: string;
          id: string;
          page_count: number;
          sector_ids: string[];
          source_content_id: string;
          source_zip_code: string;
          store_id: string;
          title: string;
          updated_at: string;
          valid_from: string;
          valid_until: string;
        };
        ComputedFields: never;
        Insert: {
          cover_image: string;
          created_at?: string;
          id: string;
          page_count: number;
          sector_ids?: string[];
          source_content_id: string;
          source_zip_code: string;
          store_id: string;
          title: string;
          updated_at?: string;
          valid_from: string;
          valid_until: string;
        };
        Update: {
          cover_image?: string;
          created_at?: string;
          id?: string;
          page_count?: number;
          sector_ids?: string[];
          source_content_id?: string;
          source_zip_code?: string;
          store_id?: string;
          title?: string;
          updated_at?: string;
          valid_from?: string;
          valid_until?: string;
        };
        Relationships: [
          {
            foreignKeyName: "brochures_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "brochure_stores";
            referencedColumns: ["id"];
          },
        ];
      };
      catalog_recipe_component_items: {
        Row: {
          component_id: string;
          created_at: string;
          grams: number;
          id: string;
          ingredient_name: string | null;
          note: string | null;
          optional: boolean;
          position: number;
          product_id: string | null;
          quantity: number | null;
          recipe_id: string;
          sub_component_id: string | null;
          unit: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          component_id: string;
          created_at?: string;
          grams: number;
          id?: string;
          ingredient_name?: string | null;
          note?: string | null;
          optional?: boolean;
          position?: number;
          product_id?: string | null;
          quantity?: number | null;
          recipe_id: string;
          sub_component_id?: string | null;
          unit?: string;
          updated_at?: string;
        };
        Update: {
          component_id?: string;
          created_at?: string;
          grams?: number;
          id?: string;
          ingredient_name?: string | null;
          note?: string | null;
          optional?: boolean;
          position?: number;
          product_id?: string | null;
          quantity?: number | null;
          recipe_id?: string;
          sub_component_id?: string | null;
          unit?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "catalog_recipe_component_items_component_id_fkey";
            columns: ["component_id"];
            isOneToOne: false;
            referencedRelation: "catalog_recipe_components";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_recipe_component_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_recipe_component_items_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "catalog_recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_recipe_component_items_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "localized_catalog_recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_recipe_component_items_sub_component_id_fkey";
            columns: ["sub_component_id"];
            isOneToOne: false;
            referencedRelation: "catalog_recipe_components";
            referencedColumns: ["id"];
          },
        ];
      };
      catalog_recipe_components: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          position: number;
          recipe_id: string;
          serving_grams: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          position?: number;
          recipe_id: string;
          serving_grams?: number | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          position?: number;
          recipe_id?: string;
          serving_grams?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "catalog_recipe_components_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "catalog_recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_recipe_components_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "localized_catalog_recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      catalog_recipe_images: {
        Row: {
          alt_text: string | null;
          attribution_required: boolean;
          attribution_text: string | null;
          created_at: string;
          id: string;
          license: string | null;
          position: number;
          recipe_id: string;
          source_name: string | null;
          source_page_url: string | null;
          source_url: string | null;
          storage_path: string | null;
          verified_match: boolean;
        };
        ComputedFields: never;
        Insert: {
          alt_text?: string | null;
          attribution_required?: boolean;
          attribution_text?: string | null;
          created_at?: string;
          id?: string;
          license?: string | null;
          position?: number;
          recipe_id: string;
          source_name?: string | null;
          source_page_url?: string | null;
          source_url?: string | null;
          storage_path?: string | null;
          verified_match?: boolean;
        };
        Update: {
          alt_text?: string | null;
          attribution_required?: boolean;
          attribution_text?: string | null;
          created_at?: string;
          id?: string;
          license?: string | null;
          position?: number;
          recipe_id?: string;
          source_name?: string | null;
          source_page_url?: string | null;
          source_url?: string | null;
          storage_path?: string | null;
          verified_match?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "catalog_recipe_images_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "catalog_recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_recipe_images_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "localized_catalog_recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      catalog_recipe_step_images: {
        Row: {
          alt_text: string | null;
          created_at: string;
          id: string;
          position: number;
          recipe_id: string;
          step_id: string;
          storage_path: string;
        };
        ComputedFields: never;
        Insert: {
          alt_text?: string | null;
          created_at?: string;
          id?: string;
          position?: number;
          recipe_id: string;
          step_id: string;
          storage_path: string;
        };
        Update: {
          alt_text?: string | null;
          created_at?: string;
          id?: string;
          position?: number;
          recipe_id?: string;
          step_id?: string;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "catalog_recipe_step_images_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "catalog_recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_recipe_step_images_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "localized_catalog_recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_recipe_step_images_step_id_fkey";
            columns: ["step_id"];
            isOneToOne: false;
            referencedRelation: "catalog_recipe_steps";
            referencedColumns: ["id"];
          },
        ];
      };
      catalog_recipe_step_ingredients: {
        Row: {
          item_id: string;
          position: number;
          recipe_id: string;
          step_id: string;
        };
        ComputedFields: never;
        Insert: {
          item_id: string;
          position?: number;
          recipe_id: string;
          step_id: string;
        };
        Update: {
          item_id?: string;
          position?: number;
          recipe_id?: string;
          step_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "catalog_recipe_step_ingredients_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "catalog_recipe_component_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_recipe_step_ingredients_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "catalog_recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_recipe_step_ingredients_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "localized_catalog_recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_recipe_step_ingredients_step_id_fkey";
            columns: ["step_id"];
            isOneToOne: false;
            referencedRelation: "catalog_recipe_steps";
            referencedColumns: ["id"];
          },
        ];
      };
      catalog_recipe_steps: {
        Row: {
          created_at: string;
          id: string;
          position: number;
          recipe_id: string;
          text: string;
          timer_minutes: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          position: number;
          recipe_id: string;
          text: string;
          timer_minutes?: number | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          position?: number;
          recipe_id?: string;
          text?: string;
          timer_minutes?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "catalog_recipe_steps_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "catalog_recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_recipe_steps_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "localized_catalog_recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      catalog_recipe_texts: {
        Row: {
          content: NonNullable<Json>;
          locale: string;
          recipe_id: string;
          source_version: number;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          content: NonNullable<Json>;
          locale: string;
          recipe_id: string;
          source_version: number;
          title: string;
        };
        Update: {
          content?: NonNullable<Json>;
          locale?: string;
          recipe_id?: string;
          source_version?: number;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "catalog_recipe_texts_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "catalog_recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_recipe_texts_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "localized_catalog_recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_recipe_texts_recipe_id_source_version_fkey";
            columns: ["recipe_id", "source_version"];
            isOneToOne: false;
            referencedRelation: "recipe_editor_drafts";
            referencedColumns: ["recipe_id", "version"];
          },
          {
            foreignKeyName: "catalog_recipe_texts_recipe_id_source_version_fkey";
            columns: ["recipe_id", "source_version"];
            isOneToOne: false;
            referencedRelation: "recipe_editor_versions";
            referencedColumns: ["recipe_id", "version"];
          },
        ];
      };
      catalog_recipes: {
        Row: {
          air_fryer_temperature_f: number | null;
          air_fryer_time_minutes: number | null;
          batch_prep_tips: string[];
          cheap_tips: string[];
          cook_time_minutes: number | null;
          created_at: string;
          crispiness_level: string | null;
          default_servings: number;
          dietary_tags: string[];
          difficulty: string | null;
          dish_types: string[];
          dorm_friendly: boolean | null;
          external_id: string;
          hashtags: string[];
          healthier_tips: string[];
          id: string;
          instructions: string | null;
          meal_prep_friendly: boolean | null;
          optional_add_ins: string[];
          prep_time_minutes: number | null;
          published_at: string | null;
          reheating_instructions: string | null;
          slug: string;
          sort_order: number;
          source_url: string | null;
          status: string;
          storage_instructions: string | null;
          substitutions: NonNullable<Json>;
          title: string;
          updated_at: string;
          variant_group: string | null;
          variant_type: string | null;
          why_cheap: string | null;
        };
        ComputedFields: never;
        Insert: {
          air_fryer_temperature_f?: number | null;
          air_fryer_time_minutes?: number | null;
          batch_prep_tips?: string[];
          cheap_tips?: string[];
          cook_time_minutes?: number | null;
          created_at?: string;
          crispiness_level?: string | null;
          default_servings?: number;
          dietary_tags?: string[];
          difficulty?: string | null;
          dish_types?: string[];
          dorm_friendly?: boolean | null;
          external_id: string;
          hashtags?: string[];
          healthier_tips?: string[];
          id?: string;
          instructions?: string | null;
          meal_prep_friendly?: boolean | null;
          optional_add_ins?: string[];
          prep_time_minutes?: number | null;
          published_at?: string | null;
          reheating_instructions?: string | null;
          slug: string;
          sort_order?: number;
          source_url?: string | null;
          status?: string;
          storage_instructions?: string | null;
          substitutions?: NonNullable<Json>;
          title: string;
          updated_at?: string;
          variant_group?: string | null;
          variant_type?: string | null;
          why_cheap?: string | null;
        };
        Update: {
          air_fryer_temperature_f?: number | null;
          air_fryer_time_minutes?: number | null;
          batch_prep_tips?: string[];
          cheap_tips?: string[];
          cook_time_minutes?: number | null;
          created_at?: string;
          crispiness_level?: string | null;
          default_servings?: number;
          dietary_tags?: string[];
          difficulty?: string | null;
          dish_types?: string[];
          dorm_friendly?: boolean | null;
          external_id?: string;
          hashtags?: string[];
          healthier_tips?: string[];
          id?: string;
          instructions?: string | null;
          meal_prep_friendly?: boolean | null;
          optional_add_ins?: string[];
          prep_time_minutes?: number | null;
          published_at?: string | null;
          reheating_instructions?: string | null;
          slug?: string;
          sort_order?: number;
          source_url?: string | null;
          status?: string;
          storage_instructions?: string | null;
          substitutions?: NonNullable<Json>;
          title?: string;
          updated_at?: string;
          variant_group?: string | null;
          variant_type?: string | null;
          why_cheap?: string | null;
        };
        Relationships: [];
      };
      child_profile_food_rules: {
        Row: {
          allergy_codes: string[];
          child_profile_id: string;
          created_at: string;
          custom_allergies: string[];
          custom_intolerances: string[];
          disliked_foods: string[];
          health_consent_version: number | null;
          health_decided_at: string | null;
          health_decided_by: string | null;
          intolerance_codes: string[];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          allergy_codes?: string[];
          child_profile_id: string;
          created_at?: string;
          custom_allergies?: string[];
          custom_intolerances?: string[];
          disliked_foods?: string[];
          health_consent_version?: number | null;
          health_decided_at?: string | null;
          health_decided_by?: string | null;
          intolerance_codes?: string[];
          updated_at?: string;
        };
        Update: {
          allergy_codes?: string[];
          child_profile_id?: string;
          created_at?: string;
          custom_allergies?: string[];
          custom_intolerances?: string[];
          disliked_foods?: string[];
          health_consent_version?: number | null;
          health_decided_at?: string | null;
          health_decided_by?: string | null;
          intolerance_codes?: string[];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "child_profile_food_rules_child_profile_id_fkey";
            columns: ["child_profile_id"];
            isOneToOne: true;
            referencedRelation: "child_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      child_profiles: {
        Row: {
          birth_date: string | null;
          created_at: string;
          display_name: string;
          height_cm: number | null;
          household_id: string;
          id: string;
          managed_by: string | null;
          sex: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          birth_date?: string | null;
          created_at?: string;
          display_name: string;
          height_cm?: number | null;
          household_id: string;
          id?: string;
          managed_by?: string | null;
          sex?: string | null;
          updated_at?: string;
        };
        Update: {
          birth_date?: string | null;
          created_at?: string;
          display_name?: string;
          height_cm?: number | null;
          household_id?: string;
          id?: string;
          managed_by?: string | null;
          sex?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "child_profiles_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "child_profiles_managed_by_fkey";
            columns: ["managed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      cooking_sessions: {
        Row: {
          actor_account_id: string | null;
          completed_at: string;
          created_at: string;
          domain_day: string;
          evidence_id: string | null;
          household_id: string;
          id: string;
          last_operation_id: string | null;
          recipe_id: string;
          source_revision: number;
          started_at: string;
          state: string;
          sync_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          actor_account_id?: string | null;
          completed_at: string;
          created_at?: string;
          domain_day: string;
          evidence_id?: string | null;
          household_id: string;
          id: string;
          last_operation_id?: string | null;
          recipe_id: string;
          source_revision?: number;
          started_at: string;
          state: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Update: {
          actor_account_id?: string | null;
          completed_at?: string;
          created_at?: string;
          domain_day?: string;
          evidence_id?: string | null;
          household_id?: string;
          id?: string;
          last_operation_id?: string | null;
          recipe_id?: string;
          source_revision?: number;
          started_at?: string;
          state?: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cooking_sessions_actor_account_id_fkey";
            columns: ["actor_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cooking_sessions_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cooking_sessions_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      diary_consents: {
        Row: {
          granted: boolean;
          updated_at: string;
          user_id: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          granted: boolean;
          updated_at?: string;
          user_id: string;
          version: number;
        };
        Update: {
          granted?: boolean;
          updated_at?: string;
          user_id?: string;
          version?: number;
        };
        Relationships: [];
      };
      exercises: {
        Row: {
          category: string;
          created_at: string;
          id: string;
          is_custom: boolean;
          muscle_group: string | null;
          name: string;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          category?: string;
          created_at?: string;
          id?: string;
          is_custom?: boolean;
          muscle_group?: string | null;
          name: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          category?: string;
          created_at?: string;
          id?: string;
          is_custom?: boolean;
          muscle_group?: string | null;
          name?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "exercises_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      fasting_sessions: {
        Row: {
          child_profile_id: string | null;
          created_at: string;
          deleted_at: string | null;
          ended_at: string | null;
          id: string;
          notes: string | null;
          protocol: string;
          started_at: string;
          target_duration_minutes: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          child_profile_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          ended_at?: string | null;
          id?: string;
          notes?: string | null;
          protocol?: string;
          started_at?: string;
          target_duration_minutes: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          child_profile_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          ended_at?: string | null;
          id?: string;
          notes?: string | null;
          protocol?: string;
          started_at?: string;
          target_duration_minutes?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fasting_sessions_child_profile_id_fkey";
            columns: ["child_profile_id"];
            isOneToOne: false;
            referencedRelation: "child_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fasting_sessions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      favorite_brochure_stores: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          id: string;
          store_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          store_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          store_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "favorite_brochure_stores_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "brochure_stores";
            referencedColumns: ["id"];
          },
        ];
      };
      feedback_messages: {
        Row: {
          author_id: string | null;
          author_type: string;
          body: string;
          created_at: string;
          id: string;
          ticket_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          author_type: string;
          body: string;
          created_at?: string;
          id?: string;
          ticket_id: string;
        };
        Update: {
          author_id?: string | null;
          author_type?: string;
          body?: string;
          created_at?: string;
          id?: string;
          ticket_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "feedback_messages_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feedback_messages_ticket_id_fkey";
            columns: ["ticket_id"];
            isOneToOne: false;
            referencedRelation: "feedback_tickets";
            referencedColumns: ["id"];
          },
        ];
      };
      feedback_tickets: {
        Row: {
          created_at: string;
          id: string;
          report_household_id: string | null;
          report_kind: string | null;
          report_subtarget_id: string | null;
          report_target_id: string | null;
          status: string;
          subject: string;
          ticket_number: number;
          type: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          report_household_id?: string | null;
          report_kind?: string | null;
          report_subtarget_id?: string | null;
          report_target_id?: string | null;
          status?: string;
          subject: string;
          ticket_number?: never;
          type: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          report_household_id?: string | null;
          report_kind?: string | null;
          report_subtarget_id?: string | null;
          report_target_id?: string | null;
          status?: string;
          subject?: string;
          ticket_number?: never;
          type?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "feedback_tickets_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      food_entries: {
        Row: {
          carbs_g: number | null;
          child_profile_id: string | null;
          created_at: string;
          deleted_at: string | null;
          fat_g: number | null;
          fiber_g: number | null;
          id: string;
          kcal: number | null;
          logged_at: string;
          logged_on: string;
          meal_log_id: string | null;
          meal_type: string;
          name: string;
          product_id: string | null;
          protein_g: number | null;
          quantity: number;
          unit: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          carbs_g?: number | null;
          child_profile_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          fat_g?: number | null;
          fiber_g?: number | null;
          id?: string;
          kcal?: number | null;
          logged_at?: string;
          logged_on?: string;
          meal_log_id?: string | null;
          meal_type: string;
          name: string;
          product_id?: string | null;
          protein_g?: number | null;
          quantity: number;
          unit?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          carbs_g?: number | null;
          child_profile_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          fat_g?: number | null;
          fiber_g?: number | null;
          id?: string;
          kcal?: number | null;
          logged_at?: string;
          logged_on?: string;
          meal_log_id?: string | null;
          meal_type?: string;
          name?: string;
          product_id?: string | null;
          protein_g?: number | null;
          quantity?: number;
          unit?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "food_entries_child_profile_id_fkey";
            columns: ["child_profile_id"];
            isOneToOne: false;
            referencedRelation: "child_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "food_entries_meal_log_id_fkey";
            columns: ["meal_log_id"];
            isOneToOne: false;
            referencedRelation: "private_meal_logs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "food_entries_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "food_entries_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      food_ingredient_aliases: {
        Row: {
          alias: string;
          confidence: string;
          created_at: string;
          id: string;
          ingredient_id: string;
          license: string;
          locale: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          source: string;
          source_id: string;
          source_url: string;
          source_version: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          alias: string;
          confidence: string;
          created_at?: string;
          id?: string;
          ingredient_id: string;
          license: string;
          locale?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          source: string;
          source_id: string;
          source_url: string;
          source_version: string;
          updated_at?: string;
        };
        Update: {
          alias?: string;
          confidence?: string;
          created_at?: string;
          id?: string;
          ingredient_id?: string;
          license?: string;
          locale?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          source?: string;
          source_id?: string;
          source_url?: string;
          source_version?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "food_ingredient_aliases_ingredient_id_fkey";
            columns: ["ingredient_id"];
            isOneToOne: false;
            referencedRelation: "food_ingredients";
            referencedColumns: ["id"];
          },
        ];
      };
      food_ingredients: {
        Row: {
          canonical_name: string;
          created_at: string;
          id: string;
          revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          canonical_name: string;
          created_at?: string;
          id?: string;
          revision?: number;
          updated_at?: string;
        };
        Update: {
          canonical_name?: string;
          created_at?: string;
          id?: string;
          revision?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      fridge_items: {
        Row: {
          added_by: string | null;
          created_at: string;
          deleted_at: string | null;
          expiry_date: string | null;
          expiry_user_set: boolean;
          household_id: string;
          id: string;
          location_id: string | null;
          name: string;
          opened_at: string | null;
          package_size: number | null;
          package_size_unit: string | null;
          product_id: string | null;
          quantity: number;
          unit: string;
          updated_at: string;
          vacuum_sealed: boolean;
        };
        ComputedFields: never;
        Insert: {
          added_by?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          expiry_date?: string | null;
          expiry_user_set?: boolean;
          household_id: string;
          id?: string;
          location_id?: string | null;
          name: string;
          opened_at?: string | null;
          package_size?: number | null;
          package_size_unit?: string | null;
          product_id?: string | null;
          quantity?: number;
          unit?: string;
          updated_at?: string;
          vacuum_sealed?: boolean;
        };
        Update: {
          added_by?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          expiry_date?: string | null;
          expiry_user_set?: boolean;
          household_id?: string;
          id?: string;
          location_id?: string | null;
          name?: string;
          opened_at?: string | null;
          package_size?: number | null;
          package_size_unit?: string | null;
          product_id?: string | null;
          quantity?: number;
          unit?: string;
          updated_at?: string;
          vacuum_sealed?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "fridge_items_added_by_fkey";
            columns: ["added_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fridge_items_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fridge_items_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "storage_locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fridge_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_account_timezone_versions: {
        Row: {
          created_at: string;
          effective_at: string;
          id: string;
          owner_account_id: string;
          sync_revision: number;
          timezone_name: string;
          timezone_revision: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          effective_at: string;
          id?: string;
          owner_account_id: string;
          sync_revision?: number;
          timezone_name: string;
          timezone_revision: number;
        };
        Update: {
          created_at?: string;
          effective_at?: string;
          id?: string;
          owner_account_id?: string;
          sync_revision?: number;
          timezone_name?: string;
          timezone_revision?: number;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_account_timezone_versions_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_achievement_definitions: {
        Row: {
          allowed_source_types: string[];
          created_at: string;
          definition_id: string;
          definition_version: number;
          effective_at: string;
          id: string;
          sync_revision: number;
          threshold: number;
          unit: string;
        };
        ComputedFields: never;
        Insert: {
          allowed_source_types: string[];
          created_at?: string;
          definition_id: string;
          definition_version: number;
          effective_at?: string;
          id?: string;
          sync_revision?: number;
          threshold: number;
          unit: string;
        };
        Update: {
          allowed_source_types?: string[];
          created_at?: string;
          definition_id?: string;
          definition_version?: number;
          effective_at?: string;
          id?: string;
          sync_revision?: number;
          threshold?: number;
          unit?: string;
        };
        Relationships: [];
      };
      gamification_achievement_states: {
        Row: {
          created_at: string;
          definition_id: string;
          definition_version: number;
          id: string;
          owner_account_id: string;
          projection_revision: number;
          state: string;
          sync_revision: number;
          unlocked_at: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          definition_id: string;
          definition_version: number;
          id?: string;
          owner_account_id: string;
          projection_revision?: number;
          state: string;
          sync_revision?: number;
          unlocked_at?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          definition_id?: string;
          definition_version?: number;
          id?: string;
          owner_account_id?: string;
          projection_revision?: number;
          state?: string;
          sync_revision?: number;
          unlocked_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_achievement_states_definition_fk";
            columns: ["definition_id", "definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_achievement_definitions";
            referencedColumns: ["definition_id", "definition_version"];
          },
          {
            foreignKeyName: "gamification_achievement_states_definition_fk";
            columns: ["definition_id", "definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_achievement_definitions_v";
            referencedColumns: ["definition_id", "definition_version"];
          },
          {
            foreignKeyName: "gamification_achievement_states_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_command_results: {
        Row: {
          accepted_at: string;
          actor_account_id: string;
          command_kind: string;
          id: string;
          normalized_command: NonNullable<Json>;
          operation_id: string;
          payload_digest: string;
          result_code: string;
          result_payload: NonNullable<Json>;
          sync_revision: number;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string;
          actor_account_id: string;
          command_kind: string;
          id?: string;
          normalized_command?: NonNullable<Json>;
          operation_id: string;
          payload_digest: string;
          result_code?: string;
          result_payload?: NonNullable<Json>;
          sync_revision?: number;
        };
        Update: {
          accepted_at?: string;
          actor_account_id?: string;
          command_kind?: string;
          id?: string;
          normalized_command?: NonNullable<Json>;
          operation_id?: string;
          payload_digest?: string;
          result_code?: string;
          result_payload?: NonNullable<Json>;
          sync_revision?: number;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_command_results_actor_account_id_fkey";
            columns: ["actor_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_household_activity_tiers: {
        Row: {
          classified_at: string;
          household_id: string;
          id: string;
          source_type: string;
          target: number;
          tier: string;
          valid_month: string;
          weekly_average: number;
        };
        ComputedFields: never;
        Insert: {
          classified_at?: string;
          household_id: string;
          id?: string;
          source_type: string;
          target: number;
          tier: string;
          valid_month: string;
          weekly_average: number;
        };
        Update: {
          classified_at?: string;
          household_id?: string;
          id?: string;
          source_type?: string;
          target?: number;
          tier?: string;
          valid_month?: string;
          weekly_average?: number;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_household_activity_tiers_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_household_challenge_definitions: {
        Row: {
          allowed_source_types: string[];
          created_at: string;
          definition_id: string;
          definition_version: number;
          effective_at: string;
          end_at: string;
          id: string;
          rule_payload: NonNullable<Json>;
          start_at: string;
          sync_revision: number;
          target: number;
          timezone_basis: string;
          unit: string;
        };
        ComputedFields: never;
        Insert: {
          allowed_source_types: string[];
          created_at?: string;
          definition_id: string;
          definition_version: number;
          effective_at?: string;
          end_at?: string;
          id?: string;
          rule_payload?: NonNullable<Json>;
          start_at?: string;
          sync_revision?: number;
          target: number;
          timezone_basis?: string;
          unit: string;
        };
        Update: {
          allowed_source_types?: string[];
          created_at?: string;
          definition_id?: string;
          definition_version?: number;
          effective_at?: string;
          end_at?: string;
          id?: string;
          rule_payload?: NonNullable<Json>;
          start_at?: string;
          sync_revision?: number;
          target?: number;
          timezone_basis?: string;
          unit?: string;
        };
        Relationships: [];
      };
      gamification_household_challenge_inputs: {
        Row: {
          created_at: string;
          event_id: string;
          household_id: string;
          id: string;
          instance_id: string;
          projection_revision: number;
          state: string;
          sync_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          event_id: string;
          household_id: string;
          id?: string;
          instance_id: string;
          projection_revision?: number;
          state: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          event_id?: string;
          household_id?: string;
          id?: string;
          instance_id?: string;
          projection_revision?: number;
          state?: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_household_challenge_inputs_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_household_challenge_inputs_instance_id_fkey";
            columns: ["instance_id"];
            isOneToOne: false;
            referencedRelation: "gamification_household_challenge_instances";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_household_challenge_instances: {
        Row: {
          allowed_source_types: string[];
          created_at: string;
          definition_id: string;
          definition_version: number;
          end_at: string;
          frozen_at: string | null;
          household_id: string;
          id: string;
          last_operation_id: string | null;
          progress: number;
          projection_revision: number;
          rule_payload: NonNullable<Json>;
          start_at: string;
          state: string;
          sync_revision: number;
          target: number;
          timezone_basis: string;
          timezone_name: string;
          unit: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          allowed_source_types?: string[];
          created_at?: string;
          definition_id: string;
          definition_version: number;
          end_at: string;
          frozen_at?: string | null;
          household_id: string;
          id?: string;
          last_operation_id?: string | null;
          progress?: number;
          projection_revision?: number;
          rule_payload?: NonNullable<Json>;
          start_at: string;
          state: string;
          sync_revision?: number;
          target: number;
          timezone_basis?: string;
          timezone_name: string;
          unit: string;
          updated_at?: string;
        };
        Update: {
          allowed_source_types?: string[];
          created_at?: string;
          definition_id?: string;
          definition_version?: number;
          end_at?: string;
          frozen_at?: string | null;
          household_id?: string;
          id?: string;
          last_operation_id?: string | null;
          progress?: number;
          projection_revision?: number;
          rule_payload?: NonNullable<Json>;
          start_at?: string;
          state?: string;
          sync_revision?: number;
          target?: number;
          timezone_basis?: string;
          timezone_name?: string;
          unit?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_household_challenge_instances_definition_fk";
            columns: ["definition_id", "definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_household_challenge_definitions";
            referencedColumns: ["definition_id", "definition_version"];
          },
          {
            foreignKeyName: "gamification_household_challenge_instances_definition_fk";
            columns: ["definition_id", "definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_household_challenge_definitions_v";
            referencedColumns: ["definition_id", "definition_version"];
          },
          {
            foreignKeyName: "gamification_household_challenge_instances_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_household_evidence: {
        Row: {
          action: string;
          actor_account_id: string | null;
          created_at: string;
          domain_day: string;
          household_id: string;
          id: string;
          occurred_at: string;
          operation_id: string;
          payload: NonNullable<Json>;
          projection_state: string;
          source_completion_id: string;
          source_definition_version: number;
          source_revision: number | null;
          source_type: string;
          sync_revision: number;
          timezone_revision: number;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_account_id?: string | null;
          created_at?: string;
          domain_day: string;
          household_id: string;
          id?: string;
          occurred_at: string;
          operation_id: string;
          payload?: NonNullable<Json>;
          projection_state?: string;
          source_completion_id: string;
          source_definition_version: number;
          source_revision?: number | null;
          source_type: string;
          sync_revision?: number;
          timezone_revision?: number;
        };
        Update: {
          action?: string;
          actor_account_id?: string | null;
          created_at?: string;
          domain_day?: string;
          household_id?: string;
          id?: string;
          occurred_at?: string;
          operation_id?: string;
          payload?: NonNullable<Json>;
          projection_state?: string;
          source_completion_id?: string;
          source_definition_version?: number;
          source_revision?: number | null;
          source_type?: string;
          sync_revision?: number;
          timezone_revision?: number;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_household_evidence_actor_account_id_fkey";
            columns: ["actor_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_household_evidence_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_household_evidence_source_definition_fk";
            columns: ["source_type", "source_definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_source_definitions";
            referencedColumns: ["source_type", "version"];
          },
          {
            foreignKeyName: "gamification_household_evidence_source_definition_fk";
            columns: ["source_type", "source_definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_source_definitions_v";
            referencedColumns: ["source_type", "version"];
          },
        ];
      };
      gamification_household_intervals: {
        Row: {
          ended_at: string | null;
          household_id: string;
          id: string;
          owner_account_id: string;
          start_revision: number;
          started_at: string;
          sync_revision: number;
          timezone_revision: number;
        };
        ComputedFields: never;
        Insert: {
          ended_at?: string | null;
          household_id: string;
          id?: string;
          owner_account_id: string;
          start_revision: number;
          started_at: string;
          sync_revision?: number;
          timezone_revision: number;
        };
        Update: {
          ended_at?: string | null;
          household_id?: string;
          id?: string;
          owner_account_id?: string;
          start_revision?: number;
          started_at?: string;
          sync_revision?: number;
          timezone_revision?: number;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_household_intervals_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_household_intervals_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_household_outcome_events: {
        Row: {
          domain_day: string;
          event_id: string;
          household_id: string;
          id: string;
          occurred_at: string;
          source_type: string;
          state: string;
          sync_revision: number;
        };
        ComputedFields: never;
        Insert: {
          domain_day: string;
          event_id: string;
          household_id: string;
          id?: string;
          occurred_at: string;
          source_type: string;
          state: string;
          sync_revision?: number;
        };
        Update: {
          domain_day?: string;
          event_id?: string;
          household_id?: string;
          id?: string;
          occurred_at?: string;
          source_type?: string;
          state?: string;
          sync_revision?: number;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_household_outcome_events_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_household_participation: {
        Row: {
          created_at: string;
          effective_at: string;
          household_id: string;
          id: string;
          last_operation_id: string | null;
          owner_account_id: string;
          participation_revision: number;
          state: string;
          sync_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          effective_at?: string;
          household_id: string;
          id?: string;
          last_operation_id?: string | null;
          owner_account_id: string;
          participation_revision?: number;
          state?: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          effective_at?: string;
          household_id?: string;
          id?: string;
          last_operation_id?: string | null;
          owner_account_id?: string;
          participation_revision?: number;
          state?: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_household_participation_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_household_participation_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_household_progress_weeks: {
        Row: {
          active_days: number;
          cooking_session_count: number;
          created_at: string;
          household_id: string;
          id: string;
          inventory_consume_count: number;
          meal_plan_count: number;
          projection_revision: number;
          recipe_contribution_count: number;
          shopping_run_count: number;
          sync_revision: number;
          updated_at: string;
          week_start: string;
        };
        ComputedFields: never;
        Insert: {
          active_days?: number;
          cooking_session_count?: number;
          created_at?: string;
          household_id: string;
          id?: string;
          inventory_consume_count?: number;
          meal_plan_count?: number;
          projection_revision?: number;
          recipe_contribution_count?: number;
          shopping_run_count?: number;
          sync_revision?: number;
          updated_at?: string;
          week_start: string;
        };
        Update: {
          active_days?: number;
          cooking_session_count?: number;
          created_at?: string;
          household_id?: string;
          id?: string;
          inventory_consume_count?: number;
          meal_plan_count?: number;
          projection_revision?: number;
          recipe_contribution_count?: number;
          shopping_run_count?: number;
          sync_revision?: number;
          updated_at?: string;
          week_start?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_household_progress_weeks_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_household_timezone_versions: {
        Row: {
          created_at: string;
          effective_at: string;
          household_id: string;
          id: string;
          sync_revision: number;
          timezone_name: string;
          timezone_revision: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          effective_at: string;
          household_id: string;
          id?: string;
          sync_revision?: number;
          timezone_name: string;
          timezone_revision: number;
        };
        Update: {
          created_at?: string;
          effective_at?: string;
          household_id?: string;
          id?: string;
          sync_revision?: number;
          timezone_name?: string;
          timezone_revision?: number;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_household_timezone_versions_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_legacy_migrations: {
        Row: {
          decided_at: string;
          decision: string;
          id: string;
          legacy_best: number | null;
          legacy_count: number | null;
          legacy_last_date: string | null;
          owner_account_id: string;
          sync_revision: number;
        };
        ComputedFields: never;
        Insert: {
          decided_at?: string;
          decision: string;
          id?: string;
          legacy_best?: number | null;
          legacy_count?: number | null;
          legacy_last_date?: string | null;
          owner_account_id: string;
          sync_revision?: number;
        };
        Update: {
          decided_at?: string;
          decision?: string;
          id?: string;
          legacy_best?: number | null;
          legacy_count?: number | null;
          legacy_last_date?: string | null;
          owner_account_id?: string;
          sync_revision?: number;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_legacy_migrations_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_personal_active_days: {
        Row: {
          created_at: string;
          domain_day: string;
          id: string;
          owner_account_id: string;
          projection_revision: number;
          state: string;
          sync_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          domain_day: string;
          id?: string;
          owner_account_id: string;
          projection_revision?: number;
          state: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          domain_day?: string;
          id?: string;
          owner_account_id?: string;
          projection_revision?: number;
          state?: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_personal_active_days_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_personal_contributions: {
        Row: {
          created_at: string;
          household_id: string;
          id: string;
          outcome_id: string;
          owner_account_id: string;
          projection_revision: number;
          state: string;
          sync_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          household_id: string;
          id?: string;
          outcome_id: string;
          owner_account_id: string;
          projection_revision?: number;
          state: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          household_id?: string;
          id?: string;
          outcome_id?: string;
          owner_account_id?: string;
          projection_revision?: number;
          state?: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_personal_contributions_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_personal_contributions_outcome_id_fkey";
            columns: ["outcome_id"];
            isOneToOne: false;
            referencedRelation: "gamification_private_source_outcomes_v";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_personal_contributions_outcome_id_fkey";
            columns: ["outcome_id"];
            isOneToOne: false;
            referencedRelation: "gamification_source_outcomes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_personal_contributions_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_personal_intervals: {
        Row: {
          ended_at: string | null;
          id: string;
          owner_account_id: string;
          start_revision: number;
          started_at: string;
          sync_revision: number;
          timezone_revision: number;
        };
        ComputedFields: never;
        Insert: {
          ended_at?: string | null;
          id?: string;
          owner_account_id: string;
          start_revision: number;
          started_at: string;
          sync_revision?: number;
          timezone_revision: number;
        };
        Update: {
          ended_at?: string | null;
          id?: string;
          owner_account_id?: string;
          start_revision?: number;
          started_at?: string;
          sync_revision?: number;
          timezone_revision?: number;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_personal_intervals_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_personal_participation: {
        Row: {
          created_at: string;
          effective_at: string;
          id: string;
          last_operation_id: string | null;
          owner_account_id: string;
          participation_revision: number;
          personal_reset_revision: number;
          state: string;
          sync_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          effective_at?: string;
          id?: string;
          last_operation_id?: string | null;
          owner_account_id: string;
          participation_revision?: number;
          personal_reset_revision?: number;
          state?: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          effective_at?: string;
          id?: string;
          last_operation_id?: string | null;
          owner_account_id?: string;
          participation_revision?: number;
          personal_reset_revision?: number;
          state?: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_personal_participation_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_personal_streaks: {
        Row: {
          best_streak: number;
          created_at: string;
          current_streak: number;
          fold_revision: number;
          id: string;
          owner_account_id: string;
          projection_revision: number;
          sync_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          best_streak?: number;
          created_at?: string;
          current_streak?: number;
          fold_revision?: number;
          id?: string;
          owner_account_id: string;
          projection_revision?: number;
          sync_revision?: number;
          updated_at?: string;
        };
        Update: {
          best_streak?: number;
          created_at?: string;
          current_streak?: number;
          fold_revision?: number;
          id?: string;
          owner_account_id?: string;
          projection_revision?: number;
          sync_revision?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_personal_streaks_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_private_challenge_definitions: {
        Row: {
          allowed_source_types: string[];
          created_at: string;
          definition_id: string;
          definition_version: number;
          effective_at: string;
          end_at: string;
          id: string;
          rule_payload: NonNullable<Json>;
          start_at: string;
          sync_revision: number;
          target: number;
          timezone_basis: string;
          unit: string;
        };
        ComputedFields: never;
        Insert: {
          allowed_source_types: string[];
          created_at?: string;
          definition_id: string;
          definition_version: number;
          effective_at?: string;
          end_at?: string;
          id?: string;
          rule_payload?: NonNullable<Json>;
          start_at?: string;
          sync_revision?: number;
          target: number;
          timezone_basis?: string;
          unit: string;
        };
        Update: {
          allowed_source_types?: string[];
          created_at?: string;
          definition_id?: string;
          definition_version?: number;
          effective_at?: string;
          end_at?: string;
          id?: string;
          rule_payload?: NonNullable<Json>;
          start_at?: string;
          sync_revision?: number;
          target?: number;
          timezone_basis?: string;
          unit?: string;
        };
        Relationships: [];
      };
      gamification_private_challenge_inputs: {
        Row: {
          created_at: string;
          id: string;
          instance_id: string;
          owner_account_id: string;
          projection_revision: number;
          source_outcome_id: string;
          state: string;
          sync_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          instance_id: string;
          owner_account_id: string;
          projection_revision?: number;
          source_outcome_id: string;
          state: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          instance_id?: string;
          owner_account_id?: string;
          projection_revision?: number;
          source_outcome_id?: string;
          state?: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_private_challenge_inputs_instance_id_fkey";
            columns: ["instance_id"];
            isOneToOne: false;
            referencedRelation: "gamification_private_challenge_instances";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_private_challenge_inputs_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_private_challenge_inputs_source_outcome_id_fkey";
            columns: ["source_outcome_id"];
            isOneToOne: false;
            referencedRelation: "gamification_private_source_outcomes_v";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_private_challenge_inputs_source_outcome_id_fkey";
            columns: ["source_outcome_id"];
            isOneToOne: false;
            referencedRelation: "gamification_source_outcomes";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_private_challenge_instances: {
        Row: {
          allowed_source_types: string[];
          created_at: string;
          definition_id: string;
          definition_version: number;
          end_at: string;
          frozen_at: string | null;
          id: string;
          last_operation_id: string | null;
          owner_account_id: string;
          progress: number;
          projection_revision: number;
          rule_payload: NonNullable<Json>;
          start_at: string;
          state: string;
          sync_revision: number;
          target: number;
          timezone_basis: string;
          timezone_name: string;
          unit: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          allowed_source_types?: string[];
          created_at?: string;
          definition_id: string;
          definition_version: number;
          end_at: string;
          frozen_at?: string | null;
          id?: string;
          last_operation_id?: string | null;
          owner_account_id: string;
          progress?: number;
          projection_revision?: number;
          rule_payload?: NonNullable<Json>;
          start_at: string;
          state: string;
          sync_revision?: number;
          target: number;
          timezone_basis?: string;
          timezone_name: string;
          unit: string;
          updated_at?: string;
        };
        Update: {
          allowed_source_types?: string[];
          created_at?: string;
          definition_id?: string;
          definition_version?: number;
          end_at?: string;
          frozen_at?: string | null;
          id?: string;
          last_operation_id?: string | null;
          owner_account_id?: string;
          progress?: number;
          projection_revision?: number;
          rule_payload?: NonNullable<Json>;
          start_at?: string;
          state?: string;
          sync_revision?: number;
          target?: number;
          timezone_basis?: string;
          timezone_name?: string;
          unit?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_private_challenge_instances_definition_fk";
            columns: ["definition_id", "definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_private_challenge_definitions";
            referencedColumns: ["definition_id", "definition_version"];
          },
          {
            foreignKeyName: "gamification_private_challenge_instances_definition_fk";
            columns: ["definition_id", "definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_private_challenge_definitions_v";
            referencedColumns: ["definition_id", "definition_version"];
          },
          {
            foreignKeyName: "gamification_private_challenge_instances_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_private_evidence: {
        Row: {
          action: string;
          created_at: string;
          domain_day: string;
          id: string;
          occurred_at: string;
          operation_id: string;
          owner_account_id: string;
          payload: NonNullable<Json>;
          projection_state: string;
          source_completion_id: string;
          source_definition_version: number;
          source_revision: number | null;
          source_type: string;
          sync_revision: number;
          timezone_revision: number;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          created_at?: string;
          domain_day: string;
          id?: string;
          occurred_at: string;
          operation_id: string;
          owner_account_id: string;
          payload?: NonNullable<Json>;
          projection_state?: string;
          source_completion_id: string;
          source_definition_version?: number;
          source_revision?: number | null;
          source_type?: string;
          sync_revision?: number;
          timezone_revision?: number;
        };
        Update: {
          action?: string;
          created_at?: string;
          domain_day?: string;
          id?: string;
          occurred_at?: string;
          operation_id?: string;
          owner_account_id?: string;
          payload?: NonNullable<Json>;
          projection_state?: string;
          source_completion_id?: string;
          source_definition_version?: number;
          source_revision?: number | null;
          source_type?: string;
          sync_revision?: number;
          timezone_revision?: number;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_private_evidence_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_private_evidence_source_definition_fk";
            columns: ["source_type", "source_definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_source_definitions";
            referencedColumns: ["source_type", "version"];
          },
          {
            foreignKeyName: "gamification_private_evidence_source_definition_fk";
            columns: ["source_type", "source_definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_source_definitions_v";
            referencedColumns: ["source_type", "version"];
          },
        ];
      };
      gamification_projection_jobs: {
        Row: {
          attempts: number;
          created_at: string;
          household_evidence_id: string | null;
          id: string;
          last_error: string | null;
          next_attempt_at: string;
          private_evidence_id: string | null;
          status: string;
          sync_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          created_at?: string;
          household_evidence_id?: string | null;
          id?: string;
          last_error?: string | null;
          next_attempt_at?: string;
          private_evidence_id?: string | null;
          status?: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Update: {
          attempts?: number;
          created_at?: string;
          household_evidence_id?: string | null;
          id?: string;
          last_error?: string | null;
          next_attempt_at?: string;
          private_evidence_id?: string | null;
          status?: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_projection_jobs_household_evidence_id_fkey";
            columns: ["household_evidence_id"];
            isOneToOne: true;
            referencedRelation: "gamification_household_evidence";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_projection_jobs_private_evidence_id_fkey";
            columns: ["private_evidence_id"];
            isOneToOne: true;
            referencedRelation: "gamification_private_evidence";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_protection_days: {
        Row: {
          created_at: string;
          domain_day: string;
          id: string;
          owner_account_id: string;
          projection_revision: number;
          state: string;
          sync_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          domain_day: string;
          id?: string;
          owner_account_id: string;
          projection_revision?: number;
          state: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          domain_day?: string;
          id?: string;
          owner_account_id?: string;
          projection_revision?: number;
          state?: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_protection_days_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_protection_grants: {
        Row: {
          created_at: string;
          household_id: string | null;
          id: string;
          owner_account_id: string;
          projection_revision: number;
          source_date: string | null;
          source_key: string;
          source_type: string;
          state: string;
          sync_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          household_id?: string | null;
          id?: string;
          owner_account_id: string;
          projection_revision?: number;
          source_date?: string | null;
          source_key: string;
          source_type: string;
          state?: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          household_id?: string | null;
          id?: string;
          owner_account_id?: string;
          projection_revision?: number;
          source_date?: string | null;
          source_key?: string;
          source_type?: string;
          state?: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_protection_grants_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_protection_grants_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_source_definitions: {
        Row: {
          completion_id_kind: string;
          created_at: string;
          effective_at: string;
          id: string;
          scope_type: string;
          source_type: string;
          sync_revision: number;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          completion_id_kind: string;
          created_at?: string;
          effective_at?: string;
          id?: string;
          scope_type: string;
          source_type: string;
          sync_revision?: number;
          version: number;
        };
        Update: {
          completion_id_kind?: string;
          created_at?: string;
          effective_at?: string;
          id?: string;
          scope_type?: string;
          source_type?: string;
          sync_revision?: number;
          version?: number;
        };
        Relationships: [];
      };
      gamification_source_operations: {
        Row: {
          accepted_at: string;
          action: string;
          actor_account_id: string;
          domain_day: string;
          id: string;
          logical_source_key: string | null;
          occurred_at: string;
          operation_id: string;
          payload_digest: string;
          result_state: string;
          scope_id: string;
          scope_type: string;
          source_completion_id: string;
          source_definition_version: number;
          source_revision: number;
          source_type: string;
          sync_revision: number;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string;
          action: string;
          actor_account_id: string;
          domain_day: string;
          id?: string;
          logical_source_key?: never;
          occurred_at: string;
          operation_id: string;
          payload_digest: string;
          result_state: string;
          scope_id: string;
          scope_type: string;
          source_completion_id: string;
          source_definition_version: number;
          source_revision: number;
          source_type: string;
          sync_revision?: number;
        };
        Update: {
          accepted_at?: string;
          action?: string;
          actor_account_id?: string;
          domain_day?: string;
          id?: string;
          logical_source_key?: never;
          occurred_at?: string;
          operation_id?: string;
          payload_digest?: string;
          result_state?: string;
          scope_id?: string;
          scope_type?: string;
          source_completion_id?: string;
          source_definition_version?: number;
          source_revision?: number;
          source_type?: string;
          sync_revision?: number;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_source_operations_actor_account_id_fkey";
            columns: ["actor_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_source_operations_source_definition_fk";
            columns: ["source_type", "source_definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_source_definitions";
            referencedColumns: ["source_type", "version"];
          },
          {
            foreignKeyName: "gamification_source_operations_source_definition_fk";
            columns: ["source_type", "source_definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_source_definitions_v";
            referencedColumns: ["source_type", "version"];
          },
        ];
      };
      gamification_source_outcomes: {
        Row: {
          actor_account_id: string | null;
          created_at: string;
          domain_day: string;
          evidence_id: string | null;
          id: string;
          last_operation_id: string;
          logical_source_key: string | null;
          occurred_at: string;
          scope_id: string;
          scope_type: string;
          source_completion_id: string;
          source_definition_version: number;
          source_revision: number;
          source_type: string;
          state: string;
          sync_revision: number;
          timezone_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          actor_account_id?: string | null;
          created_at?: string;
          domain_day: string;
          evidence_id?: string | null;
          id?: string;
          last_operation_id: string;
          logical_source_key?: never;
          occurred_at: string;
          scope_id: string;
          scope_type: string;
          source_completion_id: string;
          source_definition_version: number;
          source_revision: number;
          source_type: string;
          state: string;
          sync_revision?: number;
          timezone_revision: number;
          updated_at?: string;
        };
        Update: {
          actor_account_id?: string | null;
          created_at?: string;
          domain_day?: string;
          evidence_id?: string | null;
          id?: string;
          last_operation_id?: string;
          logical_source_key?: never;
          occurred_at?: string;
          scope_id?: string;
          scope_type?: string;
          source_completion_id?: string;
          source_definition_version?: number;
          source_revision?: number;
          source_type?: string;
          state?: string;
          sync_revision?: number;
          timezone_revision?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_source_outcomes_actor_account_id_fkey";
            columns: ["actor_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_source_outcomes_source_definition_fk";
            columns: ["source_type", "source_definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_source_definitions";
            referencedColumns: ["source_type", "version"];
          },
          {
            foreignKeyName: "gamification_source_outcomes_source_definition_fk";
            columns: ["source_type", "source_definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_source_definitions_v";
            referencedColumns: ["source_type", "version"];
          },
        ];
      };
      gamification_xp_grants: {
        Row: {
          awarded_xp: number;
          contribution_id: string | null;
          created_at: string;
          household_challenge_instance_id: string | null;
          id: string;
          owner_account_id: string;
          projection_revision: number;
          rule_id: string | null;
          rule_version: number | null;
          source_outcome_id: string | null;
          state: string;
          sync_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          awarded_xp: number;
          contribution_id?: string | null;
          created_at?: string;
          household_challenge_instance_id?: string | null;
          id?: string;
          owner_account_id: string;
          projection_revision?: number;
          rule_id?: string | null;
          rule_version?: number | null;
          source_outcome_id?: string | null;
          state: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Update: {
          awarded_xp?: number;
          contribution_id?: string | null;
          created_at?: string;
          household_challenge_instance_id?: string | null;
          id?: string;
          owner_account_id?: string;
          projection_revision?: number;
          rule_id?: string | null;
          rule_version?: number | null;
          source_outcome_id?: string | null;
          state?: string;
          sync_revision?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_xp_grants_contribution_id_fkey";
            columns: ["contribution_id"];
            isOneToOne: false;
            referencedRelation: "gamification_personal_contributions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_xp_grants_household_challenge_instance_fkey";
            columns: ["household_challenge_instance_id"];
            isOneToOne: false;
            referencedRelation: "gamification_household_challenge_instances";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_xp_grants_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_xp_grants_rule_fk";
            columns: ["rule_id", "rule_version"];
            isOneToOne: false;
            referencedRelation: "gamification_xp_rules";
            referencedColumns: ["rule_id", "rule_version"];
          },
          {
            foreignKeyName: "gamification_xp_grants_rule_fk";
            columns: ["rule_id", "rule_version"];
            isOneToOne: false;
            referencedRelation: "gamification_xp_rules_v";
            referencedColumns: ["rule_id", "rule_version"];
          },
          {
            foreignKeyName: "gamification_xp_grants_source_outcome_id_fkey";
            columns: ["source_outcome_id"];
            isOneToOne: false;
            referencedRelation: "gamification_private_source_outcomes_v";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_xp_grants_source_outcome_id_fkey";
            columns: ["source_outcome_id"];
            isOneToOne: false;
            referencedRelation: "gamification_source_outcomes";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_xp_rules: {
        Row: {
          allowed_source_types: string[];
          awarded_xp: number;
          created_at: string;
          effective_at: string;
          id: string;
          rule_id: string;
          rule_version: number;
          sync_revision: number;
        };
        ComputedFields: never;
        Insert: {
          allowed_source_types: string[];
          awarded_xp: number;
          created_at?: string;
          effective_at?: string;
          id?: string;
          rule_id: string;
          rule_version: number;
          sync_revision?: number;
        };
        Update: {
          allowed_source_types?: string[];
          awarded_xp?: number;
          created_at?: string;
          effective_at?: string;
          id?: string;
          rule_id?: string;
          rule_version?: number;
          sync_revision?: number;
        };
        Relationships: [];
      };
      glucose_entries: {
        Row: {
          child_profile_id: string | null;
          context: string | null;
          created_at: string;
          deleted_at: string | null;
          food_entry_id: string | null;
          glucose_value: number;
          id: string;
          measured_at: string;
          notes: string | null;
          unit: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          child_profile_id?: string | null;
          context?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          food_entry_id?: string | null;
          glucose_value: number;
          id?: string;
          measured_at?: string;
          notes?: string | null;
          unit?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          child_profile_id?: string | null;
          context?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          food_entry_id?: string | null;
          glucose_value?: number;
          id?: string;
          measured_at?: string;
          notes?: string | null;
          unit?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "glucose_entries_child_profile_id_fkey";
            columns: ["child_profile_id"];
            isOneToOne: false;
            referencedRelation: "child_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "glucose_entries_food_entry_id_fkey";
            columns: ["food_entry_id"];
            isOneToOne: false;
            referencedRelation: "food_entries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "glucose_entries_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      household_invites: {
        Row: {
          code: string;
          created_at: string;
          created_by: string;
          expires_at: string;
          household_id: string;
          id: string;
          max_uses: number;
          revoked_at: string | null;
          token: string;
          updated_at: string;
          uses: number;
        };
        ComputedFields: never;
        Insert: {
          code?: string;
          created_at?: string;
          created_by: string;
          expires_at?: string;
          household_id: string;
          id?: string;
          max_uses?: number;
          revoked_at?: string | null;
          token?: string;
          updated_at?: string;
          uses?: number;
        };
        Update: {
          code?: string;
          created_at?: string;
          created_by?: string;
          expires_at?: string;
          household_id?: string;
          id?: string;
          max_uses?: number;
          revoked_at?: string | null;
          token?: string;
          updated_at?: string;
          uses?: number;
        };
        Relationships: [
          {
            foreignKeyName: "household_invites_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "household_invites_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      household_member_blocks: {
        Row: {
          blocked_by: string | null;
          created_at: string;
          household_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          blocked_by?: string | null;
          created_at?: string;
          household_id: string;
          user_id: string;
        };
        Update: {
          blocked_by?: string | null;
          created_at?: string;
          household_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "household_member_blocks_blocked_by_fkey";
            columns: ["blocked_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "household_member_blocks_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "household_member_blocks_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      household_members: {
        Row: {
          household_id: string;
          joined_at: string;
          role: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          household_id: string;
          joined_at?: string;
          role?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          household_id?: string;
          joined_at?: string;
          role?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "household_members_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "household_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      households: {
        Row: {
          ai_active: boolean;
          ai_expires_at: string | null;
          ai_subscriber_id: string | null;
          ai_updated_at: string | null;
          created_at: string;
          created_by: string;
          id: string;
          name: string;
          plus_active: boolean;
          plus_expires_at: string | null;
          plus_last_event_timestamp_ms: number | null;
          plus_updated_at: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ai_active?: boolean;
          ai_expires_at?: string | null;
          ai_subscriber_id?: string | null;
          ai_updated_at?: string | null;
          created_at?: string;
          created_by: string;
          id?: string;
          name: string;
          plus_active?: boolean;
          plus_expires_at?: string | null;
          plus_last_event_timestamp_ms?: number | null;
          plus_updated_at?: string | null;
          updated_at?: string;
        };
        Update: {
          ai_active?: boolean;
          ai_expires_at?: string | null;
          ai_subscriber_id?: string | null;
          ai_updated_at?: string | null;
          created_at?: string;
          created_by?: string;
          id?: string;
          name?: string;
          plus_active?: boolean;
          plus_expires_at?: string | null;
          plus_last_event_timestamp_ms?: number | null;
          plus_updated_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "households_ai_subscriber_id_fkey";
            columns: ["ai_subscriber_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "households_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ingredient_allergen_assessments: {
        Row: {
          allergen_id: string;
          assessment: string;
          confidence: string;
          created_at: string;
          evidence_sha256: string | null;
          evidence_snapshot: string;
          id: string;
          ingredient_id: string;
          ingredient_revision: number;
          license: string;
          review_scope: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          source: string;
          source_id: string;
          source_url: string;
          source_version: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          allergen_id: string;
          assessment: string;
          confidence: string;
          created_at?: string;
          evidence_sha256?: string | null;
          evidence_snapshot: string;
          id?: string;
          ingredient_id: string;
          ingredient_revision: number;
          license: string;
          review_scope: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          source: string;
          source_id: string;
          source_url: string;
          source_version: string;
          updated_at?: string;
        };
        Update: {
          allergen_id?: string;
          assessment?: string;
          confidence?: string;
          created_at?: string;
          evidence_sha256?: string | null;
          evidence_snapshot?: string;
          id?: string;
          ingredient_id?: string;
          ingredient_revision?: number;
          license?: string;
          review_scope?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          source?: string;
          source_id?: string;
          source_url?: string;
          source_version?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ingredient_allergen_assessments_allergen_id_fkey";
            columns: ["allergen_id"];
            isOneToOne: false;
            referencedRelation: "allergen_taxonomy";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ingredient_allergen_assessments_ingredient_id_fkey";
            columns: ["ingredient_id"];
            isOneToOne: false;
            referencedRelation: "food_ingredients";
            referencedColumns: ["id"];
          },
        ];
      };
      injection_plans: {
        Row: {
          anchor_at: string;
          cadence_days: number;
          created_at: string;
          dose: number;
          id: string;
          medication_name: string;
          reminder_enabled: boolean;
          unit: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          anchor_at: string;
          cadence_days: number;
          created_at?: string;
          dose: number;
          id?: string;
          medication_name: string;
          reminder_enabled?: boolean;
          unit?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          anchor_at?: string;
          cadence_days?: number;
          created_at?: string;
          dose?: number;
          id?: string;
          medication_name?: string;
          reminder_enabled?: boolean;
          unit?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "injection_plans_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ketone_entries: {
        Row: {
          child_profile_id: string | null;
          created_at: string;
          deleted_at: string | null;
          id: string;
          ketone_value: number;
          measured_at: string;
          notes: string | null;
          source: string;
          unit: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          child_profile_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          ketone_value: number;
          measured_at?: string;
          notes?: string | null;
          source?: string;
          unit?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          child_profile_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          ketone_value?: number;
          measured_at?: string;
          notes?: string | null;
          source?: string;
          unit?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ketone_entries_child_profile_id_fkey";
            columns: ["child_profile_id"];
            isOneToOne: false;
            referencedRelation: "child_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ketone_entries_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      meal_plan_completion_operations: {
        Row: {
          action: string;
          actor_account_id: string;
          created_at: string;
          household_id: string;
          id: number;
          meal_plan_id: string;
          occurred_at: string;
          operation_id: string;
          result_completed_at: string | null;
          result_completion_id: string;
          result_completion_revision: number;
          result_completion_state: string;
          result_logical_source_key: string;
          result_source_state: string;
          result_updated_at: string;
          source_type: string;
          week_start_date: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_account_id: string;
          created_at?: string;
          household_id: string;
          id?: never;
          meal_plan_id: string;
          occurred_at: string;
          operation_id: string;
          result_completed_at?: string | null;
          result_completion_id: string;
          result_completion_revision: number;
          result_completion_state: string;
          result_logical_source_key: string;
          result_source_state: string;
          result_updated_at: string;
          source_type?: string;
          week_start_date: string;
        };
        Update: {
          action?: string;
          actor_account_id?: string;
          created_at?: string;
          household_id?: string;
          id?: never;
          meal_plan_id?: string;
          occurred_at?: string;
          operation_id?: string;
          result_completed_at?: string | null;
          result_completion_id?: string;
          result_completion_revision?: number;
          result_completion_state?: string;
          result_logical_source_key?: string;
          result_source_state?: string;
          result_updated_at?: string;
          source_type?: string;
          week_start_date?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meal_plan_completion_operations_actor_account_id_fkey";
            columns: ["actor_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meal_plan_completion_operations_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meal_plan_completion_operations_meal_plan_id_fkey";
            columns: ["meal_plan_id"];
            isOneToOne: false;
            referencedRelation: "meal_plans";
            referencedColumns: ["id"];
          },
        ];
      };
      meal_plan_entries: {
        Row: {
          created_at: string;
          created_by: string | null;
          custom_ingredients: NonNullable<Json>;
          custom_title: string | null;
          deleted_at: string | null;
          entry_date: string;
          household_id: string;
          id: string;
          meal_plan_id: string;
          meal_slot: string;
          people_count: number | null;
          portions: number;
          recipe_id: string | null;
          servings_mode: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          custom_ingredients?: NonNullable<Json>;
          custom_title?: string | null;
          deleted_at?: string | null;
          entry_date: string;
          household_id: string;
          id?: string;
          meal_plan_id: string;
          meal_slot: string;
          people_count?: number | null;
          portions: number;
          recipe_id?: string | null;
          servings_mode?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          custom_ingredients?: NonNullable<Json>;
          custom_title?: string | null;
          deleted_at?: string | null;
          entry_date?: string;
          household_id?: string;
          id?: string;
          meal_plan_id?: string;
          meal_slot?: string;
          people_count?: number | null;
          portions?: number;
          recipe_id?: string | null;
          servings_mode?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meal_plan_entries_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meal_plan_entries_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meal_plan_entries_meal_plan_id_fkey";
            columns: ["meal_plan_id"];
            isOneToOne: false;
            referencedRelation: "meal_plans";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meal_plan_entries_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      meal_plans: {
        Row: {
          completed_at: string | null;
          completion_id: string | null;
          completion_revision: number;
          completion_state: string;
          created_at: string;
          created_by: string | null;
          deleted_at: string | null;
          household_id: string;
          id: string;
          name: string;
          updated_at: string;
          week_start_date: string;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string | null;
          completion_id?: string | null;
          completion_revision?: number;
          completion_state?: string;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          household_id: string;
          id?: string;
          name: string;
          updated_at?: string;
          week_start_date: string;
        };
        Update: {
          completed_at?: string | null;
          completion_id?: string | null;
          completion_revision?: number;
          completion_state?: string;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          household_id?: string;
          id?: string;
          name?: string;
          updated_at?: string;
          week_start_date?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meal_plans_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "meal_plans_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      medication_logs: {
        Row: {
          administered_at: string;
          child_profile_id: string | null;
          created_at: string;
          deleted_at: string | null;
          dose: number | null;
          id: string;
          injection_site: string | null;
          medication_name: string;
          notes: string | null;
          unit: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          administered_at?: string;
          child_profile_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          dose?: number | null;
          id?: string;
          injection_site?: string | null;
          medication_name: string;
          notes?: string | null;
          unit?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          administered_at?: string;
          child_profile_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          dose?: number | null;
          id?: string;
          injection_site?: string | null;
          medication_name?: string;
          notes?: string | null;
          unit?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "medication_logs_child_profile_id_fkey";
            columns: ["child_profile_id"];
            isOneToOne: false;
            referencedRelation: "child_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "medication_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      private_meal_log_operations: {
        Row: {
          action: string;
          actor_account_id: string;
          command_kind: string;
          created_at: string;
          domain_day: string;
          id: number;
          meal_log_id: string;
          occurred_at: string;
          operation_id: string;
          request_payload: NonNullable<Json>;
          result_entry_ids: NonNullable<Json>;
          result_logged_on: string;
          result_logical_source_key: string;
          result_save_revision: number;
          result_source_domain_day: string;
          result_source_occurred_at: string;
          result_source_state: string;
          result_source_type: string;
          result_state: string;
          result_updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_account_id: string;
          command_kind: string;
          created_at?: string;
          domain_day: string;
          id?: never;
          meal_log_id: string;
          occurred_at: string;
          operation_id: string;
          request_payload: NonNullable<Json>;
          result_entry_ids: NonNullable<Json>;
          result_logged_on: string;
          result_logical_source_key: string;
          result_save_revision: number;
          result_source_domain_day: string;
          result_source_occurred_at: string;
          result_source_state: string;
          result_source_type?: string;
          result_state: string;
          result_updated_at: string;
        };
        Update: {
          action?: string;
          actor_account_id?: string;
          command_kind?: string;
          created_at?: string;
          domain_day?: string;
          id?: never;
          meal_log_id?: string;
          occurred_at?: string;
          operation_id?: string;
          request_payload?: NonNullable<Json>;
          result_entry_ids?: NonNullable<Json>;
          result_logged_on?: string;
          result_logical_source_key?: string;
          result_save_revision?: number;
          result_source_domain_day?: string;
          result_source_occurred_at?: string;
          result_source_state?: string;
          result_source_type?: string;
          result_state?: string;
          result_updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "private_meal_log_operations_actor_account_id_fkey";
            columns: ["actor_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "private_meal_log_operations_meal_log_id_fkey";
            columns: ["meal_log_id"];
            isOneToOne: false;
            referencedRelation: "private_meal_logs";
            referencedColumns: ["id"];
          },
        ];
      };
      private_meal_logs: {
        Row: {
          active_position_count: number;
          created_at: string;
          deleted_at: string | null;
          domain_day: string;
          evidence_id: string | null;
          id: string;
          last_operation_id: string | null;
          occurred_at: string;
          owner_account_id: string;
          position_count: number;
          source_revision: number;
          state: string;
          sync_revision: number;
          timezone_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active_position_count?: number;
          created_at?: string;
          deleted_at?: string | null;
          domain_day: string;
          evidence_id?: string | null;
          id?: string;
          last_operation_id?: string | null;
          occurred_at: string;
          owner_account_id: string;
          position_count?: number;
          source_revision?: number;
          state?: string;
          sync_revision?: number;
          timezone_revision?: number;
          updated_at?: string;
        };
        Update: {
          active_position_count?: number;
          created_at?: string;
          deleted_at?: string | null;
          domain_day?: string;
          evidence_id?: string | null;
          id?: string;
          last_operation_id?: string | null;
          occurred_at?: string;
          owner_account_id?: string;
          position_count?: number;
          source_revision?: number;
          state?: string;
          sync_revision?: number;
          timezone_revision?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "private_meal_logs_owner_account_id_fkey";
            columns: ["owner_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          barcode: string | null;
          brand: string | null;
          carbs_g_per_100: number | null;
          created_at: string;
          created_by: string | null;
          fat_g_per_100: number | null;
          fiber_g_per_100: number | null;
          id: string;
          kcal_per_100: number | null;
          moderation_hidden_at: string | null;
          name: string;
          off_category_tags: string[];
          off_last_modified_at: string | null;
          protein_g_per_100: number | null;
          salt_g_per_100: number | null;
          serving_size_g: number | null;
          source: string;
          sugar_g_per_100: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          barcode?: string | null;
          brand?: string | null;
          carbs_g_per_100?: number | null;
          created_at?: string;
          created_by?: string | null;
          fat_g_per_100?: number | null;
          fiber_g_per_100?: number | null;
          id?: string;
          kcal_per_100?: number | null;
          moderation_hidden_at?: string | null;
          name: string;
          off_category_tags?: string[];
          off_last_modified_at?: string | null;
          protein_g_per_100?: number | null;
          salt_g_per_100?: number | null;
          serving_size_g?: number | null;
          source?: string;
          sugar_g_per_100?: number | null;
          updated_at?: string;
        };
        Update: {
          barcode?: string | null;
          brand?: string | null;
          carbs_g_per_100?: number | null;
          created_at?: string;
          created_by?: string | null;
          fat_g_per_100?: number | null;
          fiber_g_per_100?: number | null;
          id?: string;
          kcal_per_100?: number | null;
          moderation_hidden_at?: string | null;
          name?: string;
          off_category_tags?: string[];
          off_last_modified_at?: string | null;
          protein_g_per_100?: number | null;
          salt_g_per_100?: number | null;
          serving_size_g?: number | null;
          source?: string;
          sugar_g_per_100?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_food_rules: {
        Row: {
          allergy_codes: string[];
          created_at: string;
          custom_allergies: string[];
          custom_intolerances: string[];
          disliked_foods: string[];
          health_consent_version: number | null;
          health_decided_at: string | null;
          health_decided_by: string | null;
          intolerance_codes: string[];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          allergy_codes?: string[];
          created_at?: string;
          custom_allergies?: string[];
          custom_intolerances?: string[];
          disliked_foods?: string[];
          health_consent_version?: number | null;
          health_decided_at?: string | null;
          health_decided_by?: string | null;
          intolerance_codes?: string[];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          allergy_codes?: string[];
          created_at?: string;
          custom_allergies?: string[];
          custom_intolerances?: string[];
          disliked_foods?: string[];
          health_consent_version?: number | null;
          health_decided_at?: string | null;
          health_decided_by?: string | null;
          intolerance_codes?: string[];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          activity_level: string | null;
          avatar_url: string | null;
          birth_date: string | null;
          created_at: string;
          display_name: string | null;
          height_cm: number | null;
          id: string;
          module_calories: boolean;
          module_fridge: boolean;
          module_meal_planner: boolean;
          module_recipes: boolean;
          module_shopping_list: boolean;
          onboarding_completed_at: string | null;
          onboarding_required_at: string | null;
          sex: string | null;
          tracking_day_start_time: string;
          tracking_method: string;
          updated_at: string;
          weight_kg: number | null;
        };
        ComputedFields: never;
        Insert: {
          activity_level?: string | null;
          avatar_url?: string | null;
          birth_date?: string | null;
          created_at?: string;
          display_name?: string | null;
          height_cm?: number | null;
          id: string;
          module_calories?: boolean;
          module_fridge?: boolean;
          module_meal_planner?: boolean;
          module_recipes?: boolean;
          module_shopping_list?: boolean;
          onboarding_completed_at?: string | null;
          onboarding_required_at?: string | null;
          sex?: string | null;
          tracking_day_start_time?: string;
          tracking_method?: string;
          updated_at?: string;
          weight_kg?: number | null;
        };
        Update: {
          activity_level?: string | null;
          avatar_url?: string | null;
          birth_date?: string | null;
          created_at?: string;
          display_name?: string | null;
          height_cm?: number | null;
          id?: string;
          module_calories?: boolean;
          module_fridge?: boolean;
          module_meal_planner?: boolean;
          module_recipes?: boolean;
          module_shopping_list?: boolean;
          onboarding_completed_at?: string | null;
          onboarding_required_at?: string | null;
          sex?: string | null;
          tracking_day_start_time?: string;
          tracking_method?: string;
          updated_at?: string;
          weight_kg?: number | null;
        };
        Relationships: [];
      };
      purchase_receipt_items: {
        Row: {
          category_id: string | null;
          created_at: string;
          deleted_at: string | null;
          household_id: string;
          id: string;
          line_total_cents: number | null;
          name: string;
          package_size: number | null;
          package_size_unit: string | null;
          position: number;
          product_id: string | null;
          quantity: number | null;
          receipt_id: string;
          review_status: string;
          unit: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          household_id: string;
          id?: string;
          line_total_cents?: number | null;
          name: string;
          package_size?: number | null;
          package_size_unit?: string | null;
          position: number;
          product_id?: string | null;
          quantity?: number | null;
          receipt_id: string;
          review_status?: string;
          unit?: string | null;
          updated_at?: string;
        };
        Update: {
          category_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          household_id?: string;
          id?: string;
          line_total_cents?: number | null;
          name?: string;
          package_size?: number | null;
          package_size_unit?: string | null;
          position?: number;
          product_id?: string | null;
          quantity?: number | null;
          receipt_id?: string;
          review_status?: string;
          unit?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "purchase_receipt_items_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "purchase_receipt_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "receipt_items_receipt_household_fkey";
            columns: ["receipt_id", "household_id"];
            isOneToOne: false;
            referencedRelation: "purchase_receipts";
            referencedColumns: ["id", "household_id"];
          },
        ];
      };
      purchase_receipts: {
        Row: {
          confirmed_at: string | null;
          confirmed_by: string | null;
          created_at: string;
          created_by: string | null;
          currency: string;
          deleted_at: string | null;
          household_id: string;
          id: string;
          processing_status: string;
          purchase_date: string | null;
          store_id: string | null;
          total_cents: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          confirmed_at?: string | null;
          confirmed_by?: string | null;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          deleted_at?: string | null;
          household_id: string;
          id?: string;
          processing_status?: string;
          purchase_date?: string | null;
          store_id?: string | null;
          total_cents?: number | null;
          updated_at?: string;
        };
        Update: {
          confirmed_at?: string | null;
          confirmed_by?: string | null;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          deleted_at?: string | null;
          household_id?: string;
          id?: string;
          processing_status?: string;
          purchase_date?: string | null;
          store_id?: string | null;
          total_cents?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "purchase_receipts_confirmed_by_fkey";
            columns: ["confirmed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "purchase_receipts_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "purchase_receipts_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "purchase_receipts_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      receipt_assets: {
        Row: {
          byte_size: number;
          created_at: string;
          created_by: string | null;
          deleted_at: string | null;
          household_id: string;
          id: string;
          mime_type: string;
          receipt_id: string;
          sort_order: number;
          storage_path: string;
        };
        ComputedFields: never;
        Insert: {
          byte_size: number;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          household_id: string;
          id?: string;
          mime_type: string;
          receipt_id: string;
          sort_order?: number;
          storage_path: string;
        };
        Update: {
          byte_size?: number;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          household_id?: string;
          id?: string;
          mime_type?: string;
          receipt_id?: string;
          sort_order?: number;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "receipt_assets_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "receipt_assets_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "receipt_assets_receipt_household_fkey";
            columns: ["receipt_id", "household_id"];
            isOneToOne: false;
            referencedRelation: "purchase_receipts";
            referencedColumns: ["id", "household_id"];
          },
        ];
      };
      recipe_component_items: {
        Row: {
          component_id: string;
          created_at: string;
          deleted_at: string | null;
          grams: number | null;
          household_id: string;
          id: string;
          ingredient_mapping: NonNullable<Json>;
          ingredient_source_id: string | null;
          ingredient_source_license: string | null;
          ingredient_source_type: string | null;
          ingredient_source_url: string | null;
          ingredient_source_version: string | null;
          note: string | null;
          optional: boolean;
          product_id: string | null;
          quantity: number | null;
          recipe_id: string;
          source_text: string | null;
          sub_component_id: string | null;
          unit: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          component_id: string;
          created_at?: string;
          deleted_at?: string | null;
          grams?: number | null;
          household_id: string;
          id?: string;
          ingredient_mapping?: NonNullable<Json>;
          ingredient_source_id?: string | null;
          ingredient_source_license?: string | null;
          ingredient_source_type?: string | null;
          ingredient_source_url?: string | null;
          ingredient_source_version?: string | null;
          note?: string | null;
          optional?: boolean;
          product_id?: string | null;
          quantity?: number | null;
          recipe_id: string;
          source_text?: string | null;
          sub_component_id?: string | null;
          unit?: string | null;
          updated_at?: string;
        };
        Update: {
          component_id?: string;
          created_at?: string;
          deleted_at?: string | null;
          grams?: number | null;
          household_id?: string;
          id?: string;
          ingredient_mapping?: NonNullable<Json>;
          ingredient_source_id?: string | null;
          ingredient_source_license?: string | null;
          ingredient_source_type?: string | null;
          ingredient_source_url?: string | null;
          ingredient_source_version?: string | null;
          note?: string | null;
          optional?: boolean;
          product_id?: string | null;
          quantity?: number | null;
          recipe_id?: string;
          source_text?: string | null;
          sub_component_id?: string | null;
          unit?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_component_items_component_id_fkey";
            columns: ["component_id"];
            isOneToOne: false;
            referencedRelation: "recipe_components";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_component_items_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_component_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_component_items_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_component_items_sub_component_id_fkey";
            columns: ["sub_component_id"];
            isOneToOne: false;
            referencedRelation: "recipe_components";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_components: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          household_id: string;
          id: string;
          name: string;
          recipe_id: string;
          serving_grams: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          household_id: string;
          id?: string;
          name: string;
          recipe_id: string;
          serving_grams?: number | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          household_id?: string;
          id?: string;
          name?: string;
          recipe_id?: string;
          serving_grams?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_components_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_components_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_editor_versions: {
        Row: {
          author_id: string;
          created_at: string;
          document: NonNullable<Json>;
          owner_id: string;
          recipe_id: string;
          reviewer_id: string | null;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          created_at?: string;
          document: NonNullable<Json>;
          owner_id: string;
          recipe_id: string;
          reviewer_id?: string | null;
          version: number;
        };
        Update: {
          author_id?: string;
          created_at?: string;
          document?: NonNullable<Json>;
          owner_id?: string;
          recipe_id?: string;
          reviewer_id?: string | null;
          version?: number;
        };
        Relationships: [];
      };
      recipe_publications: {
        Row: {
          actor_account_id: string | null;
          completion_operation_id: string;
          created_at: string;
          domain_day: string;
          household_id: string;
          id: string;
          last_operation_id: string;
          logical_source_key: string | null;
          occurred_at: string;
          payload_digest: string;
          recipe_id: string;
          snapshot: NonNullable<Json>;
          source_revision: number;
          source_type: string;
          state: string;
          sync_revision: number;
          timezone_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          actor_account_id?: string | null;
          completion_operation_id: string;
          created_at?: string;
          domain_day: string;
          household_id: string;
          id: string;
          last_operation_id: string;
          logical_source_key?: never;
          occurred_at: string;
          payload_digest: string;
          recipe_id: string;
          snapshot: NonNullable<Json>;
          source_revision?: number;
          source_type?: string;
          state: string;
          sync_revision?: number;
          timezone_revision?: number;
          updated_at?: string;
        };
        Update: {
          actor_account_id?: string | null;
          completion_operation_id?: string;
          created_at?: string;
          domain_day?: string;
          household_id?: string;
          id?: string;
          last_operation_id?: string;
          logical_source_key?: never;
          occurred_at?: string;
          payload_digest?: string;
          recipe_id?: string;
          snapshot?: NonNullable<Json>;
          source_revision?: number;
          source_type?: string;
          state?: string;
          sync_revision?: number;
          timezone_revision?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_publications_actor_account_id_fkey";
            columns: ["actor_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_publications_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_publications_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_step_images: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          household_id: string;
          id: string;
          position: number;
          recipe_id: string;
          step_id: string;
          storage_path: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          household_id: string;
          id?: string;
          position?: number;
          recipe_id: string;
          step_id: string;
          storage_path: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          household_id?: string;
          id?: string;
          position?: number;
          recipe_id?: string;
          step_id?: string;
          storage_path?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_step_images_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_step_images_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_step_images_step_id_fkey";
            columns: ["step_id"];
            isOneToOne: false;
            referencedRelation: "recipe_steps";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_step_ingredients: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          household_id: string;
          id: string;
          item_id: string;
          step_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          household_id: string;
          id?: string;
          item_id: string;
          step_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          household_id?: string;
          id?: string;
          item_id?: string;
          step_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_step_ingredients_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_step_ingredients_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "recipe_component_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_step_ingredients_step_id_fkey";
            columns: ["step_id"];
            isOneToOne: false;
            referencedRelation: "recipe_steps";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_steps: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          household_id: string;
          id: string;
          image_path: string | null;
          position: number;
          recipe_id: string;
          text: string;
          timer_minutes: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          household_id: string;
          id?: string;
          image_path?: string | null;
          position: number;
          recipe_id: string;
          text: string;
          timer_minutes?: number | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          household_id?: string;
          id?: string;
          image_path?: string | null;
          position?: number;
          recipe_id?: string;
          text?: string;
          timer_minutes?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_steps_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_steps_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_template_components: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          serving_grams: number | null;
          template_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          serving_grams?: number | null;
          template_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          serving_grams?: number | null;
          template_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_template_components_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "recipe_templates";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_template_items: {
        Row: {
          component_id: string;
          created_at: string;
          grams: number;
          id: string;
          product_id: string | null;
          quantity: number | null;
          sub_component_id: string | null;
          template_id: string;
          unit: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          component_id: string;
          created_at?: string;
          grams: number;
          id?: string;
          product_id?: string | null;
          quantity?: number | null;
          sub_component_id?: string | null;
          template_id: string;
          unit?: string;
          updated_at?: string;
        };
        Update: {
          component_id?: string;
          created_at?: string;
          grams?: number;
          id?: string;
          product_id?: string | null;
          quantity?: number | null;
          sub_component_id?: string | null;
          template_id?: string;
          unit?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_template_items_component_id_fkey";
            columns: ["component_id"];
            isOneToOne: false;
            referencedRelation: "recipe_template_components";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_template_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_template_items_sub_component_id_fkey";
            columns: ["sub_component_id"];
            isOneToOne: false;
            referencedRelation: "recipe_template_components";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_template_items_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "recipe_templates";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_template_steps: {
        Row: {
          created_at: string;
          id: string;
          position: number;
          template_id: string;
          text: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          position: number;
          template_id: string;
          text: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          position?: number;
          template_id?: string;
          text?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_template_steps_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "recipe_templates";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_templates: {
        Row: {
          cook_time_minutes: number | null;
          cover_image_path: string | null;
          created_at: string;
          default_servings: number;
          dietary_tags: string[];
          difficulty: string | null;
          dish_types: string[];
          hashtags: string[];
          id: string;
          instructions: string | null;
          sort_order: number;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cook_time_minutes?: number | null;
          cover_image_path?: string | null;
          created_at?: string;
          default_servings?: number;
          dietary_tags?: string[];
          difficulty?: string | null;
          dish_types?: string[];
          hashtags?: string[];
          id?: string;
          instructions?: string | null;
          sort_order?: number;
          title: string;
          updated_at?: string;
        };
        Update: {
          cook_time_minutes?: number | null;
          cover_image_path?: string | null;
          created_at?: string;
          default_servings?: number;
          dietary_tags?: string[];
          difficulty?: string | null;
          dish_types?: string[];
          hashtags?: string[];
          id?: string;
          instructions?: string | null;
          sort_order?: number;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      recipes: {
        Row: {
          air_fryer_temperature_f: number | null;
          air_fryer_time_minutes: number | null;
          batch_prep_tips: string[];
          cheap_tips: string[];
          cook_time_minutes: number | null;
          cover_image_path: string | null;
          created_at: string;
          created_by: string | null;
          crispiness_level: string | null;
          default_servings: number;
          deleted_at: string | null;
          dietary_tags: string[];
          difficulty: string | null;
          dish_types: string[];
          dorm_friendly: boolean | null;
          hashtags: string[];
          healthier_tips: string[];
          household_id: string;
          id: string;
          instructions: string | null;
          meal_prep_friendly: boolean | null;
          optional_add_ins: string[];
          prep_time_minutes: number | null;
          reheating_instructions: string | null;
          storage_instructions: string | null;
          substitutions: NonNullable<Json>;
          title: string;
          updated_at: string;
          variant_group: string | null;
          variant_type: string | null;
          why_cheap: string | null;
        };
        ComputedFields: never;
        Insert: {
          air_fryer_temperature_f?: number | null;
          air_fryer_time_minutes?: number | null;
          batch_prep_tips?: string[];
          cheap_tips?: string[];
          cook_time_minutes?: number | null;
          cover_image_path?: string | null;
          created_at?: string;
          created_by?: string | null;
          crispiness_level?: string | null;
          default_servings?: number;
          deleted_at?: string | null;
          dietary_tags?: string[];
          difficulty?: string | null;
          dish_types?: string[];
          dorm_friendly?: boolean | null;
          hashtags?: string[];
          healthier_tips?: string[];
          household_id: string;
          id?: string;
          instructions?: string | null;
          meal_prep_friendly?: boolean | null;
          optional_add_ins?: string[];
          prep_time_minutes?: number | null;
          reheating_instructions?: string | null;
          storage_instructions?: string | null;
          substitutions?: NonNullable<Json>;
          title: string;
          updated_at?: string;
          variant_group?: string | null;
          variant_type?: string | null;
          why_cheap?: string | null;
        };
        Update: {
          air_fryer_temperature_f?: number | null;
          air_fryer_time_minutes?: number | null;
          batch_prep_tips?: string[];
          cheap_tips?: string[];
          cook_time_minutes?: number | null;
          cover_image_path?: string | null;
          created_at?: string;
          created_by?: string | null;
          crispiness_level?: string | null;
          default_servings?: number;
          deleted_at?: string | null;
          dietary_tags?: string[];
          difficulty?: string | null;
          dish_types?: string[];
          dorm_friendly?: boolean | null;
          hashtags?: string[];
          healthier_tips?: string[];
          household_id?: string;
          id?: string;
          instructions?: string | null;
          meal_prep_friendly?: boolean | null;
          optional_add_ins?: string[];
          prep_time_minutes?: number | null;
          reheating_instructions?: string | null;
          storage_instructions?: string | null;
          substitutions?: NonNullable<Json>;
          title?: string;
          updated_at?: string;
          variant_group?: string | null;
          variant_type?: string | null;
          why_cheap?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "recipes_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipes_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      restock_feedback: {
        Row: {
          cycle_id: string | null;
          decision: string;
          group_key: string;
          household_id: string;
          id: string;
          item_name: string;
          revision: number;
          until_day: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cycle_id?: string | null;
          decision: string;
          group_key: string;
          household_id: string;
          id: string;
          item_name: string;
          revision?: number;
          until_day?: string | null;
          updated_at?: string;
        };
        Update: {
          cycle_id?: string | null;
          decision?: string;
          group_key?: string;
          household_id?: string;
          id?: string;
          item_name?: string;
          revision?: number;
          until_day?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "restock_feedback_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      revenuecat_ai_assignments: {
        Row: {
          active: boolean;
          created_at: string;
          household_changed_at: string;
          household_id: string;
          last_event_timestamp_ms: number | null;
          subscriber_user_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          created_at?: string;
          household_changed_at?: string;
          household_id: string;
          last_event_timestamp_ms?: number | null;
          subscriber_user_id: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          created_at?: string;
          household_changed_at?: string;
          household_id?: string;
          last_event_timestamp_ms?: number | null;
          subscriber_user_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "revenuecat_ai_assignments_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "revenuecat_ai_assignments_subscriber_user_id_fkey";
            columns: ["subscriber_user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      revenuecat_plus_assignments: {
        Row: {
          active: boolean;
          created_at: string;
          expires_at: string | null;
          household_id: string;
          last_event_timestamp_ms: number | null;
          subscriber_user_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          created_at?: string;
          expires_at?: string | null;
          household_id: string;
          last_event_timestamp_ms?: number | null;
          subscriber_user_id: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          created_at?: string;
          expires_at?: string | null;
          household_id?: string;
          last_event_timestamp_ms?: number | null;
          subscriber_user_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "revenuecat_plus_assignments_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "revenuecat_plus_assignments_subscriber_user_id_fkey";
            columns: ["subscriber_user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      revenuecat_processed_events: {
        Row: {
          entitlement_id: string;
          event_id: string;
          processed_at: string;
        };
        ComputedFields: never;
        Insert: {
          entitlement_id: string;
          event_id: string;
          processed_at?: string;
        };
        Update: {
          entitlement_id?: string;
          event_id?: string;
          processed_at?: string;
        };
        Relationships: [];
      };
      shopping_category_feedback_events: {
        Row: {
          actor_user_id: string;
          app_version: string;
          barcode: string | null;
          build_channel: string;
          classifier_version: string;
          client_created_at: string;
          created_at: string;
          event_id: string;
          event_type: string;
          household_id: string;
          input_method: string;
          new_category_source: string;
          new_placement_zone: string;
          old_category_source: string;
          old_placement_zone: string;
          platform: string;
          predicted_placement_zone: string;
          predicted_product_family: string;
          predicted_product_form: string;
          preference_scope: string;
          product_id: string | null;
          product_key: string;
          product_key_type: string;
          product_name: string;
          schema_version: number;
          shopping_list_item_id: string;
          store_id: string | null;
          taxonomy_version: string;
        };
        ComputedFields: never;
        Insert: {
          actor_user_id: string;
          app_version: string;
          barcode?: string | null;
          build_channel: string;
          classifier_version: string;
          client_created_at: string;
          created_at?: string;
          event_id: string;
          event_type: string;
          household_id: string;
          input_method: string;
          new_category_source: string;
          new_placement_zone: string;
          old_category_source: string;
          old_placement_zone: string;
          platform: string;
          predicted_placement_zone: string;
          predicted_product_family: string;
          predicted_product_form: string;
          preference_scope: string;
          product_id?: string | null;
          product_key: string;
          product_key_type: string;
          product_name: string;
          schema_version: number;
          shopping_list_item_id: string;
          store_id?: string | null;
          taxonomy_version: string;
        };
        Update: {
          actor_user_id?: string;
          app_version?: string;
          barcode?: string | null;
          build_channel?: string;
          classifier_version?: string;
          client_created_at?: string;
          created_at?: string;
          event_id?: string;
          event_type?: string;
          household_id?: string;
          input_method?: string;
          new_category_source?: string;
          new_placement_zone?: string;
          old_category_source?: string;
          old_placement_zone?: string;
          platform?: string;
          predicted_placement_zone?: string;
          predicted_product_family?: string;
          predicted_product_form?: string;
          preference_scope?: string;
          product_id?: string | null;
          product_key?: string;
          product_key_type?: string;
          product_name?: string;
          schema_version?: number;
          shopping_list_item_id?: string;
          store_id?: string | null;
          taxonomy_version?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shopping_category_feedback_events_actor_user_id_fkey";
            columns: ["actor_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shopping_category_feedback_events_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      shopping_category_preferences: {
        Row: {
          category_id: string | null;
          created_at: string;
          created_by: string | null;
          deleted_at: string | null;
          household_id: string;
          id: string;
          key_type: string;
          normalized_key_value: string;
          store_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          household_id: string;
          id: string;
          key_type: string;
          normalized_key_value: string;
          store_id?: string | null;
          updated_at?: string;
        };
        Update: {
          category_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          household_id?: string;
          id?: string;
          key_type?: string;
          normalized_key_value?: string;
          store_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shopping_category_preferences_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shopping_category_preferences_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shopping_category_preferences_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      shopping_history: {
        Row: {
          category_classifier_version: string | null;
          category_id: string | null;
          category_source: string | null;
          completed_at: string;
          completed_by: string | null;
          created_at: string;
          domain_day: string | null;
          evidence_id: string | null;
          expiry_date: string | null;
          household_id: string;
          id: string;
          inventory_item_id: string | null;
          item_name: string;
          location_kind: string | null;
          package_size: number | null;
          package_size_unit: string | null;
          position_index: number | null;
          product_id: string | null;
          quantity: number;
          run_state: string | null;
          shopping_item_id: string | null;
          shopping_run_id: string | null;
          sync_sequence: number;
          timezone_revision: number | null;
          transaction_id: string | null;
          unit: string;
        };
        ComputedFields: never;
        Insert: {
          category_classifier_version?: string | null;
          category_id?: string | null;
          category_source?: string | null;
          completed_at: string;
          completed_by?: string | null;
          created_at?: string;
          domain_day?: string | null;
          evidence_id?: string | null;
          expiry_date?: string | null;
          household_id: string;
          id?: string;
          inventory_item_id?: string | null;
          item_name: string;
          location_kind?: string | null;
          package_size?: number | null;
          package_size_unit?: string | null;
          position_index?: number | null;
          product_id?: string | null;
          quantity: number;
          run_state?: string | null;
          shopping_item_id?: string | null;
          shopping_run_id?: string | null;
          sync_sequence?: never;
          timezone_revision?: number | null;
          transaction_id?: string | null;
          unit: string;
        };
        Update: {
          category_classifier_version?: string | null;
          category_id?: string | null;
          category_source?: string | null;
          completed_at?: string;
          completed_by?: string | null;
          created_at?: string;
          domain_day?: string | null;
          evidence_id?: string | null;
          expiry_date?: string | null;
          household_id?: string;
          id?: string;
          inventory_item_id?: string | null;
          item_name?: string;
          location_kind?: string | null;
          package_size?: number | null;
          package_size_unit?: string | null;
          position_index?: number | null;
          product_id?: string | null;
          quantity?: number;
          run_state?: string | null;
          shopping_item_id?: string | null;
          shopping_run_id?: string | null;
          sync_sequence?: never;
          timezone_revision?: number | null;
          transaction_id?: string | null;
          unit?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shopping_history_completed_by_fkey";
            columns: ["completed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shopping_history_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shopping_history_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      shopping_list_items: {
        Row: {
          added_by: string | null;
          category_classifier_version: string | null;
          category_id: string | null;
          category_source: string | null;
          checked_at: string | null;
          checked_by: string | null;
          created_at: string;
          deleted_at: string | null;
          household_id: string;
          id: string;
          name: string;
          package_size: number | null;
          package_size_unit: string | null;
          price_estimate: number | null;
          product_id: string | null;
          quantity: number;
          recipe_names: string[];
          sort_index: number;
          store_id: string | null;
          unit: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          added_by?: string | null;
          category_classifier_version?: string | null;
          category_id?: string | null;
          category_source?: string | null;
          checked_at?: string | null;
          checked_by?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          household_id: string;
          id?: string;
          name: string;
          package_size?: number | null;
          package_size_unit?: string | null;
          price_estimate?: number | null;
          product_id?: string | null;
          quantity?: number;
          recipe_names?: string[];
          sort_index?: number;
          store_id?: string | null;
          unit?: string;
          updated_at?: string;
        };
        Update: {
          added_by?: string | null;
          category_classifier_version?: string | null;
          category_id?: string | null;
          category_source?: string | null;
          checked_at?: string | null;
          checked_by?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          household_id?: string;
          id?: string;
          name?: string;
          package_size?: number | null;
          package_size_unit?: string | null;
          price_estimate?: number | null;
          product_id?: string | null;
          quantity?: number;
          recipe_names?: string[];
          sort_index?: number;
          store_id?: string | null;
          unit?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shopping_list_items_added_by_fkey";
            columns: ["added_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shopping_list_items_checked_by_fkey";
            columns: ["checked_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shopping_list_items_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shopping_list_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shopping_list_items_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      shopping_runs: {
        Row: {
          actor_account_id: string | null;
          completion_operation_id: string;
          created_at: string;
          domain_day: string;
          history_digest: string | null;
          household_id: string;
          id: string;
          inventory_item_count: number;
          inventory_item_ids: string[];
          last_operation_id: string;
          occurred_at: string;
          source_revision: number;
          source_type: string;
          state: string;
          sync_revision: number;
          transfer_leg_count: number;
          transfer_leg_ids: string[];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          actor_account_id?: string | null;
          completion_operation_id: string;
          created_at?: string;
          domain_day: string;
          history_digest?: string | null;
          household_id: string;
          id: string;
          inventory_item_count: number;
          inventory_item_ids: string[];
          last_operation_id: string;
          occurred_at: string;
          source_revision?: number;
          source_type?: string;
          state: string;
          sync_revision?: number;
          transfer_leg_count: number;
          transfer_leg_ids: string[];
          updated_at?: string;
        };
        Update: {
          actor_account_id?: string | null;
          completion_operation_id?: string;
          created_at?: string;
          domain_day?: string;
          history_digest?: string | null;
          household_id?: string;
          id?: string;
          inventory_item_count?: number;
          inventory_item_ids?: string[];
          last_operation_id?: string;
          occurred_at?: string;
          source_revision?: number;
          source_type?: string;
          state?: string;
          sync_revision?: number;
          transfer_leg_count?: number;
          transfer_leg_ids?: string[];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shopping_runs_actor_account_id_fkey";
            columns: ["actor_account_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shopping_runs_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      storage_locations: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          household_id: string;
          id: string;
          kind: string;
          name: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          household_id: string;
          id?: string;
          kind: string;
          name: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          household_id?: string;
          id?: string;
          kind?: string;
          name?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "storage_locations_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      stores: {
        Row: {
          category_order: string | null;
          color: string;
          created_at: string;
          deleted_at: string | null;
          household_id: string;
          id: string;
          name: string;
          package_size: number | null;
          package_size_unit: string | null;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category_order?: string | null;
          color?: string;
          created_at?: string;
          deleted_at?: string | null;
          household_id: string;
          id?: string;
          name: string;
          package_size?: number | null;
          package_size_unit?: string | null;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          category_order?: string | null;
          color?: string;
          created_at?: string;
          deleted_at?: string | null;
          household_id?: string;
          id?: string;
          name?: string;
          package_size?: number | null;
          package_size_unit?: string | null;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stores_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      symptom_logs: {
        Row: {
          appetite_level: number | null;
          child_profile_id: string | null;
          created_at: string;
          deleted_at: string | null;
          id: string;
          logged_at: string;
          nausea_level: number | null;
          notes: string | null;
          satiety_level: number | null;
          side_effects: string[];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          appetite_level?: number | null;
          child_profile_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          logged_at?: string;
          nausea_level?: number | null;
          notes?: string | null;
          satiety_level?: number | null;
          side_effects?: string[];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          appetite_level?: number | null;
          child_profile_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          logged_at?: string;
          nausea_level?: number | null;
          notes?: string | null;
          satiety_level?: number | null;
          side_effects?: string[];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "symptom_logs_child_profile_id_fkey";
            columns: ["child_profile_id"];
            isOneToOne: false;
            referencedRelation: "child_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "symptom_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      transactions: {
        Row: {
          actor: string | null;
          consume_action: string | null;
          consume_expiry_date: string | null;
          consume_operation_id: string | null;
          created_at: string;
          fridge_item_id: string | null;
          household_id: string;
          id: string;
          location_id: string | null;
          notes: string | null;
          operation_id: string | null;
          origin_item_id: string | null;
          origin_quantity: number | null;
          previous_expiry_date: string | null;
          product_id: string | null;
          quantity: number;
          reason: string | null;
          reversal_of: string | null;
          sync_sequence: number;
          type: string;
          undone: boolean;
        };
        ComputedFields: never;
        Insert: {
          actor?: string | null;
          consume_action?: string | null;
          consume_expiry_date?: string | null;
          consume_operation_id?: string | null;
          created_at?: string;
          fridge_item_id?: string | null;
          household_id: string;
          id?: string;
          location_id?: string | null;
          notes?: string | null;
          operation_id?: string | null;
          origin_item_id?: string | null;
          origin_quantity?: number | null;
          previous_expiry_date?: string | null;
          product_id?: string | null;
          quantity: number;
          reason?: string | null;
          reversal_of?: string | null;
          sync_sequence?: number;
          type: string;
          undone?: boolean;
        };
        Update: {
          actor?: string | null;
          consume_action?: string | null;
          consume_expiry_date?: string | null;
          consume_operation_id?: string | null;
          created_at?: string;
          fridge_item_id?: string | null;
          household_id?: string;
          id?: string;
          location_id?: string | null;
          notes?: string | null;
          operation_id?: string | null;
          origin_item_id?: string | null;
          origin_quantity?: number | null;
          previous_expiry_date?: string | null;
          product_id?: string | null;
          quantity?: number;
          reason?: string | null;
          reversal_of?: string | null;
          sync_sequence?: number;
          type?: string;
          undone?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_actor_fkey";
            columns: ["actor"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_fridge_item_id_fkey";
            columns: ["fridge_item_id"];
            isOneToOne: false;
            referencedRelation: "fridge_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "storage_locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_origin_item_id_fkey";
            columns: ["origin_item_id"];
            isOneToOne: false;
            referencedRelation: "fridge_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      user_goals: {
        Row: {
          carbs_g: number | null;
          child_profile_id: string | null;
          created_at: string;
          daily_kcal: number | null;
          deleted_at: string | null;
          fat_g: number | null;
          goal_type: string;
          id: string;
          net_carbs_g: number | null;
          protein_g: number | null;
          rate_kg_per_week: number | null;
          target_weight_kg: number | null;
          updated_at: string;
          user_id: string;
          valid_from: string;
        };
        ComputedFields: never;
        Insert: {
          carbs_g?: number | null;
          child_profile_id?: string | null;
          created_at?: string;
          daily_kcal?: number | null;
          deleted_at?: string | null;
          fat_g?: number | null;
          goal_type: string;
          id?: string;
          net_carbs_g?: number | null;
          protein_g?: number | null;
          rate_kg_per_week?: number | null;
          target_weight_kg?: number | null;
          updated_at?: string;
          user_id: string;
          valid_from?: string;
        };
        Update: {
          carbs_g?: number | null;
          child_profile_id?: string | null;
          created_at?: string;
          daily_kcal?: number | null;
          deleted_at?: string | null;
          fat_g?: number | null;
          goal_type?: string;
          id?: string;
          net_carbs_g?: number | null;
          protein_g?: number | null;
          rate_kg_per_week?: number | null;
          target_weight_kg?: number | null;
          updated_at?: string;
          user_id?: string;
          valid_from?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_goals_child_profile_id_fkey";
            columns: ["child_profile_id"];
            isOneToOne: false;
            referencedRelation: "child_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_goals_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      weight_entries: {
        Row: {
          chest_cm: number | null;
          child_profile_id: string | null;
          created_at: string;
          deleted_at: string | null;
          hip_cm: number | null;
          id: string;
          measured_at: string | null;
          measured_on: string;
          updated_at: string;
          user_id: string;
          waist_cm: number | null;
          weight_kg: number;
        };
        ComputedFields: never;
        Insert: {
          chest_cm?: number | null;
          child_profile_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          hip_cm?: number | null;
          id?: string;
          measured_at?: string | null;
          measured_on?: string;
          updated_at?: string;
          user_id: string;
          waist_cm?: number | null;
          weight_kg: number;
        };
        Update: {
          chest_cm?: number | null;
          child_profile_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          hip_cm?: number | null;
          id?: string;
          measured_at?: string | null;
          measured_on?: string;
          updated_at?: string;
          user_id?: string;
          waist_cm?: number | null;
          weight_kg?: number;
        };
        Relationships: [
          {
            foreignKeyName: "weight_entries_child_profile_id_fkey";
            columns: ["child_profile_id"];
            isOneToOne: false;
            referencedRelation: "child_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "weight_entries_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_sessions: {
        Row: {
          child_profile_id: string | null;
          created_at: string;
          deleted_at: string | null;
          ended_at: string | null;
          id: string;
          name: string;
          notes: string | null;
          started_at: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          child_profile_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          ended_at?: string | null;
          id?: string;
          name?: string;
          notes?: string | null;
          started_at?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          child_profile_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          ended_at?: string | null;
          id?: string;
          name?: string;
          notes?: string | null;
          started_at?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workout_sessions_child_profile_id_fkey";
            columns: ["child_profile_id"];
            isOneToOne: false;
            referencedRelation: "child_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workout_sessions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_sets: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          exercise_id: string;
          id: string;
          notes: string | null;
          reps: number | null;
          rpe: number | null;
          set_order: number;
          set_type: string;
          updated_at: string;
          weight_kg: number | null;
          workout_session_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          exercise_id: string;
          id?: string;
          notes?: string | null;
          reps?: number | null;
          rpe?: number | null;
          set_order: number;
          set_type?: string;
          updated_at?: string;
          weight_kg?: number | null;
          workout_session_id: string;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          exercise_id?: string;
          id?: string;
          notes?: string | null;
          reps?: number | null;
          rpe?: number | null;
          set_order?: number;
          set_type?: string;
          updated_at?: string;
          weight_kg?: number | null;
          workout_session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workout_sets_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workout_sets_workout_session_id_fkey";
            columns: ["workout_session_id"];
            isOneToOne: false;
            referencedRelation: "workout_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      gamification_achievement_definitions_v: {
        Row: {
          allowed_source_types: string[];
          definition_id: string;
          definition_version: number;
          effective_at: string;
          id: string;
          sync_revision: number;
          threshold: number;
          unit: string;
        };
        ComputedFields: never;
        Insert: {
          allowed_source_types?: string[] | null;
          definition_id?: string | null;
          definition_version?: number | null;
          effective_at?: string | null;
          id?: string | null;
          sync_revision?: number | null;
          threshold?: number | null;
          unit?: string | null;
        };
        Update: {
          allowed_source_types?: string[] | null;
          definition_id?: string | null;
          definition_version?: number | null;
          effective_at?: string | null;
          id?: string | null;
          sync_revision?: number | null;
          threshold?: number | null;
          unit?: string | null;
        };
        Relationships: [];
      };
      gamification_household_activity_tiers_v: {
        Row: {
          classified_at: string;
          household_id: string;
          id: string;
          source_type: string;
          target: number;
          tier: string;
          valid_month: string;
          weekly_average: number;
        };
        ComputedFields: never;
        Insert: {
          classified_at?: string | null;
          household_id?: string | null;
          id?: string | null;
          source_type?: string | null;
          target?: number | null;
          tier?: string | null;
          valid_month?: string | null;
          weekly_average?: number | null;
        };
        Update: {
          classified_at?: string | null;
          household_id?: string | null;
          id?: string | null;
          source_type?: string | null;
          target?: number | null;
          tier?: string | null;
          valid_month?: string | null;
          weekly_average?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_household_activity_tiers_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_household_challenge_definitions_v: {
        Row: {
          allowed_source_types: string[];
          definition_id: string;
          definition_version: number;
          effective_at: string;
          end_at: string;
          id: string;
          rule_payload: NonNullable<Json>;
          start_at: string;
          sync_revision: number;
          target: number;
          timezone_basis: string;
          unit: string;
        };
        ComputedFields: never;
        Insert: {
          allowed_source_types?: string[] | null;
          definition_id?: string | null;
          definition_version?: number | null;
          effective_at?: string | null;
          end_at?: string | null;
          id?: string | null;
          rule_payload?: Json | null;
          start_at?: string | null;
          sync_revision?: number | null;
          target?: number | null;
          timezone_basis?: string | null;
          unit?: string | null;
        };
        Update: {
          allowed_source_types?: string[] | null;
          definition_id?: string | null;
          definition_version?: number | null;
          effective_at?: string | null;
          end_at?: string | null;
          id?: string | null;
          rule_payload?: Json | null;
          start_at?: string | null;
          sync_revision?: number | null;
          target?: number | null;
          timezone_basis?: string | null;
          unit?: string | null;
        };
        Relationships: [];
      };
      gamification_household_challenge_inputs_v: {
        Row: {
          created_at: string;
          event_id: string;
          household_id: string;
          id: string;
          instance_id: string;
          projection_revision: number;
          state: string;
          sync_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          event_id?: string | null;
          household_id?: string | null;
          id?: string | null;
          instance_id?: string | null;
          projection_revision?: number | null;
          state?: string | null;
          sync_revision?: number | null;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          event_id?: string | null;
          household_id?: string | null;
          id?: string | null;
          instance_id?: string | null;
          projection_revision?: number | null;
          state?: string | null;
          sync_revision?: number | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_household_challenge_inputs_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gamification_household_challenge_inputs_instance_id_fkey";
            columns: ["instance_id"];
            isOneToOne: false;
            referencedRelation: "gamification_household_challenge_instances";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_household_outcome_events_v: {
        Row: {
          domain_day: string;
          event_id: string;
          household_id: string;
          id: string;
          occurred_at: string;
          source_type: string;
          state: string;
          sync_revision: number;
        };
        ComputedFields: never;
        Insert: {
          domain_day?: string | null;
          event_id?: string | null;
          household_id?: string | null;
          id?: string | null;
          occurred_at?: string | null;
          source_type?: string | null;
          state?: string | null;
          sync_revision?: number | null;
        };
        Update: {
          domain_day?: string | null;
          event_id?: string | null;
          household_id?: string | null;
          id?: string | null;
          occurred_at?: string | null;
          source_type?: string | null;
          state?: string | null;
          sync_revision?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_household_outcome_events_household_id_fkey";
            columns: ["household_id"];
            isOneToOne: false;
            referencedRelation: "households";
            referencedColumns: ["id"];
          },
        ];
      };
      gamification_private_challenge_definitions_v: {
        Row: {
          allowed_source_types: string[];
          definition_id: string;
          definition_version: number;
          effective_at: string;
          end_at: string;
          id: string;
          rule_payload: NonNullable<Json>;
          start_at: string;
          sync_revision: number;
          target: number;
          timezone_basis: string;
          unit: string;
        };
        ComputedFields: never;
        Insert: {
          allowed_source_types?: string[] | null;
          definition_id?: string | null;
          definition_version?: number | null;
          effective_at?: string | null;
          end_at?: string | null;
          id?: string | null;
          rule_payload?: Json | null;
          start_at?: string | null;
          sync_revision?: number | null;
          target?: number | null;
          timezone_basis?: string | null;
          unit?: string | null;
        };
        Update: {
          allowed_source_types?: string[] | null;
          definition_id?: string | null;
          definition_version?: number | null;
          effective_at?: string | null;
          end_at?: string | null;
          id?: string | null;
          rule_payload?: Json | null;
          start_at?: string | null;
          sync_revision?: number | null;
          target?: number | null;
          timezone_basis?: string | null;
          unit?: string | null;
        };
        Relationships: [];
      };
      gamification_private_source_outcomes_v: {
        Row: {
          created_at: string;
          domain_day: string;
          id: string;
          logical_source_key: string | null;
          occurred_at: string;
          scope_id: string;
          scope_type: string;
          source_completion_id: string;
          source_definition_version: number;
          source_revision: number;
          source_type: string;
          state: string;
          sync_revision: number;
          timezone_revision: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          domain_day?: string | null;
          id?: string | null;
          logical_source_key?: string | null;
          occurred_at?: string | null;
          scope_id?: string | null;
          scope_type?: string | null;
          source_completion_id?: string | null;
          source_definition_version?: number | null;
          source_revision?: number | null;
          source_type?: string | null;
          state?: string | null;
          sync_revision?: number | null;
          timezone_revision?: number | null;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          domain_day?: string | null;
          id?: string | null;
          logical_source_key?: string | null;
          occurred_at?: string | null;
          scope_id?: string | null;
          scope_type?: string | null;
          source_completion_id?: string | null;
          source_definition_version?: number | null;
          source_revision?: number | null;
          source_type?: string | null;
          state?: string | null;
          sync_revision?: number | null;
          timezone_revision?: number | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "gamification_source_outcomes_source_definition_fk";
            columns: ["source_type", "source_definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_source_definitions";
            referencedColumns: ["source_type", "version"];
          },
          {
            foreignKeyName: "gamification_source_outcomes_source_definition_fk";
            columns: ["source_type", "source_definition_version"];
            isOneToOne: false;
            referencedRelation: "gamification_source_definitions_v";
            referencedColumns: ["source_type", "version"];
          },
        ];
      };
      gamification_source_definitions_v: {
        Row: {
          completion_id_kind: string;
          effective_at: string;
          id: string;
          scope_type: string;
          source_type: string;
          sync_revision: number;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          completion_id_kind?: string | null;
          effective_at?: string | null;
          id?: string | null;
          scope_type?: string | null;
          source_type?: string | null;
          sync_revision?: number | null;
          version?: number | null;
        };
        Update: {
          completion_id_kind?: string | null;
          effective_at?: string | null;
          id?: string | null;
          scope_type?: string | null;
          source_type?: string | null;
          sync_revision?: number | null;
          version?: number | null;
        };
        Relationships: [];
      };
      gamification_xp_rules_v: {
        Row: {
          allowed_source_types: string[];
          awarded_xp: number;
          effective_at: string;
          id: string;
          rule_id: string;
          rule_version: number;
          sync_revision: number;
        };
        ComputedFields: never;
        Insert: {
          allowed_source_types?: string[] | null;
          awarded_xp?: number | null;
          effective_at?: string | null;
          id?: string | null;
          rule_id?: string | null;
          rule_version?: number | null;
          sync_revision?: number | null;
        };
        Update: {
          allowed_source_types?: string[] | null;
          awarded_xp?: number | null;
          effective_at?: string | null;
          id?: string | null;
          rule_id?: string | null;
          rule_version?: number | null;
          sync_revision?: number | null;
        };
        Relationships: [];
      };
      localized_catalog_recipes: {
        Row: {
          content: Json | null;
          cook_time_minutes: number | null;
          default_servings: number;
          dietary_tags: string[];
          difficulty: string | null;
          dish_types: string[];
          external_id: string;
          id: string;
          original: Json | null;
          requested_locale: string | null;
          resolved_locale: string | null;
          search_titles: string | null;
          slug: string;
          sort_order: number;
          source_version: number | null;
          status: string;
          title: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [];
      };
      recipe_editor_drafts: {
        Row: {
          author_id: string;
          created_at: string;
          document: NonNullable<Json>;
          owner_id: string;
          recipe_id: string;
          reviewer_id: string | null;
          version: number;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      adjust_fridge_item_quantity: {
        Args: {
          p_created_at: string;
          p_delta: number;
          p_household_id: string;
          p_item_id: string;
          p_operation_id: string;
          p_transaction_id: string;
        };
        Returns: string;
      };
      apply_gamification_command: {
        Args: { p_command: Json; p_operation_id: string };
        Returns: Json;
      };
      apply_plus_household_event: {
        Args: {
          p_active: boolean;
          p_event_id?: string;
          p_event_timestamp_ms?: number;
          p_expires_at: string;
          p_household_id: string;
          p_subscriber_user_id: string;
        };
        Returns: boolean;
      };
      apply_recipe_publication: {
        Args: { p_entry: Json; p_locales: Json };
        Returns: {
          author_id: string;
          created_at: string;
          document: NonNullable<Json>;
          owner_id: string;
          recipe_id: string;
          reviewer_id: string | null;
          version: number;
        }[];
        SetofOptions: {
          from: "*";
          to: "recipe_editor_versions";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      apply_shopping_run: {
        Args: {
          p_action: string;
          p_domain_day: string;
          p_household_id: string;
          p_inventory_item_ids: string[];
          p_occurred_at: string;
          p_operation_id: string;
          p_payload: Json;
          p_shopping_run_id: string;
          p_timezone_revision: number;
          p_transfer_leg_ids: string[];
        };
        Returns: Json;
      };
      apply_shopping_run_with_history: {
        Args: {
          p_action: string;
          p_domain_day: string;
          p_history: Json;
          p_household_id: string;
          p_inventory_item_ids: string[];
          p_occurred_at: string;
          p_operation_id: string;
          p_payload: Json;
          p_shopping_run_id: string;
          p_timezone_revision: number;
          p_transfer_leg_ids: string[];
        };
        Returns: Json;
      };
      assign_ai_household: {
        Args: {
          p_entitlement_expires_at: string;
          p_event_id?: string;
          p_event_timestamp_ms?: number;
          p_subscriber_user_id: string;
          p_target_household_id: string;
        };
        Returns: boolean;
      };
      block_household_member: { Args: { blocked_uid: string; hid: string }; Returns: undefined };
      book_ai_credit: {
        Args: {
          p_action: string;
          p_expected_subscriber_user_id?: string;
          p_household_id: string;
          p_monthly_limit?: number;
          p_request_id: string;
        };
        Returns: {
          blocked: boolean;
          credit_limit: number;
          credits_remaining: number;
          credits_used: number;
          warning_reached: boolean;
        }[];
      };
      complete_cooking_session: {
        Args: {
          p_action: string;
          p_completed_at: string;
          p_cooking_session_id: string;
          p_domain_day: string;
          p_evidence_id: string;
          p_household_id: string;
          p_operation_id: string;
          p_payload: Json;
          p_recipe_id: string;
          p_started_at: string;
          p_timezone_revision: number;
        };
        Returns: Json;
      };
      consume_fridge_item_quantity: {
        Args: {
          p_consume_operation_id: string;
          p_created_at: string;
          p_delta: number;
          p_expiry_date?: string;
          p_household_id: string;
          p_item_id: string;
          p_operation_id: string;
          p_transaction_id: string;
        };
        Returns: string;
      };
      correct_fridge_item_quantity: {
        Args: {
          p_created_at: string;
          p_expected_quantity: number;
          p_household_id: string;
          p_item_id: string;
          p_new_quantity: number;
          p_operation_id: string;
          p_transaction_id: string;
        };
        Returns: string;
      };
      create_household: { Args: { household_name: string }; Returns: string };
      deactivate_ai_household: {
        Args: { p_event_id?: string; p_event_timestamp_ms?: number; p_subscriber_user_id: string };
        Returns: boolean;
      };
      delete_fridge_item_quantity: {
        Args: {
          p_created_at: string;
          p_household_id: string;
          p_item_id: string;
          p_operation_id: string;
          p_transaction_id: string;
        };
        Returns: string;
      };
      delete_household_with_gamification: { Args: { p_household_id: string }; Returns: undefined };
      get_ai_credit_status: {
        Args: { p_household_id: string; p_monthly_limit?: number };
        Returns: {
          blocked: boolean;
          credit_limit: number;
          credits_remaining: number;
          credits_used: number;
          warning_reached: boolean;
        }[];
      };
      get_ai_household_food_rule_snapshot: {
        Args: { p_household_id: string; p_requester_user_id: string };
        Returns: Json;
      };
      get_brochure_zip_scan_status: {
        Args: { p_zip_code: string };
        Returns: {
          last_error: string;
          last_successful_at: string;
          next_attempt_at: string;
          requested_at: string;
        }[];
      };
      get_pending_brochure_zip_scans: {
        Args: { p_limit?: number };
        Returns: {
          zip_code: string;
        }[];
      };
      hide_manual_product: { Args: { pid: string }; Returns: undefined };
      household_blocked_member_profiles: {
        Args: { hid: string };
        Returns: {
          display_name: string;
          user_id: string;
        }[];
      };
      household_member_profiles: {
        Args: { hid: string };
        Returns: {
          avatar_url: string;
          display_name: string;
          joined_at: string;
          role: string;
          user_id: string;
        }[];
      };
      merge_undo_fridge_item_open: {
        Args: {
          p_created_at: string;
          p_household_id: string;
          p_notes: string;
          p_reversal_of: string;
          p_reversal_transaction_id: string;
        };
        Returns: string;
      };
      move_fridge_item: {
        Args: {
          p_created_at: string;
          p_expected_location_id: string;
          p_expected_quantity: number;
          p_household_id: string;
          p_in_transaction_id: string;
          p_item_id: string;
          p_new_location_id: string;
          p_operation_id: string;
          p_out_transaction_id: string;
        };
        Returns: string;
      };
      prepare_account_deletion: { Args: Record<PropertyKey, never>; Returns: undefined };
      publish_recipe: {
        Args: {
          p_action: string;
          p_domain_day: string;
          p_household_id: string;
          p_occurred_at: string;
          p_operation_id: string;
          p_payload: Json;
          p_publication_id: string;
          p_recipe_id: string;
          p_timezone_revision: number;
        };
        Returns: Json;
      };
      reconcile_gamification_projection: { Args: { p_evidence_id: string }; Returns: Json };
      record_brochure_zip_scan_failure: {
        Args: { p_error: string; p_zip_code: string };
        Returns: undefined;
      };
      redeem_invite:
        | { Args: { invite_code: string }; Returns: string }
        | { Args: { invite_token: string }; Returns: string };
      refund_ai_credit: {
        Args: { p_request_id: string; p_subscriber_user_id: string };
        Returns: boolean;
      };
      replace_brochure_zip: { Args: { p_records: Json; p_zip_code: string }; Returns: undefined };
      report_shared_content: {
        Args: {
          p_household_id: string;
          p_kind: string;
          p_reason: string;
          p_subtarget_id: string;
          p_target_id: string;
        };
        Returns: string;
      };
      request_brochure_zip_scan: {
        Args: { p_zip_code: string };
        Returns: {
          last_error: string;
          last_successful_at: string;
          next_attempt_at: string;
          requested_at: string;
        }[];
      };
      restore_inventory_consume_transaction: {
        Args: {
          p_consume_operation_id: string;
          p_created_at: string;
          p_household_id: string;
          p_item_id: string;
          p_operation_id: string;
          p_reversal_of: string;
          p_transaction_id: string;
        };
        Returns: string;
      };
      reverse_inventory_consume_transaction: {
        Args: {
          p_consume_operation_id: string;
          p_created_at: string;
          p_household_id: string;
          p_item_id: string;
          p_operation_id: string;
          p_reversal_of: string;
          p_reversal_transaction_id: string;
        };
        Returns: string;
      };
      reverse_inventory_quantity_transaction: {
        Args: {
          p_created_at: string;
          p_household_id: string;
          p_item_id: string;
          p_notes: string;
          p_reversal_of: string;
          p_reversal_transaction_id: string;
        };
        Returns: string;
      };
      reverse_move_fridge_item: {
        Args: {
          p_created_at: string;
          p_expected_location_id: string;
          p_expected_quantity: number;
          p_household_id: string;
          p_in_transaction_id: string;
          p_item_id: string;
          p_new_location_id: string;
          p_notes: string;
          p_operation_id: string;
          p_out_transaction_id: string;
          p_reversal_of: string;
        };
        Returns: string;
      };
      save_private_meal_log: {
        Args: {
          p_action: string;
          p_domain_day: string;
          p_entries: Json;
          p_logged_on: string;
          p_meal_log_id: string;
          p_occurred_at: string;
          p_operation_id: string;
          p_timezone_revision: number;
        };
        Returns: {
          command_kind: string;
          domain_day: string;
          entry_ids: Json;
          logged_on: string;
          logical_source_key: string;
          meal_log_id: string;
          operation_id: string;
          owner_account_id: string;
          save_revision: number;
          saved_at: string;
          source_domain_day: string;
          source_occurred_at: string;
          source_state: string;
          source_type: string;
          state: string;
          updated_at: string;
        }[];
      };
      set_ai_consent: { Args: { p_granted: boolean; p_version: number }; Returns: undefined };
      set_gamification_timezone: {
        Args: { p_scope_id: string; p_scope_type: string; p_timezone_name: string };
        Returns: Json;
      };
      set_meal_plan_completion: {
        Args: {
          p_action: string;
          p_household_id: string;
          p_meal_plan_id: string;
          p_occurred_at: string;
          p_operation_id: string;
          p_week_start_date: string;
        };
        Returns: {
          completed_at: string;
          completion_id: string;
          completion_revision: number;
          completion_state: string;
          household_id: string;
          logical_source_key: string;
          meal_plan_id: string;
          operation_id: string;
          source_state: string;
          source_type: string;
          updated_at: string;
          week_start_date: string;
        }[];
      };
      split_fridge_item_open: {
        Args: {
          p_created_at: string;
          p_expected_source_quantity: number;
          p_expiry_user_set: boolean;
          p_household_id: string;
          p_new_expiry_date: string;
          p_open_quantity: number;
          p_opened_at: string;
          p_opened_item_id: string;
          p_source_item_id: string;
          p_transaction_id: string;
        };
        Returns: string;
      };
      unblock_household_member: { Args: { blocked_uid: string; hid: string }; Returns: undefined };
    };
    Enums: {
      [_ in never]: never;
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
