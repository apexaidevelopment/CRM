/*
  # Create Notes Table

  1. New Tables
    - `notes`
      - `id` (uuid, primary key) - Unique identifier
      - `record_id` (uuid) - ID of the related record (deal or contact)
      - `record_type` (text) - Type of record ('deal' or 'contact')
      - `body` (text) - Note content
      - `created_at` (timestamptz) - Timestamp when note was created

  2. Security
    - Enable RLS on `notes` table
    - Add policy for authenticated users to manage notes
*/

CREATE TABLE IF NOT EXISTS notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid NOT NULL,
  record_type text NOT NULL,
  body text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage notes"
  ON notes
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);