/*
  # Add Do Not Contact fields and Notes table

  1. Changes to existing tables
    - Add `do_not_contact` (boolean) to `contacts` table
    - Add `do_not_contact` (boolean) to `deals` table
  
  2. New Tables
    - `notes`
      - `id` (uuid, primary key)
      - `record_id` (uuid, references either contacts or deals)
      - `record_type` (text, either 'contact' or 'deal')
      - `body` (text, the note content)
      - `created_at` (timestamptz, auto-generated)
  
  3. Security
    - Enable RLS on `notes` table
    - Add policies for authenticated users to manage notes
*/

-- Add do_not_contact field to contacts
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'contacts' AND column_name = 'do_not_contact'
  ) THEN
    ALTER TABLE contacts ADD COLUMN do_not_contact boolean DEFAULT false;
  END IF;
END $$;

-- Add do_not_contact field to deals
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deals' AND column_name = 'do_not_contact'
  ) THEN
    ALTER TABLE deals ADD COLUMN do_not_contact boolean DEFAULT false;
  END IF;
END $$;

-- Create notes table
CREATE TABLE IF NOT EXISTS notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid NOT NULL,
  record_type text NOT NULL CHECK (record_type IN ('contact', 'deal')),
  body text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on notes table
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can view all notes
CREATE POLICY "Authenticated users can view notes"
  ON notes FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Authenticated users can insert notes
CREATE POLICY "Authenticated users can insert notes"
  ON notes FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Policy: Authenticated users can delete notes
CREATE POLICY "Authenticated users can delete notes"
  ON notes FOR DELETE
  TO authenticated
  USING (true);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS notes_record_id_idx ON notes(record_id);
CREATE INDEX IF NOT EXISTS notes_created_at_idx ON notes(created_at DESC);