export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string
          is_admin: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string
          is_admin?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string
          is_admin?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      categories: {
        Row: {
          id: string
          name: string
          slug: string
          description: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          description?: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          description?: string
          created_at?: string
        }
      }
      stories: {
        Row: {
          id: string
          title: string
          slug: string
          content: string
          excerpt: string
          author_id: string | null
          category_id: string | null
          cover_image_url: string
          status: 'draft' | 'published'
          is_series: boolean
          series_order: number
          reading_time: number
          view_count: number
          published_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          slug: string
          content?: string
          excerpt?: string
          author_id?: string | null
          category_id?: string | null
          cover_image_url?: string
          status?: 'draft' | 'published'
          is_series?: boolean
          series_order?: number
          reading_time?: number
          view_count?: number
          published_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          slug?: string
          content?: string
          excerpt?: string
          author_id?: string | null
          category_id?: string | null
          cover_image_url?: string
          status?: 'draft' | 'published'
          is_series?: boolean
          series_order?: number
          reading_time?: number
          view_count?: number
          published_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}
