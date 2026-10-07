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
      audit_logs: {
        Row: {
          action: string
          branch_id: string | null
          counter_id: string | null
          created_at: string
          device_id: string | null
          employee_id: string | null
          id: string
          ip_address: string | null
          module: string
          new_values: Json | null
          old_values: Json | null
          record_id: string | null
          record_type: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          branch_id?: string | null
          counter_id?: string | null
          created_at?: string
          device_id?: string | null
          employee_id?: string | null
          id?: string
          ip_address?: string | null
          module: string
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          record_type?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          branch_id?: string | null
          counter_id?: string | null
          created_at?: string
          device_id?: string | null
          employee_id?: string | null
          id?: string
          ip_address?: string | null
          module?: string
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          record_type?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_counter_id_fkey"
            columns: ["counter_id"]
            isOneToOne: false
            referencedRelation: "billing_counters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_counters: {
        Row: {
          branch_id: string
          counter_code: string
          counter_name: string
          counter_type: string
          created_at: string
          description: string | null
          id: string
          invoice_prefix: string | null
          status: string
          updated_at: string
        }
        Insert: {
          branch_id: string
          counter_code: string
          counter_name: string
          counter_type?: string
          created_at?: string
          description?: string | null
          id?: string
          invoice_prefix?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          branch_id?: string
          counter_code?: string
          counter_name?: string
          counter_type?: string
          created_at?: string
          description?: string | null
          id?: string
          invoice_prefix?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_counters_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_items: {
        Row: {
          booking_id: string
          discount: number
          id: string
          net_amount: number
          quantity: number
          service_id: string
          status: string
          tax: number
          unit_price: number
        }
        Insert: {
          booking_id: string
          discount?: number
          id?: string
          net_amount?: number
          quantity?: number
          service_id: string
          status?: string
          tax?: number
          unit_price?: number
        }
        Update: {
          booking_id?: string
          discount?: number
          id?: string
          net_amount?: number
          quantity?: number
          service_id?: string
          status?: string
          tax?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "booking_items_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_items_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          appointment_date: string | null
          appointment_time: string | null
          booking_date: string
          booking_number: string
          booking_source: string
          booking_type: string
          branch_id: string
          checked_in_at: string | null
          corporate_id: string | null
          counter_id: string | null
          counter_session_id: string | null
          created_at: string
          created_by: string | null
          department_id: string | null
          doctor_id: string | null
          id: string
          local_uuid: string | null
          patient_id: string
          remarks: string | null
          status: string
          token_number: string | null
          total_amount: number
          updated_at: string
        }
        Insert: {
          appointment_date?: string | null
          appointment_time?: string | null
          booking_date?: string
          booking_number: string
          booking_source?: string
          booking_type?: string
          branch_id: string
          checked_in_at?: string | null
          corporate_id?: string | null
          counter_id?: string | null
          counter_session_id?: string | null
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          doctor_id?: string | null
          id?: string
          local_uuid?: string | null
          patient_id: string
          remarks?: string | null
          status?: string
          token_number?: string | null
          total_amount?: number
          updated_at?: string
        }
        Update: {
          appointment_date?: string | null
          appointment_time?: string | null
          booking_date?: string
          booking_number?: string
          booking_source?: string
          booking_type?: string
          branch_id?: string
          checked_in_at?: string | null
          corporate_id?: string | null
          counter_id?: string | null
          counter_session_id?: string | null
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          doctor_id?: string | null
          id?: string
          local_uuid?: string | null
          patient_id?: string
          remarks?: string | null
          status?: string
          token_number?: string | null
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_corporate_id_fkey"
            columns: ["corporate_id"]
            isOneToOne: false
            referencedRelation: "corporate_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_counter_id_fkey"
            columns: ["counter_id"]
            isOneToOne: false
            referencedRelation: "billing_counters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_counter_session_id_fkey"
            columns: ["counter_session_id"]
            isOneToOne: false
            referencedRelation: "counter_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      branch_service_prices: {
        Row: {
          branch_id: string
          discount_limit: number | null
          id: string
          mrp: number
          selling_price: number
          service_id: string
          status: string
        }
        Insert: {
          branch_id: string
          discount_limit?: number | null
          id?: string
          mrp: number
          selling_price: number
          service_id: string
          status?: string
        }
        Update: {
          branch_id?: string
          discount_limit?: number | null
          id?: string
          mrp?: number
          selling_price?: number
          service_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "branch_service_prices_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branch_service_prices_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          address: string | null
          alternate_phone: string | null
          branch_code: string
          branch_name: string
          city: string | null
          closing_time: string | null
          country: string | null
          created_at: string
          currency: string
          email: string | null
          gst_number: string | null
          id: string
          invoice_prefix: string
          legal_name: string | null
          logo_url: string | null
          opening_time: string | null
          organization_id: string | null
          phone: string | null
          pincode: string | null
          registration_number: string | null
          state: string | null
          status: string
          timezone: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          alternate_phone?: string | null
          branch_code: string
          branch_name: string
          city?: string | null
          closing_time?: string | null
          country?: string | null
          created_at?: string
          currency?: string
          email?: string | null
          gst_number?: string | null
          id?: string
          invoice_prefix?: string
          legal_name?: string | null
          logo_url?: string | null
          opening_time?: string | null
          organization_id?: string | null
          phone?: string | null
          pincode?: string | null
          registration_number?: string | null
          state?: string | null
          status?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          alternate_phone?: string | null
          branch_code?: string
          branch_name?: string
          city?: string | null
          closing_time?: string | null
          country?: string | null
          created_at?: string
          currency?: string
          email?: string | null
          gst_number?: string | null
          id?: string
          invoice_prefix?: string
          legal_name?: string | null
          logo_url?: string | null
          opening_time?: string | null
          organization_id?: string | null
          phone?: string | null
          pincode?: string | null
          registration_number?: string | null
          state?: string | null
          status?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "branches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_transfers: {
        Row: {
          amount: number
          branch_id: string
          counter_id: string | null
          counter_session_id: string | null
          created_at: string
          destination: string
          id: string
          received_by: string | null
          reference: string | null
          transferred_at: string
          transferred_by: string | null
        }
        Insert: {
          amount: number
          branch_id: string
          counter_id?: string | null
          counter_session_id?: string | null
          created_at?: string
          destination?: string
          id?: string
          received_by?: string | null
          reference?: string | null
          transferred_at?: string
          transferred_by?: string | null
        }
        Update: {
          amount?: number
          branch_id?: string
          counter_id?: string | null
          counter_session_id?: string | null
          created_at?: string
          destination?: string
          id?: string
          received_by?: string | null
          reference?: string | null
          transferred_at?: string
          transferred_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cash_transfers_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_transfers_counter_id_fkey"
            columns: ["counter_id"]
            isOneToOne: false
            referencedRelation: "billing_counters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_transfers_counter_session_id_fkey"
            columns: ["counter_session_id"]
            isOneToOne: false
            referencedRelation: "counter_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_transfers_received_by_fkey"
            columns: ["received_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_transfers_transferred_by_fkey"
            columns: ["transferred_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      corporate_clients: {
        Row: {
          billing_address: string | null
          code: string
          company_name: string
          contact_person: string | null
          created_at: string
          credit_limit: number | null
          discount_percent: number | null
          email: string | null
          gst_number: string | null
          id: string
          payment_terms: string | null
          phone: string | null
          status: string
        }
        Insert: {
          billing_address?: string | null
          code: string
          company_name: string
          contact_person?: string | null
          created_at?: string
          credit_limit?: number | null
          discount_percent?: number | null
          email?: string | null
          gst_number?: string | null
          id?: string
          payment_terms?: string | null
          phone?: string | null
          status?: string
        }
        Update: {
          billing_address?: string | null
          code?: string
          company_name?: string
          contact_person?: string | null
          created_at?: string
          credit_limit?: number | null
          discount_percent?: number | null
          email?: string | null
          gst_number?: string | null
          id?: string
          payment_terms?: string | null
          phone?: string | null
          status?: string
        }
        Relationships: []
      }
      counter_sessions: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          bank_collection: number
          branch_id: string
          card_collection: number
          cash_collection: number
          cash_difference: number | null
          closed_at: string | null
          closing_cash_entered: number | null
          closing_note: string | null
          counter_id: string
          created_at: string
          employee_id: string
          expense_amount: number
          id: string
          online_collection: number
          opened_at: string
          opening_cash: number
          opening_note: string | null
          other_collection: number
          refund_amount: number
          status: string
          system_expected_cash: number | null
          total_collection: number
          transfer_amount: number
          upi_collection: number
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          bank_collection?: number
          branch_id: string
          card_collection?: number
          cash_collection?: number
          cash_difference?: number | null
          closed_at?: string | null
          closing_cash_entered?: number | null
          closing_note?: string | null
          counter_id: string
          created_at?: string
          employee_id: string
          expense_amount?: number
          id?: string
          online_collection?: number
          opened_at?: string
          opening_cash?: number
          opening_note?: string | null
          other_collection?: number
          refund_amount?: number
          status?: string
          system_expected_cash?: number | null
          total_collection?: number
          transfer_amount?: number
          upi_collection?: number
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          bank_collection?: number
          branch_id?: string
          card_collection?: number
          cash_collection?: number
          cash_difference?: number | null
          closed_at?: string | null
          closing_cash_entered?: number | null
          closing_note?: string | null
          counter_id?: string
          created_at?: string
          employee_id?: string
          expense_amount?: number
          id?: string
          online_collection?: number
          opened_at?: string
          opening_cash?: number
          opening_note?: string | null
          other_collection?: number
          refund_amount?: number
          status?: string
          system_expected_cash?: number | null
          total_collection?: number
          transfer_amount?: number
          upi_collection?: number
        }
        Relationships: [
          {
            foreignKeyName: "counter_sessions_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "counter_sessions_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "counter_sessions_counter_id_fkey"
            columns: ["counter_id"]
            isOneToOne: false
            referencedRelation: "billing_counters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "counter_sessions_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          branch_id: string | null
          code: string
          created_at: string
          description: string | null
          id: string
          name: string
          status: string
        }
        Insert: {
          branch_id?: string | null
          code: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          status?: string
        }
        Update: {
          branch_id?: string | null
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "departments_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      diagnostic_reports: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          booking_id: string | null
          branch_id: string
          created_at: string
          file_path: string | null
          id: string
          patient_id: string
          prepared_by: string | null
          report_date: string
          report_number: string
          reviewed_by: string | null
          service_id: string | null
          status: string
          updated_at: string
          version: number
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          booking_id?: string | null
          branch_id: string
          created_at?: string
          file_path?: string | null
          id?: string
          patient_id: string
          prepared_by?: string | null
          report_date?: string
          report_number: string
          reviewed_by?: string | null
          service_id?: string | null
          status?: string
          updated_at?: string
          version?: number
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          booking_id?: string | null
          branch_id?: string
          created_at?: string
          file_path?: string | null
          id?: string
          patient_id?: string
          prepared_by?: string | null
          report_date?: string
          report_number?: string
          reviewed_by?: string | null
          service_id?: string | null
          status?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "diagnostic_reports_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnostic_reports_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnostic_reports_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnostic_reports_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnostic_reports_prepared_by_fkey"
            columns: ["prepared_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnostic_reports_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnostic_reports_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_approvals: {
        Row: {
          approval_time: string | null
          approved_by: string | null
          branch_id: string | null
          created_at: string
          id: string
          invoice_id: string | null
          reason: string | null
          requested_amount: number | null
          requested_by: string | null
          requested_percent: number | null
          status: string
        }
        Insert: {
          approval_time?: string | null
          approved_by?: string | null
          branch_id?: string | null
          created_at?: string
          id?: string
          invoice_id?: string | null
          reason?: string | null
          requested_amount?: number | null
          requested_by?: string | null
          requested_percent?: number | null
          status?: string
        }
        Update: {
          approval_time?: string | null
          approved_by?: string | null
          branch_id?: string | null
          created_at?: string
          id?: string
          invoice_id?: string | null
          reason?: string | null
          requested_amount?: number | null
          requested_by?: string | null
          requested_percent?: number | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "discount_approvals_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discount_approvals_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discount_approvals_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discount_approvals_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      doctors: {
        Row: {
          address: string | null
          commission_percent: number | null
          created_at: string
          doctor_code: string
          email: string | null
          full_name: string
          hospital: string | null
          id: string
          phone: string | null
          referral_type: string | null
          specialization: string | null
          status: string
        }
        Insert: {
          address?: string | null
          commission_percent?: number | null
          created_at?: string
          doctor_code: string
          email?: string | null
          full_name: string
          hospital?: string | null
          id?: string
          phone?: string | null
          referral_type?: string | null
          specialization?: string | null
          status?: string
        }
        Update: {
          address?: string | null
          commission_percent?: number | null
          created_at?: string
          doctor_code?: string
          email?: string | null
          full_name?: string
          hospital?: string | null
          id?: string
          phone?: string | null
          referral_type?: string | null
          specialization?: string | null
          status?: string
        }
        Relationships: []
      }
      employee_branch_access: {
        Row: {
          access_level: string
          branch_id: string
          employee_id: string
          id: string
          is_primary: boolean
        }
        Insert: {
          access_level?: string
          branch_id: string
          employee_id: string
          id?: string
          is_primary?: boolean
        }
        Update: {
          access_level?: string
          branch_id?: string
          employee_id?: string
          id?: string
          is_primary?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "employee_branch_access_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_branch_access_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_roles: {
        Row: {
          employee_id: string
          role_id: string
        }
        Insert: {
          employee_id: string
          role_id: string
        }
        Update: {
          employee_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_roles_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          branch_id: string | null
          created_at: string
          deleted_at: string | null
          department_id: string | null
          designation: string | null
          discount_limit: number
          email: string | null
          employee_code: string
          full_name: string
          id: string
          joining_date: string | null
          phone: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          branch_id?: string | null
          created_at?: string
          deleted_at?: string | null
          department_id?: string | null
          designation?: string | null
          discount_limit?: number
          email?: string | null
          employee_code: string
          full_name: string
          id?: string
          joining_date?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          deleted_at?: string | null
          department_id?: string | null
          designation?: string | null
          discount_limit?: number
          email?: string | null
          employee_code?: string
          full_name?: string
          id?: string
          joining_date?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          approved_by: string | null
          branch_id: string
          category: string
          counter_id: string | null
          counter_session_id: string | null
          created_at: string
          description: string | null
          employee_id: string | null
          expense_date: string
          expense_number: string
          id: string
          payment_mode: string
        }
        Insert: {
          amount: number
          approved_by?: string | null
          branch_id: string
          category: string
          counter_id?: string | null
          counter_session_id?: string | null
          created_at?: string
          description?: string | null
          employee_id?: string | null
          expense_date?: string
          expense_number: string
          id?: string
          payment_mode?: string
        }
        Update: {
          amount?: number
          approved_by?: string | null
          branch_id?: string
          category?: string
          counter_id?: string | null
          counter_session_id?: string | null
          created_at?: string
          description?: string | null
          employee_id?: string | null
          expense_date?: string
          expense_number?: string
          id?: string
          payment_mode?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_counter_id_fkey"
            columns: ["counter_id"]
            isOneToOne: false
            referencedRelation: "billing_counters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_counter_session_id_fkey"
            columns: ["counter_session_id"]
            isOneToOne: false
            referencedRelation: "counter_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          description: string
          discount: number
          id: string
          invoice_id: string
          mrp: number
          net_amount: number
          quantity: number
          service_id: string | null
          tax_amount: number
          tax_rate: number
          unit_price: number
        }
        Insert: {
          description: string
          discount?: number
          id?: string
          invoice_id: string
          mrp?: number
          net_amount?: number
          quantity?: number
          service_id?: string | null
          tax_amount?: number
          tax_rate?: number
          unit_price?: number
        }
        Update: {
          description?: string
          discount?: number
          id?: string
          invoice_id?: string
          mrp?: number
          net_amount?: number
          quantity?: number
          service_id?: string | null
          tax_amount?: number
          tax_rate?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          booking_id: string | null
          branch_id: string
          cgst: number
          counter_id: string | null
          counter_session_id: string | null
          created_at: string
          created_by: string | null
          discount_amount: number
          due_amount: number
          employee_id: string | null
          gross_amount: number
          id: string
          igst: number
          invoice_date: string
          invoice_number: string
          local_uuid: string | null
          net_amount: number
          paid_amount: number
          patient_id: string
          payment_status: string
          print_count: number
          refunded_amount: number
          remarks: string | null
          sgst: number
          status: string
          taxable_amount: number
          total_tax: number
          updated_at: string
        }
        Insert: {
          booking_id?: string | null
          branch_id: string
          cgst?: number
          counter_id?: string | null
          counter_session_id?: string | null
          created_at?: string
          created_by?: string | null
          discount_amount?: number
          due_amount?: number
          employee_id?: string | null
          gross_amount?: number
          id?: string
          igst?: number
          invoice_date?: string
          invoice_number: string
          local_uuid?: string | null
          net_amount?: number
          paid_amount?: number
          patient_id: string
          payment_status?: string
          print_count?: number
          refunded_amount?: number
          remarks?: string | null
          sgst?: number
          status?: string
          taxable_amount?: number
          total_tax?: number
          updated_at?: string
        }
        Update: {
          booking_id?: string | null
          branch_id?: string
          cgst?: number
          counter_id?: string | null
          counter_session_id?: string | null
          created_at?: string
          created_by?: string | null
          discount_amount?: number
          due_amount?: number
          employee_id?: string | null
          gross_amount?: number
          id?: string
          igst?: number
          invoice_date?: string
          invoice_number?: string
          local_uuid?: string | null
          net_amount?: number
          paid_amount?: number
          patient_id?: string
          payment_status?: string
          print_count?: number
          refunded_amount?: number
          remarks?: string | null
          sgst?: number
          status?: string
          taxable_amount?: number
          total_tax?: number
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
            foreignKeyName: "invoices_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_counter_id_fkey"
            columns: ["counter_id"]
            isOneToOne: false
            referencedRelation: "billing_counters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_counter_session_id_fkey"
            columns: ["counter_session_id"]
            isOneToOne: false
            referencedRelation: "counter_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          branch_id: string | null
          created_at: string
          employee_id: string | null
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: string
        }
        Insert: {
          body?: string | null
          branch_id?: string | null
          created_at?: string
          employee_id?: string | null
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type?: string
        }
        Update: {
          body?: string | null
          branch_id?: string | null
          created_at?: string
          employee_id?: string | null
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      number_sequences: {
        Row: {
          current_value: number
          id: string
          padding: number
          prefix: string
          scope_key: string
        }
        Insert: {
          current_value?: number
          id?: string
          padding?: number
          prefix: string
          scope_key: string
        }
        Update: {
          current_value?: number
          id?: string
          padding?: number
          prefix?: string
          scope_key?: string
        }
        Relationships: []
      }
      organizations: {
        Row: {
          address: string | null
          alternate_phone: string | null
          bank_details: string | null
          cin_number: string | null
          city: string | null
          country: string | null
          created_at: string
          currency: string
          email: string | null
          gst_number: string | null
          id: string
          invoice_footer: string | null
          legal_name: string | null
          logo_url: string | null
          name: string
          pan_number: string | null
          phone: string | null
          pincode: string | null
          registration_number: string | null
          state: string | null
          tagline: string | null
          terms: string | null
          timezone: string
          updated_at: string
          website: string | null
        }
        Insert: {
          address?: string | null
          alternate_phone?: string | null
          bank_details?: string | null
          cin_number?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          currency?: string
          email?: string | null
          gst_number?: string | null
          id?: string
          invoice_footer?: string | null
          legal_name?: string | null
          logo_url?: string | null
          name: string
          pan_number?: string | null
          phone?: string | null
          pincode?: string | null
          registration_number?: string | null
          state?: string | null
          tagline?: string | null
          terms?: string | null
          timezone?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          alternate_phone?: string | null
          bank_details?: string | null
          cin_number?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          currency?: string
          email?: string | null
          gst_number?: string | null
          id?: string
          invoice_footer?: string | null
          legal_name?: string | null
          logo_url?: string | null
          name?: string
          pan_number?: string | null
          phone?: string | null
          pincode?: string | null
          registration_number?: string | null
          state?: string | null
          tagline?: string | null
          terms?: string | null
          timezone?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      package_services: {
        Row: {
          package_id: string
          service_id: string
        }
        Insert: {
          package_id: string
          service_id: string
        }
        Update: {
          package_id?: string
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "package_services_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      packages: {
        Row: {
          id: string
          mrp: number
          package_code: string
          package_name: string
          package_price: number
          status: string
          validity_days: number | null
        }
        Insert: {
          id?: string
          mrp?: number
          package_code: string
          package_name: string
          package_price?: number
          status?: string
          validity_days?: number | null
        }
        Update: {
          id?: string
          mrp?: number
          package_code?: string
          package_name?: string
          package_price?: number
          status?: string
          validity_days?: number | null
        }
        Relationships: []
      }
      patient_documents: {
        Row: {
          created_at: string
          doc_type: string | null
          file_path: string
          id: string
          patient_id: string
          title: string | null
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string
          doc_type?: string | null
          file_path: string
          id?: string
          patient_id: string
          title?: string | null
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          doc_type?: string | null
          file_path?: string
          id?: string
          patient_id?: string
          title?: string | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_documents_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          address: string | null
          age: number | null
          alternate_mobile: string | null
          blood_group: string | null
          branch_id: string | null
          city: string | null
          corporate_id: string | null
          created_at: string
          created_by: string | null
          date_of_birth: string | null
          deleted_at: string | null
          email: string | null
          emergency_contact: string | null
          emergency_contact_name: string | null
          emergency_relation: string | null
          full_name: string
          gender: string | null
          id: string
          mobile: string
          notes: string | null
          patient_code: string
          patient_type: string
          pincode: string | null
          record_version: number
          referral_doctor_id: string | null
          state: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          age?: number | null
          alternate_mobile?: string | null
          blood_group?: string | null
          branch_id?: string | null
          city?: string | null
          corporate_id?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          deleted_at?: string | null
          email?: string | null
          emergency_contact?: string | null
          emergency_contact_name?: string | null
          emergency_relation?: string | null
          full_name: string
          gender?: string | null
          id?: string
          mobile: string
          notes?: string | null
          patient_code: string
          patient_type?: string
          pincode?: string | null
          record_version?: number
          referral_doctor_id?: string | null
          state?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          age?: number | null
          alternate_mobile?: string | null
          blood_group?: string | null
          branch_id?: string | null
          city?: string | null
          corporate_id?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          deleted_at?: string | null
          email?: string | null
          emergency_contact?: string | null
          emergency_contact_name?: string | null
          emergency_relation?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          mobile?: string
          notes?: string | null
          patient_code?: string
          patient_type?: string
          pincode?: string | null
          record_version?: number
          referral_doctor_id?: string | null
          state?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patients_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patients_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          bank_reference: string | null
          branch_id: string
          counter_id: string | null
          counter_session_id: string | null
          created_at: string
          employee_id: string | null
          id: string
          invoice_id: string | null
          local_uuid: string | null
          patient_id: string
          payment_mode: string
          payment_number: string
          received_at: string
          remarks: string | null
          status: string
          transaction_reference: string | null
        }
        Insert: {
          amount: number
          bank_reference?: string | null
          branch_id: string
          counter_id?: string | null
          counter_session_id?: string | null
          created_at?: string
          employee_id?: string | null
          id?: string
          invoice_id?: string | null
          local_uuid?: string | null
          patient_id: string
          payment_mode: string
          payment_number: string
          received_at?: string
          remarks?: string | null
          status?: string
          transaction_reference?: string | null
        }
        Update: {
          amount?: number
          bank_reference?: string | null
          branch_id?: string
          counter_id?: string | null
          counter_session_id?: string | null
          created_at?: string
          employee_id?: string | null
          id?: string
          invoice_id?: string | null
          local_uuid?: string | null
          patient_id?: string
          payment_mode?: string
          payment_number?: string
          received_at?: string
          remarks?: string | null
          status?: string
          transaction_reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_counter_id_fkey"
            columns: ["counter_id"]
            isOneToOne: false
            referencedRelation: "billing_counters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_counter_session_id_fkey"
            columns: ["counter_session_id"]
            isOneToOne: false
            referencedRelation: "counter_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      permissions: {
        Row: {
          action: string
          code: string
          description: string | null
          id: string
          module: string
        }
        Insert: {
          action: string
          code: string
          description?: string | null
          id?: string
          module: string
        }
        Update: {
          action?: string
          code?: string
          description?: string | null
          id?: string
          module?: string
        }
        Relationships: []
      }
      refunds: {
        Row: {
          approved_by: string | null
          branch_id: string
          counter_id: string | null
          counter_session_id: string | null
          created_at: string
          id: string
          invoice_id: string
          patient_id: string | null
          payment_id: string | null
          processed_at: string | null
          processed_by: string | null
          reason: string | null
          refund_amount: number
          refund_mode: string
          refund_number: string
          requested_by: string | null
          status: string
        }
        Insert: {
          approved_by?: string | null
          branch_id: string
          counter_id?: string | null
          counter_session_id?: string | null
          created_at?: string
          id?: string
          invoice_id: string
          patient_id?: string | null
          payment_id?: string | null
          processed_at?: string | null
          processed_by?: string | null
          reason?: string | null
          refund_amount: number
          refund_mode?: string
          refund_number: string
          requested_by?: string | null
          status?: string
        }
        Update: {
          approved_by?: string | null
          branch_id?: string
          counter_id?: string | null
          counter_session_id?: string | null
          created_at?: string
          id?: string
          invoice_id?: string
          patient_id?: string | null
          payment_id?: string | null
          processed_at?: string | null
          processed_by?: string | null
          reason?: string | null
          refund_amount?: number
          refund_mode?: string
          refund_number?: string
          requested_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "refunds_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_counter_id_fkey"
            columns: ["counter_id"]
            isOneToOne: false
            referencedRelation: "billing_counters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_counter_session_id_fkey"
            columns: ["counter_session_id"]
            isOneToOne: false
            referencedRelation: "counter_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_processed_by_fkey"
            columns: ["processed_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      registered_devices: {
        Row: {
          branch_id: string | null
          browser: string | null
          counter_id: string | null
          device_id: string
          device_name: string | null
          device_type: string | null
          id: string
          last_sync_at: string | null
          registered_at: string
          registered_by: string | null
          status: string
        }
        Insert: {
          branch_id?: string | null
          browser?: string | null
          counter_id?: string | null
          device_id: string
          device_name?: string | null
          device_type?: string | null
          id?: string
          last_sync_at?: string | null
          registered_at?: string
          registered_by?: string | null
          status?: string
        }
        Update: {
          branch_id?: string | null
          browser?: string | null
          counter_id?: string | null
          device_id?: string
          device_name?: string | null
          device_type?: string | null
          id?: string
          last_sync_at?: string | null
          registered_at?: string
          registered_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "registered_devices_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registered_devices_counter_id_fkey"
            columns: ["counter_id"]
            isOneToOne: false
            referencedRelation: "billing_counters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registered_devices_registered_by_fkey"
            columns: ["registered_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      report_delivery_logs: {
        Row: {
          booking_id: string | null
          branch_id: string
          counter_id: string | null
          created_at: string
          delivered_at: string
          delivered_by: string | null
          delivery_method: string
          id: string
          otp_verified: boolean
          patient_id: string
          received_by_type: string
          receiver_id_number: string | null
          receiver_id_type: string | null
          receiver_name: string | null
          receiver_phone: string | null
          receiver_relation: string | null
          remarks: string | null
          report_id: string
          signature_path: string | null
        }
        Insert: {
          booking_id?: string | null
          branch_id: string
          counter_id?: string | null
          created_at?: string
          delivered_at?: string
          delivered_by?: string | null
          delivery_method: string
          id?: string
          otp_verified?: boolean
          patient_id: string
          received_by_type: string
          receiver_id_number?: string | null
          receiver_id_type?: string | null
          receiver_name?: string | null
          receiver_phone?: string | null
          receiver_relation?: string | null
          remarks?: string | null
          report_id: string
          signature_path?: string | null
        }
        Update: {
          booking_id?: string | null
          branch_id?: string
          counter_id?: string | null
          created_at?: string
          delivered_at?: string
          delivered_by?: string | null
          delivery_method?: string
          id?: string
          otp_verified?: boolean
          patient_id?: string
          received_by_type?: string
          receiver_id_number?: string | null
          receiver_id_type?: string | null
          receiver_name?: string | null
          receiver_phone?: string | null
          receiver_relation?: string | null
          remarks?: string | null
          report_id?: string
          signature_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "report_delivery_logs_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_delivery_logs_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_delivery_logs_counter_id_fkey"
            columns: ["counter_id"]
            isOneToOne: false
            referencedRelation: "billing_counters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_delivery_logs_delivered_by_fkey"
            columns: ["delivered_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_delivery_logs_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_delivery_logs_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "diagnostic_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      report_versions: {
        Row: {
          created_at: string
          file_path: string
          id: string
          note: string | null
          report_id: string
          uploaded_by: string | null
          version: number
        }
        Insert: {
          created_at?: string
          file_path: string
          id?: string
          note?: string | null
          report_id: string
          uploaded_by?: string | null
          version: number
        }
        Update: {
          created_at?: string
          file_path?: string
          id?: string
          note?: string | null
          report_id?: string
          uploaded_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "report_versions_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "diagnostic_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_versions_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          permission_id: string
          role_id: string
        }
        Insert: {
          permission_id: string
          role_id: string
        }
        Update: {
          permission_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          code: string
          created_at: string
          description: string | null
          id: string
          is_system: boolean
          name: string
        }
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          name: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          name?: string
        }
        Relationships: []
      }
      samples: {
        Row: {
          barcode: string | null
          booking_id: string | null
          booking_item_id: string | null
          branch_id: string | null
          collected_by: string | null
          collection_time: string | null
          created_at: string
          id: string
          patient_id: string | null
          remarks: string | null
          sample_code: string
          sample_type: string | null
          status: string
        }
        Insert: {
          barcode?: string | null
          booking_id?: string | null
          booking_item_id?: string | null
          branch_id?: string | null
          collected_by?: string | null
          collection_time?: string | null
          created_at?: string
          id?: string
          patient_id?: string | null
          remarks?: string | null
          sample_code: string
          sample_type?: string | null
          status?: string
        }
        Update: {
          barcode?: string | null
          booking_id?: string | null
          booking_item_id?: string | null
          branch_id?: string | null
          collected_by?: string | null
          collection_time?: string | null
          created_at?: string
          id?: string
          patient_id?: string | null
          remarks?: string | null
          sample_code?: string
          sample_type?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "samples_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "samples_booking_item_id_fkey"
            columns: ["booking_item_id"]
            isOneToOne: false
            referencedRelation: "booking_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "samples_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "samples_collected_by_fkey"
            columns: ["collected_by"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "samples_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      service_categories: {
        Row: {
          code: string
          description: string | null
          id: string
          name: string
          status: string
        }
        Insert: {
          code: string
          description?: string | null
          id?: string
          name: string
          status?: string
        }
        Update: {
          code?: string
          description?: string | null
          id?: string
          name?: string
          status?: string
        }
        Relationships: []
      }
      services: {
        Row: {
          category_id: string | null
          created_at: string
          department_id: string | null
          home_collection: boolean
          id: string
          mrp: number
          report_required: boolean
          sample_required: boolean
          sample_type: string | null
          selling_price: number
          service_code: string
          service_name: string
          status: string
          tax_rate: number
          turnaround_hours: number | null
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          department_id?: string | null
          home_collection?: boolean
          id?: string
          mrp?: number
          report_required?: boolean
          sample_required?: boolean
          sample_type?: string | null
          selling_price?: number
          service_code: string
          service_name: string
          status?: string
          tax_rate?: number
          turnaround_hours?: number | null
        }
        Update: {
          category_id?: string | null
          created_at?: string
          department_id?: string | null
          home_collection?: boolean
          id?: string
          mrp?: number
          report_required?: boolean
          sample_required?: boolean
          sample_type?: string | null
          selling_price?: number
          service_code?: string
          service_name?: string
          status?: string
          tax_rate?: number
          turnaround_hours?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "services_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "services_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      sync_logs: {
        Row: {
          branch_id: string | null
          created_at: string
          device_id: string | null
          employee_id: string | null
          entity: string
          error: string | null
          id: string
          local_uuid: string | null
          record_id: string | null
          status: string
        }
        Insert: {
          branch_id?: string | null
          created_at?: string
          device_id?: string | null
          employee_id?: string | null
          entity: string
          error?: string | null
          id?: string
          local_uuid?: string | null
          record_id?: string | null
          status?: string
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          device_id?: string | null
          employee_id?: string | null
          entity?: string
          error?: string | null
          id?: string
          local_uuid?: string | null
          record_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "sync_logs_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sync_logs_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      system_settings: {
        Row: {
          branch_id: string | null
          key: string
          scope: string
          updated_at: string
          value: Json
        }
        Insert: {
          branch_id?: string | null
          key: string
          scope?: string
          updated_at?: string
          value: Json
        }
        Update: {
          branch_id?: string | null
          key?: string
          scope?: string
          updated_at?: string
          value?: Json
        }
        Relationships: [
          {
            foreignKeyName: "system_settings_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_account: { Args: { _full_name?: string }; Returns: string }
      close_counter_session: {
        Args: { _note?: string; _physical_cash: number; _session: string }
        Returns: Json
      }
      collect_payment: {
        Args: {
          _amount: number
          _invoice: string
          _mode: string
          _reference?: string
          _session?: string
        }
        Returns: Json
      }
      counter_session_totals: { Args: { _session: string }; Returns: Json }
      create_booking: { Args: { _data: Json; _items: Json }; Returns: Json }
      create_invoice: {
        Args: {
          _booking: string
          _branch: string
          _counter: string
          _items: Json
          _patient: string
          _payments?: Json
          _remarks?: string
          _session: string
        }
        Returns: Json
      }
      current_employee_id: { Args: never; Returns: string }
      deliver_report: {
        Args: {
          _counter?: string
          _method: string
          _received_by_type: string
          _receiver_id_number?: string
          _receiver_id_type?: string
          _receiver_name?: string
          _receiver_phone?: string
          _receiver_relation?: string
          _remarks?: string
          _report: string
        }
        Returns: string
      }
      has_branch: { Args: { _branch: string }; Returns: boolean }
      has_perm: { Args: { _code: string }; Returns: boolean }
      is_employee: { Args: never; Returns: boolean }
      is_super_admin: { Args: never; Returns: boolean }
      log_audit: {
        Args: {
          _action: string
          _branch?: string
          _module: string
          _new?: Json
          _record_id: string
          _record_type: string
        }
        Returns: undefined
      }
      next_sequence: {
        Args: { _padding?: number; _prefix: string; _scope: string }
        Returns: string
      }
      open_counter_session: {
        Args: { _counter: string; _note?: string; _opening_cash: number }
        Returns: string
      }
      process_refund: {
        Args: {
          _amount: number
          _invoice: string
          _mode: string
          _reason: string
          _session?: string
        }
        Returns: string
      }
      register_patient: { Args: { _data: Json }; Returns: Json }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
