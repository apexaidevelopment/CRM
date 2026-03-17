/*
  # Add Assigned To and Deal Source Fields

  1. Changes to deals table
    - Add `assigned_to` (text) - Who the deal is assigned to (Raff, Louis, Shared)
    - Add `deal_source` (text) - How the deal was sourced

  2. Notes
    - Both fields are nullable to support existing deals
    - Default values can be set in application layer
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deals' AND column_name = 'assigned_to'
  ) THEN
    ALTER TABLE deals ADD COLUMN assigned_to text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deals' AND column_name = 'deal_source'
  ) THEN
    ALTER TABLE deals ADD COLUMN deal_source text;
  END IF;
END $$;