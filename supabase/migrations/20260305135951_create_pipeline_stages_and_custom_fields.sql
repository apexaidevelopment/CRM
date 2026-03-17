/*
  # Create Pipeline Stages and Deal Custom Fields Tables

  1. New Tables
    - `pipeline_stages`
      - `id` (uuid, primary key) - Unique identifier
      - `name` (text) - Stage name
      - `position` (integer) - Display order
      - `created_at` (timestamptz) - Creation timestamp

    - `deal_custom_fields`
      - `id` (uuid, primary key) - Unique identifier
      - `deal_id` (uuid) - Reference to deal
      - `label` (text) - Field label
      - `value` (text) - Field value
      - `created_at` (timestamptz) - Creation timestamp

  2. Security
    - Enable RLS on both tables
    - Add policies for authenticated users

  3. Data
    - Pre-populate default pipeline stages if table is empty
*/

CREATE TABLE IF NOT EXISTS pipeline_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  position integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS deal_custom_fields (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  label text NOT NULL,
  value text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE pipeline_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_custom_fields ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage pipeline stages"
  ON pipeline_stages
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can manage custom fields"
  ON deal_custom_fields
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pipeline_stages LIMIT 1) THEN
    INSERT INTO pipeline_stages (name, position) VALUES
      ('New Lead', 1),
      ('Qualified', 2),
      ('Discovery Booked', 3),
      ('Discovery Complete', 4),
      ('Proposal Sent', 5),
      ('Negotiation', 6),
      ('Closed Won', 7),
      ('Closed Lost', 8);
  END IF;
END $$;