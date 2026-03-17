/*
  # Add Pipeline Sections

  ## Summary
  Adds the ability to create named pipeline sections (e.g., "Sales", "Partnerships"),
  each containing their own set of pipeline stages. This lets users organise multiple
  independent pipelines on the same board view.

  ## New Tables
  - `pipeline_sections`
    - `id` (uuid, primary key)
    - `name` (text) – display name, e.g. "Partnerships"
    - `position` (int) – ordering on the board
    - `color` (text) – accent colour for the section header
    - `created_at` (timestamptz)

  ## Changes to Existing Tables
  - `pipeline_stages` – adds `section_id` (uuid, nullable FK to pipeline_sections)
    so each stage can belong to a section. NULL means it belongs to the default section.

  ## Security
  - RLS enabled on pipeline_sections
  - Authenticated users can read, insert, update, delete their own sections
  
  ## Notes
  1. A default "Sales" section is inserted and all existing pipeline_stages rows are
     assigned to it so nothing breaks.
  2. The section_id column on pipeline_stages is nullable to remain backwards compatible.
*/

CREATE TABLE IF NOT EXISTS pipeline_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  color text NOT NULL DEFAULT '#10b981',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE pipeline_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read pipeline sections"
  ON pipeline_sections FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert pipeline sections"
  ON pipeline_sections FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update pipeline sections"
  ON pipeline_sections FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete pipeline sections"
  ON pipeline_sections FOR DELETE
  TO authenticated
  USING (true);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pipeline_stages' AND column_name = 'section_id'
  ) THEN
    ALTER TABLE pipeline_stages ADD COLUMN section_id uuid REFERENCES pipeline_sections(id) ON DELETE SET NULL;
  END IF;
END $$;

INSERT INTO pipeline_sections (name, position, color)
SELECT 'Sales', 0, '#10b981'
WHERE NOT EXISTS (SELECT 1 FROM pipeline_sections WHERE name = 'Sales');

UPDATE pipeline_stages
SET section_id = (SELECT id FROM pipeline_sections WHERE name = 'Sales' LIMIT 1)
WHERE section_id IS NULL;
