
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "academic_years": {
                  Row: {
                    "active": boolean,"created_at": string,"id": string,"name_ar": string,"name_en": string | null,"name_fr": string,"number": number,"university_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"name_ar": string,"name_en"?: string | null,"name_fr": string,"number": number,"university_id": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"name_ar"?: string,"name_en"?: string | null,"name_fr"?: string,"number"?: number,"university_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "academic_years_university_id_fkey"
      columns: ["university_id"]
isOneToOne: false
      referencedRelation: "universities"
      referencedColumns: ["id"]
    }
                  ]
                },"announcements": {
                  Row: {
                    "active": boolean,"body_ar": string,"body_en": string | null,"body_fr": string,"created_at": string,"id": string,"title_ar": string,"title_en": string | null,"title_fr": string,"year_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"body_ar": string,"body_en"?: string | null,"body_fr": string,"created_at"?: string,"id"?: string,"title_ar": string,"title_en"?: string | null,"title_fr": string,"year_id"?: string | null
                  }
                  Update: {
                    "active"?: boolean,"body_ar"?: string,"body_en"?: string | null,"body_fr"?: string,"created_at"?: string,"id"?: string,"title_ar"?: string,"title_en"?: string | null,"title_fr"?: string,"year_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "announcements_year_id_fkey"
      columns: ["year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"created_at": string,"data": Json | null,"entity": string,"entity_id": string | null,"id": number,"shop_id": string | null,"staff_id": string | null,"staff_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"created_at"?: string,"data"?: Json | null,"entity": string,"entity_id"?: string | null,"id"?: never,"shop_id"?: string | null,"staff_id"?: string | null,"staff_name"?: string | null
                  }
                  Update: {
                    "action"?: string,"created_at"?: string,"data"?: Json | null,"entity"?: string,"entity_id"?: string | null,"id"?: never,"shop_id"?: string | null,"staff_id"?: string | null,"staff_name"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"banners": {
                  Row: {
                    "active": boolean,"created_at": string,"ends_at": string | null,"experience": string,"id": string,"link": string | null,"starts_at": string,"text_ar": string,"text_en": string | null,"text_fr": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"ends_at"?: string | null,"experience"?: string,"id"?: string,"link"?: string | null,"starts_at"?: string,"text_ar": string,"text_en"?: string | null,"text_fr": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"ends_at"?: string | null,"experience"?: string,"id"?: string,"link"?: string | null,"starts_at"?: string,"text_ar"?: string,"text_en"?: string | null,"text_fr"?: string
                  }
                  Relationships: [
                    
                  ]
                },"cash_sessions": {
                  Row: {
                    "closed_at": string | null,"closed_by": string | null,"counted_m": number | null,"expected_m": number | null,"id": string,"note": string | null,"opened_at": string,"opened_by": string | null,"opening_m": number,"shop_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "closed_at"?: string | null,"closed_by"?: string | null,"counted_m"?: number | null,"expected_m"?: number | null,"id"?: string,"note"?: string | null,"opened_at"?: string,"opened_by"?: string | null,"opening_m": number,"shop_id": string
                  }
                  Update: {
                    "closed_at"?: string | null,"closed_by"?: string | null,"counted_m"?: number | null,"expected_m"?: number | null,"id"?: string,"note"?: string | null,"opened_at"?: string,"opened_by"?: string | null,"opening_m"?: number,"shop_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cash_sessions_closed_by_fkey"
      columns: ["closed_by"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "cash_sessions_opened_by_fkey"
      columns: ["opened_by"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "cash_sessions_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "active": boolean,"created_at": string,"department": Database["public"]['Enums']["department"],"id": string,"name_ar": string,"name_en": string | null,"name_fr": string,"parent_id": string | null,"slug": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"department": Database["public"]['Enums']["department"],"id"?: string,"name_ar": string,"name_en"?: string | null,"name_fr": string,"parent_id"?: string | null,"slug": string,"sort"?: number
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"department"?: Database["public"]['Enums']["department"],"id"?: string,"name_ar"?: string,"name_en"?: string | null,"name_fr"?: string,"parent_id"?: string | null,"slug"?: string,"sort"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"contact_messages": {
                  Row: {
                    "contact": string,"created_at": string,"full_name": string,"handled": boolean,"id": string,"message": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contact": string,"created_at"?: string,"full_name": string,"handled"?: boolean,"id"?: string,"message": string
                  }
                  Update: {
                    "contact"?: string,"created_at"?: string,"full_name"?: string,"handled"?: boolean,"id"?: string,"message"?: string
                  }
                  Relationships: [
                    
                  ]
                },"content_pages": {
                  Row: {
                    "body_ar": string,"body_en": string,"body_fr": string,"slug": string,"title_ar": string,"title_en": string,"title_fr": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body_ar"?: string,"body_en"?: string,"body_fr"?: string,"slug": string,"title_ar": string,"title_en": string,"title_fr": string,"updated_at"?: string
                  }
                  Update: {
                    "body_ar"?: string,"body_en"?: string,"body_fr"?: string,"slug"?: string,"title_ar"?: string,"title_en"?: string,"title_fr"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"customers": {
                  Row: {
                    "created_at": string,"email": string | null,"full_name": string,"id": string,"kind": string,"notes": string | null,"phone": string | null,"phone_norm": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"full_name": string,"id"?: string,"kind": string,"notes"?: string | null,"phone"?: string | null,"phone_norm"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"kind"?: string,"notes"?: string | null,"phone"?: string | null,"phone_norm"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"expenses": {
                  Row: {
                    "amount_m": number,"category": string,"created_at": string,"from_register": boolean,"id": string,"note": string | null,"session_id": string | null,"shop_id": string | null,"spent_on": string,"staff_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_m": number,"category": string,"created_at"?: string,"from_register"?: boolean,"id"?: string,"note"?: string | null,"session_id"?: string | null,"shop_id"?: string | null,"spent_on"?: string,"staff_id"?: string | null
                  }
                  Update: {
                    "amount_m"?: number,"category"?: string,"created_at"?: string,"from_register"?: boolean,"id"?: string,"note"?: string | null,"session_id"?: string | null,"shop_id"?: string | null,"spent_on"?: string,"staff_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "cash_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    }
                  ]
                },"favorites": {
                  Row: {
                    "created_at": string,"product_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"product_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"product_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "favorites_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "favorites_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"inventory": {
                  Row: {
                    "on_hand": number,"product_id": string,"reserved": number,"shop_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "on_hand"?: number,"product_id": string,"reserved"?: number,"shop_id": string,"updated_at"?: string
                  }
                  Update: {
                    "on_hand"?: number,"product_id"?: string,"reserved"?: number,"shop_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventory_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"inventory_movements": {
                  Row: {
                    "balance": number,"created_at": string,"id": number,"kind": Database["public"]['Enums']["movement_kind"],"order_id": string | null,"product_id": string,"qty": number,"reason": string | null,"shop_id": string,"staff_id": string | null,"transfer_id": string | null,"unit_cost_m": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "balance": number,"created_at"?: string,"id"?: never,"kind": Database["public"]['Enums']["movement_kind"],"order_id"?: string | null,"product_id": string,"qty": number,"reason"?: string | null,"shop_id": string,"staff_id"?: string | null,"transfer_id"?: string | null,"unit_cost_m"?: number | null
                  }
                  Update: {
                    "balance"?: number,"created_at"?: string,"id"?: never,"kind"?: Database["public"]['Enums']["movement_kind"],"order_id"?: string | null,"product_id"?: string,"qty"?: number,"reason"?: string | null,"shop_id"?: string,"staff_id"?: string | null,"transfer_id"?: string | null,"unit_cost_m"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventory_movements_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_movements_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_movements_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_movements_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_movements_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "inventory_movements_transfer_id_fkey"
      columns: ["transfer_id"]
isOneToOne: false
      referencedRelation: "stock_transfers"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_logs": {
                  Row: {
                    "created_at": string,"detail": string | null,"id": number,"notification_id": string,"status": Database["public"]['Enums']["notif_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"detail"?: string | null,"id"?: never,"notification_id": string,"status": Database["public"]['Enums']["notif_status"]
                  }
                  Update: {
                    "created_at"?: string,"detail"?: string | null,"id"?: never,"notification_id"?: string,"status"?: Database["public"]['Enums']["notif_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_logs_notification_id_fkey"
      columns: ["notification_id"]
isOneToOne: false
      referencedRelation: "notifications"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_templates": {
                  Row: {
                    "body": string,"channel": string,"enabled": boolean,"event": string,"locale": string,"provider_template": string | null,"subject": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"channel": string,"enabled"?: boolean,"event": string,"locale": string,"provider_template"?: string | null,"subject"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"channel"?: string,"enabled"?: boolean,"event"?: string,"locale"?: string,"provider_template"?: string | null,"subject"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notifications": {
                  Row: {
                    "attempts": number,"channel": string,"created_at": string,"dedupe_key": string,"event": string,"id": string,"last_error": string | null,"locale": string,"locked_at": string | null,"next_attempt_at": string,"order_id": string,"provider_id": string | null,"recipient": string | null,"sent_at": string | null,"status": Database["public"]['Enums']["notif_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"channel": string,"created_at"?: string,"dedupe_key": string,"event": string,"id"?: string,"last_error"?: string | null,"locale": string,"locked_at"?: string | null,"next_attempt_at"?: string,"order_id": string,"provider_id"?: string | null,"recipient"?: string | null,"sent_at"?: string | null,"status"?: Database["public"]['Enums']["notif_status"]
                  }
                  Update: {
                    "attempts"?: number,"channel"?: string,"created_at"?: string,"dedupe_key"?: string,"event"?: string,"id"?: string,"last_error"?: string | null,"locale"?: string,"locked_at"?: string | null,"next_attempt_at"?: string,"order_id"?: string,"provider_id"?: string | null,"recipient"?: string | null,"sent_at"?: string | null,"status"?: Database["public"]['Enums']["notif_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"order_item_components": {
                  Row: {
                    "order_item_id": string,"product_id": string,"qty": number
                  }
                  ComputedFields: never
                  Insert: {
                    "order_item_id": string,"product_id": string,"qty": number
                  }
                  Update: {
                    "order_item_id"?: string,"product_id"?: string,"qty"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_item_components_order_item_id_fkey"
      columns: ["order_item_id"]
isOneToOne: false
      referencedRelation: "order_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_item_components_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_item_components_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"order_item_costs": {
                  Row: {
                    "cost_m": number,"order_item_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cost_m": number,"order_item_id": string
                  }
                  Update: {
                    "cost_m"?: number,"order_item_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_item_costs_order_item_id_fkey"
      columns: ["order_item_id"]
isOneToOne: true
      referencedRelation: "order_items"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "category_id": string | null,"config": NonNullable<Json>,"discount_m": number,"id": string,"kind": string,"name_ar": string | null,"name_en": string | null,"name_fr": string,"order_id": string,"product_id": string | null,"qty": number,"service_id": string | null,"total_m": number | null,"unit_m": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id"?: string | null,"config"?: NonNullable<Json>,"discount_m"?: number,"id"?: string,"kind": string,"name_ar"?: string | null,"name_en"?: string | null,"name_fr": string,"order_id": string,"product_id"?: string | null,"qty": number,"service_id"?: string | null,"total_m"?: number | null,"unit_m"?: number | null
                  }
                  Update: {
                    "category_id"?: string | null,"config"?: NonNullable<Json>,"discount_m"?: number,"id"?: string,"kind"?: string,"name_ar"?: string | null,"name_en"?: string | null,"name_fr"?: string,"order_id"?: string,"product_id"?: string | null,"qty"?: number,"service_id"?: string | null,"total_m"?: number | null,"unit_m"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "print_services"
      referencedColumns: ["id"]
    }
                  ]
                },"order_notes": {
                  Row: {
                    "body": string,"created_at": string,"id": number,"order_id": string,"staff_id": string | null,"staff_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: never,"order_id": string,"staff_id"?: string | null,"staff_name": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: never,"order_id"?: string,"staff_id"?: string | null,"staff_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_notes_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_notes_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    }
                  ]
                },"order_status_history": {
                  Row: {
                    "created_at": string,"from_status": Database["public"]['Enums']["order_status"] | null,"id": number,"note": string | null,"order_id": string,"staff_id": string | null,"staff_name": string | null,"to_status": Database["public"]['Enums']["order_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"from_status"?: Database["public"]['Enums']["order_status"] | null,"id"?: never,"note"?: string | null,"order_id": string,"staff_id"?: string | null,"staff_name"?: string | null,"to_status": Database["public"]['Enums']["order_status"]
                  }
                  Update: {
                    "created_at"?: string,"from_status"?: Database["public"]['Enums']["order_status"] | null,"id"?: never,"note"?: string | null,"order_id"?: string,"staff_id"?: string | null,"staff_name"?: string | null,"to_status"?: Database["public"]['Enums']["order_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_status_history_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_status_history_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "channel": string,"collected_at": string | null,"created_at": string,"created_by": string | null,"customer_id": string | null,"customer_note": string | null,"customer_type": string,"department": Database["public"]['Enums']["department"],"discount_m": number,"email": string | null,"eta": string | null,"full_name": string,"handled_by": string | null,"id": string,"idempotency_key": string | null,"locale": string,"paid_m": number,"payment_status": Database["public"]['Enums']["payment_status"],"phone": string | null,"phone_norm": string | null,"price_is_estimate": boolean,"ref": string,"shop_id": string,"status": Database["public"]['Enums']["order_status"],"stock_state": string,"subtotal_m": number | null,"total_m": number | null,"updated_at": string,"user_id": string | null,"whatsapp_consent": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "channel": string,"collected_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"customer_note"?: string | null,"customer_type": string,"department": Database["public"]['Enums']["department"],"discount_m"?: number,"email"?: string | null,"eta"?: string | null,"full_name": string,"handled_by"?: string | null,"id"?: string,"idempotency_key"?: string | null,"locale"?: string,"paid_m"?: number,"payment_status"?: Database["public"]['Enums']["payment_status"],"phone"?: string | null,"phone_norm"?: string | null,"price_is_estimate"?: boolean,"ref": string,"shop_id": string,"status"?: Database["public"]['Enums']["order_status"],"stock_state"?: string,"subtotal_m"?: number | null,"total_m"?: number | null,"updated_at"?: string,"user_id"?: string | null,"whatsapp_consent"?: boolean
                  }
                  Update: {
                    "channel"?: string,"collected_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"customer_note"?: string | null,"customer_type"?: string,"department"?: Database["public"]['Enums']["department"],"discount_m"?: number,"email"?: string | null,"eta"?: string | null,"full_name"?: string,"handled_by"?: string | null,"id"?: string,"idempotency_key"?: string | null,"locale"?: string,"paid_m"?: number,"payment_status"?: Database["public"]['Enums']["payment_status"],"phone"?: string | null,"phone_norm"?: string | null,"price_is_estimate"?: boolean,"ref"?: string,"shop_id"?: string,"status"?: Database["public"]['Enums']["order_status"],"stock_state"?: string,"subtotal_m"?: number | null,"total_m"?: number | null,"updated_at"?: string,"user_id"?: string | null,"whatsapp_consent"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_handled_by_fkey"
      columns: ["handled_by"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "orders_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"package_items": {
                  Row: {
                    "package_id": string,"product_id": string,"qty": number
                  }
                  ComputedFields: never
                  Insert: {
                    "package_id": string,"product_id": string,"qty"?: number
                  }
                  Update: {
                    "package_id"?: string,"product_id"?: string,"qty"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "package_items_package_id_fkey"
      columns: ["package_id"]
isOneToOne: false
      referencedRelation: "catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "package_items_package_id_fkey"
      columns: ["package_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "package_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "package_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_m": number,"created_at": string,"id": string,"idempotency_key": string | null,"kind": string,"method": string,"note": string | null,"order_id": string,"receipt_no": number,"session_id": string | null,"shop_id": string,"staff_id": string | null,"staff_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_m": number,"created_at"?: string,"id"?: string,"idempotency_key"?: string | null,"kind": string,"method"?: string,"note"?: string | null,"order_id": string,"receipt_no"?: never,"session_id"?: string | null,"shop_id": string,"staff_id"?: string | null,"staff_name"?: string | null
                  }
                  Update: {
                    "amount_m"?: number,"created_at"?: string,"id"?: string,"idempotency_key"?: string | null,"kind"?: string,"method"?: string,"note"?: string | null,"order_id"?: string,"receipt_no"?: never,"session_id"?: string | null,"shop_id"?: string,"staff_id"?: string | null,"staff_name"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "cash_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    }
                  ]
                },"print_options": {
                  Row: {
                    "active": boolean,"code": string,"grp": string,"id": string,"is_default": boolean,"name_ar": string,"name_en": string,"name_fr": string,"per_copy_m": number | null,"per_sheet_m": number | null,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"code": string,"grp": string,"id"?: string,"is_default"?: boolean,"name_ar": string,"name_en": string,"name_fr": string,"per_copy_m"?: number | null,"per_sheet_m"?: number | null,"sort"?: number
                  }
                  Update: {
                    "active"?: boolean,"code"?: string,"grp"?: string,"id"?: string,"is_default"?: boolean,"name_ar"?: string,"name_en"?: string,"name_fr"?: string,"per_copy_m"?: number | null,"per_sheet_m"?: number | null,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"print_rates": {
                  Row: {
                    "color": string,"format": string,"id": string,"min_pages": number,"per_page_m": number
                  }
                  ComputedFields: never
                  Insert: {
                    "color": string,"format": string,"id"?: string,"min_pages"?: number,"per_page_m": number
                  }
                  Update: {
                    "color"?: string,"format"?: string,"id"?: string,"min_pages"?: number,"per_page_m"?: number
                  }
                  Relationships: [
                    
                  ]
                },"print_services": {
                  Row: {
                    "active": boolean,"base_m": number,"desc_ar": string | null,"desc_en": string | null,"desc_fr": string | null,"featured": boolean,"icon": string,"id": string,"mode": string,"name_ar": string,"name_en": string,"name_fr": string,"prep_hours": number | null,"slug": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"base_m"?: number,"desc_ar"?: string | null,"desc_en"?: string | null,"desc_fr"?: string | null,"featured"?: boolean,"icon"?: string,"id"?: string,"mode"?: string,"name_ar": string,"name_en": string,"name_fr": string,"prep_hours"?: number | null,"slug": string,"sort"?: number
                  }
                  Update: {
                    "active"?: boolean,"base_m"?: number,"desc_ar"?: string | null,"desc_en"?: string | null,"desc_fr"?: string | null,"featured"?: boolean,"icon"?: string,"id"?: string,"mode"?: string,"name_ar"?: string,"name_en"?: string,"name_fr"?: string,"prep_hours"?: number | null,"slug"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"product_costs": {
                  Row: {
                    "cost_m": number,"product_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cost_m": number,"product_id": string,"updated_at"?: string
                  }
                  Update: {
                    "cost_m"?: number,"product_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_costs_product_id_fkey"
      columns: ["product_id"]
isOneToOne: true
      referencedRelation: "catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_costs_product_id_fkey"
      columns: ["product_id"]
isOneToOne: true
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_images": {
                  Row: {
                    "id": string,"path": string,"product_id": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"path": string,"product_id": string,"sort"?: number
                  }
                  Update: {
                    "id"?: string,"path"?: string,"product_id"?: string,"sort"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "archived": boolean,"available": boolean,"barcode": string | null,"category_id": string | null,"created_at": string,"department": Database["public"]['Enums']["department"],"desc_ar": string | null,"desc_en": string | null,"desc_fr": string | null,"featured": boolean,"id": string,"is_package": boolean,"low_stock": number | null,"name_ar": string | null,"name_en": string | null,"name_fr": string,"package_tier": string | null,"price_m": number,"reservable": boolean,"search": string | null,"sku": string,"slug": string,"sold_count": number,"subject_id": string | null,"university_id": string | null,"updated_at": string,"year_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "archived"?: boolean,"available"?: boolean,"barcode"?: string | null,"category_id"?: string | null,"created_at"?: string,"department": Database["public"]['Enums']["department"],"desc_ar"?: string | null,"desc_en"?: string | null,"desc_fr"?: string | null,"featured"?: boolean,"id"?: string,"is_package"?: boolean,"low_stock"?: number | null,"name_ar"?: string | null,"name_en"?: string | null,"name_fr": string,"package_tier"?: string | null,"price_m": number,"reservable"?: boolean,"search"?: never,"sku": string,"slug": string,"sold_count"?: number,"subject_id"?: string | null,"university_id"?: string | null,"updated_at"?: string,"year_id"?: string | null
                  }
                  Update: {
                    "archived"?: boolean,"available"?: boolean,"barcode"?: string | null,"category_id"?: string | null,"created_at"?: string,"department"?: Database["public"]['Enums']["department"],"desc_ar"?: string | null,"desc_en"?: string | null,"desc_fr"?: string | null,"featured"?: boolean,"id"?: string,"is_package"?: boolean,"low_stock"?: number | null,"name_ar"?: string | null,"name_en"?: string | null,"name_fr"?: string,"package_tier"?: string | null,"price_m"?: number,"reservable"?: boolean,"search"?: never,"sku"?: string,"slug"?: string,"sold_count"?: number,"subject_id"?: string | null,"university_id"?: string | null,"updated_at"?: string,"year_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_subject_id_fkey"
      columns: ["subject_id"]
isOneToOne: false
      referencedRelation: "subjects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_university_id_fkey"
      columns: ["university_id"]
isOneToOne: false
      referencedRelation: "universities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_year_id_fkey"
      columns: ["year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    }
                  ]
                },"promotions": {
                  Row: {
                    "active": boolean,"audience": string,"category_id": string | null,"created_at": string,"ends_at": string | null,"id": string,"kind": string,"min_qty": number,"name_ar": string,"name_en": string | null,"name_fr": string,"product_id": string | null,"scope": string,"starts_at": string,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"audience"?: string,"category_id"?: string | null,"created_at"?: string,"ends_at"?: string | null,"id"?: string,"kind": string,"min_qty"?: number,"name_ar": string,"name_en"?: string | null,"name_fr": string,"product_id"?: string | null,"scope": string,"starts_at"?: string,"value": number
                  }
                  Update: {
                    "active"?: boolean,"audience"?: string,"category_id"?: string | null,"created_at"?: string,"ends_at"?: string | null,"id"?: string,"kind"?: string,"min_qty"?: number,"name_ar"?: string,"name_en"?: string | null,"name_fr"?: string,"product_id"?: string | null,"scope"?: string,"starts_at"?: string,"value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "promotions_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "promotions_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "promotions_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"quotations": {
                  Row: {
                    "amount_m": number,"created_at": string,"eta": string | null,"id": string,"note": string | null,"order_id": string,"responded_at": string | null,"staff_id": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_m": number,"created_at"?: string,"eta"?: string | null,"id"?: string,"note"?: string | null,"order_id": string,"responded_at"?: string | null,"staff_id"?: string | null,"status"?: string
                  }
                  Update: {
                    "amount_m"?: number,"created_at"?: string,"eta"?: string | null,"id"?: string,"note"?: string | null,"order_id"?: string,"responded_at"?: string | null,"staff_id"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "quotations_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quotations_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    }
                  ]
                },"rate_limits": {
                  Row: {
                    "hits": number,"key": string,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hits"?: number,"key": string,"window_start"?: string
                  }
                  Update: {
                    "hits"?: number,"key"?: string,"window_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"settings": {
                  Row: {
                    "is_public": boolean,"key": string,"updated_at": string,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "is_public"?: boolean,"key": string,"updated_at"?: string,"value": NonNullable<Json>
                  }
                  Update: {
                    "is_public"?: boolean,"key"?: string,"updated_at"?: string,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"shop_services": {
                  Row: {
                    "service_id": string,"shop_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "service_id": string,"shop_id": string
                  }
                  Update: {
                    "service_id"?: string,"shop_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shop_services_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "print_services"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "shop_services_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"shops": {
                  Row: {
                    "active": boolean,"address_ar": string | null,"address_en": string | null,"address_fr": string | null,"code": string,"created_at": string,"hours_ar": string | null,"hours_en": string | null,"hours_fr": string | null,"id": string,"lat": number | null,"lng": number | null,"maps_url": string | null,"name_ar": string,"name_en": string,"name_fr": string,"phone": string | null,"pickup_ar": string | null,"pickup_en": string | null,"pickup_fr": string | null,"sort": number,"updated_at": string,"whatsapp": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"address_ar"?: string | null,"address_en"?: string | null,"address_fr"?: string | null,"code": string,"created_at"?: string,"hours_ar"?: string | null,"hours_en"?: string | null,"hours_fr"?: string | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"maps_url"?: string | null,"name_ar": string,"name_en": string,"name_fr": string,"phone"?: string | null,"pickup_ar"?: string | null,"pickup_en"?: string | null,"pickup_fr"?: string | null,"sort"?: number,"updated_at"?: string,"whatsapp"?: string | null
                  }
                  Update: {
                    "active"?: boolean,"address_ar"?: string | null,"address_en"?: string | null,"address_fr"?: string | null,"code"?: string,"created_at"?: string,"hours_ar"?: string | null,"hours_en"?: string | null,"hours_fr"?: string | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"maps_url"?: string | null,"name_ar"?: string,"name_en"?: string,"name_fr"?: string,"phone"?: string | null,"pickup_ar"?: string | null,"pickup_en"?: string | null,"pickup_fr"?: string | null,"sort"?: number,"updated_at"?: string,"whatsapp"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"staff": {
                  Row: {
                    "active": boolean,"created_at": string,"email": string,"full_name": string,"permissions": (string)[],"role": Database["public"]['Enums']["staff_role"],"shop_id": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"email": string,"full_name": string,"permissions"?: (string)[],"role"?: Database["public"]['Enums']["staff_role"],"shop_id"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"email"?: string,"full_name"?: string,"permissions"?: (string)[],"role"?: Database["public"]['Enums']["staff_role"],"shop_id"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_transfers": {
                  Row: {
                    "created_at": string,"from_shop": string,"id": string,"note": string | null,"staff_id": string | null,"to_shop": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"from_shop": string,"id"?: string,"note"?: string | null,"staff_id"?: string | null,"to_shop": string
                  }
                  Update: {
                    "created_at"?: string,"from_shop"?: string,"id"?: string,"note"?: string | null,"staff_id"?: string | null,"to_shop"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_transfers_from_shop_fkey"
      columns: ["from_shop"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_transfers_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "stock_transfers_to_shop_fkey"
      columns: ["to_shop"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"students": {
                  Row: {
                    "created_at": string,"full_name": string,"locale": string,"phone": string,"terms_accepted_at": string,"university_id": string | null,"updated_at": string,"user_id": string,"whatsapp_consent": boolean,"year_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name": string,"locale"?: string,"phone": string,"terms_accepted_at"?: string,"university_id"?: string | null,"updated_at"?: string,"user_id": string,"whatsapp_consent"?: boolean,"year_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string,"locale"?: string,"phone"?: string,"terms_accepted_at"?: string,"university_id"?: string | null,"updated_at"?: string,"user_id"?: string,"whatsapp_consent"?: boolean,"year_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "students_university_id_fkey"
      columns: ["university_id"]
isOneToOne: false
      referencedRelation: "universities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "students_year_id_fkey"
      columns: ["year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    }
                  ]
                },"subjects": {
                  Row: {
                    "active": boolean,"created_at": string,"icon": string,"id": string,"name_ar": string,"name_en": string | null,"name_fr": string,"sort": number,"year_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"icon"?: string,"id"?: string,"name_ar": string,"name_en"?: string | null,"name_fr": string,"sort"?: number,"year_id": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"icon"?: string,"id"?: string,"name_ar"?: string,"name_en"?: string | null,"name_fr"?: string,"sort"?: number,"year_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subjects_year_id_fkey"
      columns: ["year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    }
                  ]
                },"testimonials": {
                  Row: {
                    "active": boolean,"author": string,"body": string,"created_at": string,"experience": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"author": string,"body": string,"created_at"?: string,"experience"?: string,"id"?: string
                  }
                  Update: {
                    "active"?: boolean,"author"?: string,"body"?: string,"created_at"?: string,"experience"?: string,"id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"universities": {
                  Row: {
                    "active": boolean,"created_at": string,"id": string,"name_ar": string,"name_en": string | null,"name_fr": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"name_ar": string,"name_en"?: string | null,"name_fr": string,"sort"?: number
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"name_ar"?: string,"name_en"?: string | null,"name_fr"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"uploaded_documents": {
                  Row: {
                    "created_at": string,"delete_after": string | null,"delete_error": string | null,"deleted_at": string | null,"filename": string,"id": string,"order_id": string | null,"pages": number | null,"path": string,"session_hash": string,"size_bytes": number | null,"status": string,"suggested_order": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"delete_after"?: string | null,"delete_error"?: string | null,"deleted_at"?: string | null,"filename": string,"id"?: string,"order_id"?: string | null,"pages"?: number | null,"path": string,"session_hash": string,"size_bytes"?: number | null,"status"?: string,"suggested_order"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"delete_after"?: string | null,"delete_error"?: string | null,"deleted_at"?: string | null,"filename"?: string,"id"?: string,"order_id"?: string | null,"pages"?: number | null,"path"?: string,"session_hash"?: string,"size_bytes"?: number | null,"status"?: string,"suggested_order"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "uploaded_documents_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "catalog": {
                  Row: {
                    "available": boolean,"category_id": string | null,"category_parent": string | null,"category_slug": string | null,"created_at": string,"department": Database["public"]['Enums']["department"],"desc_ar": string | null,"desc_en": string | null,"desc_fr": string | null,"discount_m": number | null,"featured": boolean,"id": string,"image": string | null,"is_package": boolean,"name_ar": string | null,"name_en": string | null,"name_fr": string,"package_tier": string | null,"price_m": number,"reservable": boolean,"search": string | null,"sku": string,"slug": string,"sold_count": number,"stock": NonNullable<Json>,"student_discount_m": number | null,"subject_id": string | null,"university_id": string | null,"year_id": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "categories_parent_id_fkey"
      columns: ["category_parent"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_subject_id_fkey"
      columns: ["subject_id"]
isOneToOne: false
      referencedRelation: "subjects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_university_id_fkey"
      columns: ["university_id"]
isOneToOne: false
      referencedRelation: "universities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_year_id_fkey"
      columns: ["year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "add_expense":
{ Args: { "p_amount": number,"p_category": string,"p_date": string,"p_from_register": boolean,"p_note": string,"p_shop": string }; Returns: string
                           },
"add_order_note":
{ Args: { "p_body": string,"p_order": string }; Returns: undefined
                           },
"adjust_stock":
{ Args: { "p_cost"?: number,"p_kind": Database["public"]['Enums']["movement_kind"],"p_product": string,"p_qty": number,"p_reason"?: string,"p_shop": string }; Returns: number
                           },
"change_pickup":
{ Args: { "p_order": string,"p_shop": string }; Returns: undefined
                           },
"claim_guest_orders":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"claim_notifications":
{ Args: { "p_limit"?: number }; Returns: {
              "attempts": number,
"channel": string,
"created_at": string,
"dedupe_key": string,
"event": string,
"id": string,
"last_error": string | null,
"locale": string,
"locked_at": string | null,
"next_attempt_at": string,
"order_id": string,
"provider_id": string | null,
"recipient": string | null,
"sent_at": string | null,
"status": Database["public"]['Enums']["notif_status"]
            }[]
                          SetofOptions: {
        from: "*"
        to: "notifications"
        isOneToOne: false
        isSetofReturn: true
      } },
"close_register":
{ Args: { "p_counted": number,"p_note"?: string,"p_session": string }; Returns: number
                           },
"collect_order":
{ Args: { "p_key": string,"p_order": string }; Returns: string
                           },
"customer_cancel":
{ Args: { "p_order": string }; Returns: undefined
                           },
"documents_due":
{ Args: Record<PropertyKey, never>; Returns: {
              "id": string,"path": string
            }[]
                           },
"finish_notification":
{ Args: { "p_detail": string,"p_id": string,"p_provider_id": string,"p_status": Database["public"]['Enums']["notif_status"] }; Returns: undefined
                           },
"hit_rate_limit":
{ Args: { "p_key": string,"p_max": number,"p_seconds": number }; Returns: boolean
                           },
"open_register":
{ Args: { "p_opening": number,"p_shop": string }; Returns: string
                           },
"place_order":
{ Args: { "p": Json }; Returns: Json
                           },
"pos_sale":
{ Args: { "p_discount": number,"p_items": Json,"p_key": string,"p_note"?: string,"p_shop": string }; Returns: Json
                           },
"price_cart":
{ Args: { "p_items": Json,"p_student": boolean }; Returns: {
              "discount_m": number,"id": string,"qty": number,"unit_m": number
            }[]
                           },
"print_estimate":
{ Args: { "p_config": Json,"p_pages": (number)[],"p_service": string }; Returns: Json
                           },
"purge_rate_limits":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"record_payment":
{ Args: { "p_amount": number,"p_key": string,"p_kind": string,"p_note"?: string,"p_order": string }; Returns: string
                           },
"register_balance":
{ Args: { "p_session": string }; Returns: number
                           },
"report":
{ Args: { "p_from": string,"p_shop"?: string,"p_to": string }; Returns: Json
                           },
"resend_notification":
{ Args: { "p_id": string }; Returns: undefined
                           },
"respond_quote":
{ Args: { "p_accept": boolean,"p_order": string }; Returns: undefined
                           },
"set_order_eta":
{ Args: { "p_eta": string,"p_order": string }; Returns: undefined
                           },
"set_order_status":
{ Args: { "p_eta"?: string,"p_note"?: string,"p_order": string,"p_status": Database["public"]['Enums']["order_status"] }; Returns: undefined
                           },
"set_quote":
{ Args: { "p_amount": number,"p_eta"?: string,"p_note"?: string,"p_order": string }; Returns: undefined
                           },
"transfer_stock":
{ Args: { "p_from": string,"p_items": Json,"p_note"?: string,"p_to": string }; Returns: string
                           }
          }
          Enums: {
            "department": "academic"|"general"|"printing"|"mixed","movement_kind": "add"|"remove"|"damaged"|"lost"|"correction"|"transfer_in"|"transfer_out"|"sale"|"return","notif_status": "queued"|"sending"|"sent"|"failed"|"skipped"|"awaiting_config","order_status": "submitted"|"awaiting_confirmation"|"confirmed"|"awaiting_payment"|"in_production"|"ready"|"collected"|"cancelled"|"rejected","payment_status": "unpaid"|"partial"|"paid"|"refunded","staff_role": "owner"|"manager"|"employee"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "department": ["academic", "general", "printing", "mixed"],"movement_kind": ["add", "remove", "damaged", "lost", "correction", "transfer_in", "transfer_out", "sale", "return"],"notif_status": ["queued", "sending", "sent", "failed", "skipped", "awaiting_config"],"order_status": ["submitted", "awaiting_confirmation", "confirmed", "awaiting_payment", "in_production", "ready", "collected", "cancelled", "rejected"],"payment_status": ["unpaid", "partial", "paid", "refunded"],"staff_role": ["owner", "manager", "employee"]
          }
        }
} as const
