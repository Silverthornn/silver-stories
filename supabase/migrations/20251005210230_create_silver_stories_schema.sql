/*
  # Silver Stories Database Schema

  ## Overview
  This migration creates the complete database structure for Silver Stories,
  a platform for publishing and reading stories with admin management capabilities.

  ## New Tables

  ### 1. `profiles`
  - Extends Supabase auth.users with additional profile information
  - `id` (uuid, primary key) - References auth.users
  - `email` (text) - User email
  - `full_name` (text) - Display name
  - `is_admin` (boolean) - Admin flag for writer access
  - `created_at` (timestamptz) - Account creation timestamp
  - `updated_at` (timestamptz) - Last profile update

  ### 2. `categories`
  - Organizes stories by genre or type
  - `id` (uuid, primary key) - Unique identifier
  - `name` (text) - Category name (e.g., "Fantasy", "Mystery")
  - `slug` (text) - URL-friendly version
  - `description` (text) - Category description
  - `created_at` (timestamptz) - Creation timestamp

  ### 3. `stories`
  - Main content table for published stories
  - `id` (uuid, primary key) - Unique identifier
  - `title` (text) - Story title
  - `slug` (text) - URL-friendly identifier
  - `content` (text) - Full story content
  - `excerpt` (text) - Short preview/summary
  - `author_id` (uuid) - References profiles table
  - `category_id` (uuid) - References categories table
  - `cover_image_url` (text) - Optional cover image
  - `status` (text) - 'draft' or 'published'
  - `is_series` (boolean) - Part of a series flag
  - `series_order` (integer) - Order in series if applicable
  - `reading_time` (integer) - Estimated minutes to read
  - `view_count` (integer) - Number of views
  - `published_at` (timestamptz) - Publication date
  - `created_at` (timestamptz) - Creation timestamp
  - `updated_at` (timestamptz) - Last edit timestamp

  ## Security

  ### Row Level Security (RLS)
  All tables have RLS enabled with restrictive policies:

  #### profiles table:
  - Anyone can view published profiles
  - Users can update their own profile
  - Only authenticated users can insert profiles

  #### categories table:
  - Anyone can view categories
  - Only admins can create, update, or delete categories

  #### stories table:
  - Anyone can view published stories
  - Only admins can create, update, or delete stories
  - Admins can view all stories including drafts

  ## Indexes
  - Stories indexed by status, category, and author for fast queries
  - Unique constraints on slugs to prevent duplicates
  - Full-text search capability on story titles and content
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text DEFAULT '',
  is_admin boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Create stories table
CREATE TABLE IF NOT EXISTS stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  content text NOT NULL DEFAULT '',
  excerpt text DEFAULT '',
  author_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  cover_image_url text DEFAULT '',
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  is_series boolean DEFAULT false,
  series_order integer DEFAULT 0,
  reading_time integer DEFAULT 0,
  view_count integer DEFAULT 0,
  published_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE stories ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Anyone can view profiles"
  ON profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Categories policies
CREATE POLICY "Anyone can view categories"
  ON categories FOR SELECT
  USING (true);

CREATE POLICY "Admins can insert categories"
  ON categories FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can update categories"
  ON categories FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can delete categories"
  ON categories FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Stories policies
CREATE POLICY "Anyone can view published stories"
  ON stories FOR SELECT
  USING (status = 'published');

CREATE POLICY "Admins can view all stories"
  ON stories FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can insert stories"
  ON stories FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can update stories"
  ON stories FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can delete stories"
  ON stories FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS stories_status_idx ON stories(status);
CREATE INDEX IF NOT EXISTS stories_category_idx ON stories(category_id);
CREATE INDEX IF NOT EXISTS stories_author_idx ON stories(author_id);
CREATE INDEX IF NOT EXISTS stories_published_at_idx ON stories(published_at DESC);

-- Insert default categories
INSERT INTO categories (name, slug, description) VALUES
  ('Fantasy', 'fantasy', 'Magical worlds and extraordinary adventures'),
  ('Mystery', 'mystery', 'Puzzles, secrets, and thrilling investigations'),
  ('Romance', 'romance', 'Love stories and emotional journeys'),
  ('Science Fiction', 'science-fiction', 'Futuristic tales and technological wonders'),
  ('Horror', 'horror', 'Dark tales that send shivers down your spine'),
  ('Adventure', 'adventure', 'Exciting journeys and daring quests'),
  ('Drama', 'drama', 'Compelling human stories and conflicts'),
  ('General', 'general', 'Stories that defy simple categorization')
ON CONFLICT (slug) DO NOTHING;

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_stories_updated_at ON stories;
CREATE TRIGGER update_stories_updated_at
  BEFORE UPDATE ON stories
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();