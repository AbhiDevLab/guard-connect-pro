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
      alerts: {
        Row: {
          booking_id: string | null
          created_at: string
          id: string
          is_read: boolean | null
          message: string
          title: string
          type: Database["public"]["Enums"]["alert_type"]
          user_id: string
        }
        Insert: {
          booking_id?: string | null
          created_at?: string
          id?: string
          is_read?: boolean | null
          message: string
          title: string
          type?: Database["public"]["Enums"]["alert_type"]
          user_id: string
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          id?: string
          is_read?: boolean | null
          message?: string
          title?: string
          type?: Database["public"]["Enums"]["alert_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alerts_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      anomaly_alerts: {
        Row: {
          ai_confidence: number | null
          alert_type: string
          booking_id: string | null
          created_at: string
          description: string
          guard_id: string | null
          id: string
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          status: string
        }
        Insert: {
          ai_confidence?: number | null
          alert_type: string
          booking_id?: string | null
          created_at?: string
          description: string
          guard_id?: string | null
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          status?: string
        }
        Update: {
          ai_confidence?: number | null
          alert_type?: string
          booking_id?: string | null
          created_at?: string
          description?: string
          guard_id?: string | null
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "anomaly_alerts_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anomaly_alerts_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: false
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_messages: {
        Row: {
          booking_id: string
          content: string
          created_at: string
          id: string
          is_read: boolean
          sender_id: string
        }
        Insert: {
          booking_id: string
          content: string
          created_at?: string
          id?: string
          is_read?: boolean
          sender_id: string
        }
        Update: {
          booking_id?: string
          content?: string
          created_at?: string
          id?: string
          is_read?: boolean
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_messages_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          client_id: string
          created_at: string
          duration_hours: number
          guard_id: string | null
          id: string
          location_address: string
          location_lat: number | null
          location_lng: number | null
          notes: string | null
          num_guards: number | null
          payment_intent_id: string | null
          payment_status: string | null
          scheduled_date: string
          service_type: Database["public"]["Enums"]["service_type"]
          start_time: string
          status: Database["public"]["Enums"]["booking_status"] | null
          total_amount: number | null
          updated_at: string
        }
        Insert: {
          client_id: string
          created_at?: string
          duration_hours: number
          guard_id?: string | null
          id?: string
          location_address: string
          location_lat?: number | null
          location_lng?: number | null
          notes?: string | null
          num_guards?: number | null
          payment_intent_id?: string | null
          payment_status?: string | null
          scheduled_date: string
          service_type: Database["public"]["Enums"]["service_type"]
          start_time: string
          status?: Database["public"]["Enums"]["booking_status"] | null
          total_amount?: number | null
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          duration_hours?: number
          guard_id?: string | null
          id?: string
          location_address?: string
          location_lat?: number | null
          location_lng?: number | null
          notes?: string | null
          num_guards?: number | null
          payment_intent_id?: string | null
          payment_status?: string | null
          scheduled_date?: string
          service_type?: Database["public"]["Enums"]["service_type"]
          start_time?: string
          status?: Database["public"]["Enums"]["booking_status"] | null
          total_amount?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: false
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          is_from_support: boolean | null
          is_read: boolean | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_from_support?: boolean | null
          is_read?: boolean | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_from_support?: boolean | null
          is_read?: boolean | null
          user_id?: string
        }
        Relationships: []
      }
      client_smart_devices: {
        Row: {
          client_id: string
          created_at: string
          device_brand: string
          device_name: string
          device_type: Database["public"]["Enums"]["device_type"]
          id: string
          is_enabled: boolean
          last_triggered_at: string | null
          phone_number: string | null
          updated_at: string
          webhook_url: string | null
        }
        Insert: {
          client_id: string
          created_at?: string
          device_brand?: string
          device_name: string
          device_type?: Database["public"]["Enums"]["device_type"]
          id?: string
          is_enabled?: boolean
          last_triggered_at?: string | null
          phone_number?: string | null
          updated_at?: string
          webhook_url?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string
          device_brand?: string
          device_name?: string
          device_type?: Database["public"]["Enums"]["device_type"]
          id?: string
          is_enabled?: boolean
          last_triggered_at?: string | null
          phone_number?: string | null
          updated_at?: string
          webhook_url?: string | null
        }
        Relationships: []
      }
      emergency_contacts: {
        Row: {
          client_id: string
          contact_name: string
          created_at: string
          id: string
          phone_number: string
          priority: number
          updated_at: string
        }
        Insert: {
          client_id: string
          contact_name: string
          created_at?: string
          id?: string
          phone_number: string
          priority: number
          updated_at?: string
        }
        Update: {
          client_id?: string
          contact_name?: string
          created_at?: string
          id?: string
          phone_number?: string
          priority?: number
          updated_at?: string
        }
        Relationships: []
      }
      favorite_guards: {
        Row: {
          client_id: string
          created_at: string
          guard_id: string
          id: string
        }
        Insert: {
          client_id: string
          created_at?: string
          guard_id: string
          id?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          guard_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorite_guards_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: false
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
        ]
      }
      guard_availability: {
        Row: {
          created_at: string
          day_of_week: number
          end_time: string
          guard_id: string
          id: string
          is_available: boolean | null
          start_time: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          day_of_week: number
          end_time: string
          guard_id: string
          id?: string
          is_available?: boolean | null
          start_time: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          end_time?: string
          guard_id?: string
          id?: string
          is_available?: boolean | null
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guard_availability_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: false
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
        ]
      }
      guard_bank_details: {
        Row: {
          account_holder_name: string
          account_number: string
          created_at: string
          guard_id: string
          id: string
          institution_name: string
          institution_number: string
          transit_number: string
          updated_at: string
        }
        Insert: {
          account_holder_name?: string
          account_number?: string
          created_at?: string
          guard_id: string
          id?: string
          institution_name?: string
          institution_number?: string
          transit_number?: string
          updated_at?: string
        }
        Update: {
          account_holder_name?: string
          account_number?: string
          created_at?: string
          guard_id?: string
          id?: string
          institution_name?: string
          institution_number?: string
          transit_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guard_bank_details_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: true
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
        ]
      }
      guard_certifications: {
        Row: {
          certificate_number: string | null
          certification_name: string
          certification_type: string
          created_at: string
          document_url: string | null
          expiry_date: string | null
          guard_id: string
          id: string
          is_verified: boolean | null
          issued_date: string | null
          issuing_authority: string | null
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          certificate_number?: string | null
          certification_name: string
          certification_type: string
          created_at?: string
          document_url?: string | null
          expiry_date?: string | null
          guard_id: string
          id?: string
          is_verified?: boolean | null
          issued_date?: string | null
          issuing_authority?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          certificate_number?: string | null
          certification_name?: string
          certification_type?: string
          created_at?: string
          document_url?: string | null
          expiry_date?: string | null
          guard_id?: string
          id?: string
          is_verified?: boolean | null
          issued_date?: string | null
          issuing_authority?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "guard_certifications_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: false
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
        ]
      }
      guard_locations: {
        Row: {
          booking_id: string | null
          guard_id: string
          id: string
          lat: number
          lng: number
          recorded_at: string
        }
        Insert: {
          booking_id?: string | null
          guard_id: string
          id?: string
          lat: number
          lng: number
          recorded_at?: string
        }
        Update: {
          booking_id?: string | null
          guard_id?: string
          id?: string
          lat?: number
          lng?: number
          recorded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guard_locations_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guard_locations_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: false
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
        ]
      }
      guard_registration_details: {
        Row: {
          available_days:
            | Database["public"]["Enums"]["availability_days"]
            | null
          can_do_mobile_patrol: boolean | null
          city: string | null
          created_at: string
          current_address: string | null
          date_of_birth: string | null
          declaration_signed: boolean | null
          declaration_signed_at: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          emergency_contact_relationship: string | null
          fathers_spouse_name: string | null
          first_aid_cpr_expiry: string | null
          gender: Database["public"]["Enums"]["gender_type"] | null
          gov_id_expiry: string | null
          gov_id_number: string | null
          gov_id_type: Database["public"]["Enums"]["gov_id_type"] | null
          guard_id: string
          has_fire_watch: boolean | null
          has_first_aid_cpr: boolean | null
          has_smart_serve: boolean | null
          has_use_of_force: boolean | null
          has_whmis: boolean | null
          id: string
          legally_allowed_to_work: boolean | null
          other_certifications: string | null
          postal_code: string | null
          preferred_shift:
            | Database["public"]["Enums"]["shift_preference"]
            | null
          previous_company_name: string | null
          province: string | null
          registration_completed: boolean | null
          security_license_expiry: string | null
          security_license_number: string | null
          sin_last_three: string | null
          sites_worked: string[] | null
          total_experience_months: number | null
          updated_at: string
        }
        Insert: {
          available_days?:
            | Database["public"]["Enums"]["availability_days"]
            | null
          can_do_mobile_patrol?: boolean | null
          city?: string | null
          created_at?: string
          current_address?: string | null
          date_of_birth?: string | null
          declaration_signed?: boolean | null
          declaration_signed_at?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relationship?: string | null
          fathers_spouse_name?: string | null
          first_aid_cpr_expiry?: string | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          gov_id_expiry?: string | null
          gov_id_number?: string | null
          gov_id_type?: Database["public"]["Enums"]["gov_id_type"] | null
          guard_id: string
          has_fire_watch?: boolean | null
          has_first_aid_cpr?: boolean | null
          has_smart_serve?: boolean | null
          has_use_of_force?: boolean | null
          has_whmis?: boolean | null
          id?: string
          legally_allowed_to_work?: boolean | null
          other_certifications?: string | null
          postal_code?: string | null
          preferred_shift?:
            | Database["public"]["Enums"]["shift_preference"]
            | null
          previous_company_name?: string | null
          province?: string | null
          registration_completed?: boolean | null
          security_license_expiry?: string | null
          security_license_number?: string | null
          sin_last_three?: string | null
          sites_worked?: string[] | null
          total_experience_months?: number | null
          updated_at?: string
        }
        Update: {
          available_days?:
            | Database["public"]["Enums"]["availability_days"]
            | null
          can_do_mobile_patrol?: boolean | null
          city?: string | null
          created_at?: string
          current_address?: string | null
          date_of_birth?: string | null
          declaration_signed?: boolean | null
          declaration_signed_at?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relationship?: string | null
          fathers_spouse_name?: string | null
          first_aid_cpr_expiry?: string | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          gov_id_expiry?: string | null
          gov_id_number?: string | null
          gov_id_type?: Database["public"]["Enums"]["gov_id_type"] | null
          guard_id?: string
          has_fire_watch?: boolean | null
          has_first_aid_cpr?: boolean | null
          has_smart_serve?: boolean | null
          has_use_of_force?: boolean | null
          has_whmis?: boolean | null
          id?: string
          legally_allowed_to_work?: boolean | null
          other_certifications?: string | null
          postal_code?: string | null
          preferred_shift?:
            | Database["public"]["Enums"]["shift_preference"]
            | null
          previous_company_name?: string | null
          province?: string | null
          registration_completed?: boolean | null
          security_license_expiry?: string | null
          security_license_number?: string | null
          sin_last_three?: string | null
          sites_worked?: string[] | null
          total_experience_months?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guard_registration_details_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: true
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
        ]
      }
      guard_reviews: {
        Row: {
          booking_id: string
          client_id: string
          communication_rating: number | null
          created_at: string
          guard_id: string
          id: string
          professionalism_rating: number | null
          punctuality_rating: number | null
          rating: number
          review_text: string | null
          updated_at: string
        }
        Insert: {
          booking_id: string
          client_id: string
          communication_rating?: number | null
          created_at?: string
          guard_id: string
          id?: string
          professionalism_rating?: number | null
          punctuality_rating?: number | null
          rating: number
          review_text?: string | null
          updated_at?: string
        }
        Update: {
          booking_id?: string
          client_id?: string
          communication_rating?: number | null
          created_at?: string
          guard_id?: string
          id?: string
          professionalism_rating?: number | null
          punctuality_rating?: number | null
          rating?: number
          review_text?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guard_reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guard_reviews_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: false
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
        ]
      }
      guard_verifications: {
        Row: {
          address_document_url: string | null
          address_verified: boolean | null
          background_check_completed_at: string | null
          background_check_status: string | null
          created_at: string
          guard_id: string
          id: string
          identity_document_url: string | null
          identity_verified: boolean | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["verification_status"]
          updated_at: string
        }
        Insert: {
          address_document_url?: string | null
          address_verified?: boolean | null
          background_check_completed_at?: string | null
          background_check_status?: string | null
          created_at?: string
          guard_id: string
          id?: string
          identity_document_url?: string | null
          identity_verified?: boolean | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
          updated_at?: string
        }
        Update: {
          address_document_url?: string | null
          address_verified?: boolean | null
          background_check_completed_at?: string | null
          background_check_status?: string | null
          created_at?: string
          guard_id?: string
          id?: string
          identity_document_url?: string | null
          identity_verified?: boolean | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guard_verifications_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: true
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
        ]
      }
      guards: {
        Row: {
          avatar_url: string | null
          created_at: string
          current_lat: number | null
          current_lng: number | null
          full_name: string
          hourly_rate: number | null
          id: string
          is_available: boolean | null
          phone: string | null
          rating: number | null
          total_shifts: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          current_lat?: number | null
          current_lng?: number | null
          full_name: string
          hourly_rate?: number | null
          id?: string
          is_available?: boolean | null
          phone?: string | null
          rating?: number | null
          total_shifts?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          current_lat?: number | null
          current_lng?: number | null
          full_name?: string
          hourly_rate?: number | null
          id?: string
          is_available?: boolean | null
          phone?: string | null
          rating?: number | null
          total_shifts?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      incidents: {
        Row: {
          booking_id: string | null
          created_at: string
          description: string
          guard_id: string
          id: string
          incident_type: string
          lat: number | null
          lng: number | null
          location_description: string | null
          photo_urls: string[] | null
          severity: string
          shift_id: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          booking_id?: string | null
          created_at?: string
          description: string
          guard_id: string
          id?: string
          incident_type: string
          lat?: number | null
          lng?: number | null
          location_description?: string | null
          photo_urls?: string[] | null
          severity?: string
          shift_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          description?: string
          guard_id?: string
          id?: string
          incident_type?: string
          lat?: number | null
          lng?: number | null
          location_description?: string | null
          photo_urls?: string[] | null
          severity?: string
          shift_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "incidents_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidents_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: false
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidents_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount: number
          booking_id: string | null
          client_id: string
          created_at: string
          due_date: string | null
          guard_id: string | null
          id: string
          invoice_number: string
          paid_at: string | null
          status: string
          tax_amount: number | null
          total_amount: number
          updated_at: string
        }
        Insert: {
          amount: number
          booking_id?: string | null
          client_id: string
          created_at?: string
          due_date?: string | null
          guard_id?: string | null
          id?: string
          invoice_number: string
          paid_at?: string | null
          status?: string
          tax_amount?: number | null
          total_amount: number
          updated_at?: string
        }
        Update: {
          amount?: number
          booking_id?: string | null
          client_id?: string
          created_at?: string
          due_date?: string | null
          guard_id?: string | null
          id?: string
          invoice_number?: string
          paid_at?: string | null
          status?: string
          tax_amount?: number | null
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: false
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
        ]
      }
      patrol_checkpoints: {
        Row: {
          completed_at: string | null
          created_at: string
          guard_id: string
          id: string
          lat: number | null
          lng: number | null
          name: string
          notes: string | null
          shift_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          guard_id: string
          id?: string
          lat?: number | null
          lng?: number | null
          name: string
          notes?: string | null
          shift_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          guard_id?: string
          id?: string
          lat?: number | null
          lng?: number | null
          name?: string
          notes?: string | null
          shift_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "patrol_checkpoints_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: false
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patrol_checkpoints_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      patrol_routes: {
        Row: {
          booking_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          estimated_duration_minutes: number | null
          guard_id: string | null
          id: string
          name: string
          status: string
          updated_at: string
          waypoints: Json
        }
        Insert: {
          booking_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          estimated_duration_minutes?: number | null
          guard_id?: string | null
          id?: string
          name: string
          status?: string
          updated_at?: string
          waypoints?: Json
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          estimated_duration_minutes?: number | null
          guard_id?: string | null
          id?: string
          name?: string
          status?: string
          updated_at?: string
          waypoints?: Json
        }
        Relationships: [
          {
            foreignKeyName: "patrol_routes_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patrol_routes_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: false
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
        ]
      }
      phone_otp_codes: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          otp_code: string
          phone: string
          used: boolean
        }
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          otp_code: string
          phone: string
          used?: boolean
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          otp_code?: string
          phone?: string
          used?: boolean
        }
        Relationships: []
      }
      profile_change_requests: {
        Row: {
          admin_notes: string | null
          created_at: string
          current_value: string | null
          field_name: string
          id: string
          requested_value: string
          reviewed_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          current_value?: string | null
          field_name: string
          id?: string
          requested_value: string
          reviewed_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          current_value?: string | null
          field_name?: string
          id?: string
          requested_value?: string
          reviewed_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          city: string | null
          created_at: string
          current_address: string | null
          date_of_birth: string | null
          full_name: string | null
          gender: string | null
          id: string
          name_changed: boolean
          phone: string | null
          postal_code: string | null
          province: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          city?: string | null
          created_at?: string
          current_address?: string | null
          date_of_birth?: string | null
          full_name?: string | null
          gender?: string | null
          id?: string
          name_changed?: boolean
          phone?: string | null
          postal_code?: string | null
          province?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          city?: string | null
          created_at?: string
          current_address?: string | null
          date_of_birth?: string | null
          full_name?: string | null
          gender?: string | null
          id?: string
          name_changed?: boolean
          phone?: string | null
          postal_code?: string | null
          province?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      recurring_bookings: {
        Row: {
          client_id: string
          created_at: string
          duration_hours: number
          end_date: string | null
          frequency: Database["public"]["Enums"]["recurrence_frequency"]
          id: string
          is_active: boolean | null
          location_address: string
          location_lat: number | null
          location_lng: number | null
          next_booking_date: string | null
          notes: string | null
          num_guards: number | null
          preferred_guard_id: string | null
          service_type: Database["public"]["Enums"]["service_type"]
          start_date: string
          start_time: string
          updated_at: string
        }
        Insert: {
          client_id: string
          created_at?: string
          duration_hours: number
          end_date?: string | null
          frequency: Database["public"]["Enums"]["recurrence_frequency"]
          id?: string
          is_active?: boolean | null
          location_address: string
          location_lat?: number | null
          location_lng?: number | null
          next_booking_date?: string | null
          notes?: string | null
          num_guards?: number | null
          preferred_guard_id?: string | null
          service_type: Database["public"]["Enums"]["service_type"]
          start_date: string
          start_time: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          duration_hours?: number
          end_date?: string | null
          frequency?: Database["public"]["Enums"]["recurrence_frequency"]
          id?: string
          is_active?: boolean | null
          location_address?: string
          location_lat?: number | null
          location_lng?: number | null
          next_booking_date?: string | null
          notes?: string | null
          num_guards?: number | null
          preferred_guard_id?: string | null
          service_type?: Database["public"]["Enums"]["service_type"]
          start_date?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_bookings_preferred_guard_id_fkey"
            columns: ["preferred_guard_id"]
            isOneToOne: false
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
        ]
      }
      shifts: {
        Row: {
          booking_id: string | null
          check_in_time: string | null
          check_out_time: string | null
          created_at: string
          guard_id: string
          id: string
          notes: string | null
          status: string
          total_hours: number | null
          updated_at: string
        }
        Insert: {
          booking_id?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          created_at?: string
          guard_id: string
          id?: string
          notes?: string | null
          status?: string
          total_hours?: number | null
          updated_at?: string
        }
        Update: {
          booking_id?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          created_at?: string
          guard_id?: string
          id?: string
          notes?: string | null
          status?: string
          total_hours?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shifts_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shifts_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: false
            referencedRelation: "guards"
            referencedColumns: ["id"]
          },
        ]
      }
      sos_alerts: {
        Row: {
          booking_id: string | null
          client_id: string | null
          created_at: string
          emergency_called: boolean | null
          guard_id: string | null
          id: string
          lat: number | null
          lng: number | null
          message: string | null
          resolved_at: string | null
          status: string
          triggered_by: string | null
          webhook_sent: boolean | null
        }
        Insert: {
          booking_id?: string | null
          client_id?: string | null
          created_at?: string
          emergency_called?: boolean | null
          guard_id?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          message?: string | null
          resolved_at?: string | null
          status?: string
          triggered_by?: string | null
          webhook_sent?: boolean | null
        }
        Update: {
          booking_id?: string | null
          client_id?: string | null
          created_at?: string
          emergency_called?: boolean | null
          guard_id?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          message?: string | null
          resolved_at?: string | null
          status?: string
          triggered_by?: string | null
          webhook_sent?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "sos_alerts_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sos_alerts_guard_id_fkey"
            columns: ["guard_id"]
            isOneToOne: false
            referencedRelation: "guards"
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cleanup_expired_otp_codes: { Args: never; Returns: undefined }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_booking_participant: {
        Args: { _booking_id: string; _user_id: string }
        Returns: boolean
      }
      is_guard_assigned_to_client: {
        Args: { _client_id: string; _guard_id: string }
        Returns: boolean
      }
    }
    Enums: {
      alert_type: "info" | "warning" | "success" | "error"
      app_role: "client" | "guard" | "admin"
      availability_days: "weekdays" | "weekends" | "all"
      booking_status:
        | "requested"
        | "pending"
        | "confirmed"
        | "in_progress"
        | "completed"
        | "cancelled"
        | "awaiting_payment"
      device_type: "siren" | "camera" | "light"
      gender_type: "male" | "female" | "other"
      gov_id_type: "pr" | "work_permit" | "study_permit" | "citizen"
      recurrence_frequency: "daily" | "weekly" | "biweekly" | "monthly"
      service_type: "event" | "residential" | "commercial" | "personal"
      shift_preference: "day" | "night" | "both"
      verification_status: "pending" | "in_review" | "approved" | "rejected"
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
      alert_type: ["info", "warning", "success", "error"],
      app_role: ["client", "guard", "admin"],
      availability_days: ["weekdays", "weekends", "all"],
      booking_status: [
        "requested",
        "pending",
        "confirmed",
        "in_progress",
        "completed",
        "cancelled",
        "awaiting_payment",
      ],
      device_type: ["siren", "camera", "light"],
      gender_type: ["male", "female", "other"],
      gov_id_type: ["pr", "work_permit", "study_permit", "citizen"],
      recurrence_frequency: ["daily", "weekly", "biweekly", "monthly"],
      service_type: ["event", "residential", "commercial", "personal"],
      shift_preference: ["day", "night", "both"],
      verification_status: ["pending", "in_review", "approved", "rejected"],
    },
  },
} as const
