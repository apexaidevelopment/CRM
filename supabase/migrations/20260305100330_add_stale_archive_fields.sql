/*
  # Add Stale and Archive Support

  ## Changes to Existing Tables
  
  ### contacts table
  - Add `last_activity_at` (timestamptz) - Timestamp of last activity logged
  - Add `archived` (boolean) - Whether contact is archived
  
  ### deals table
  - Add `last_activity_at` (timestamptz) - Timestamp of last activity logged
  - Add `archived` (boolean) - Whether deal is archived
  - Add `stage_changed_at` (timestamptz) - When the deal last changed stage

  ## Notes
  - last_activity_at helps identify stale records (no activity in 12+ months)
  - archived flag hides records from default views
  - stage_changed_at enables "X days in stage" calculation
*/

-- Add fields to contacts table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'contacts' AND column_name = 'last_activity_at'
  ) THEN
    ALTER TABLE contacts ADD COLUMN last_activity_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'contacts' AND column_name = 'archived'
  ) THEN
    ALTER TABLE contacts ADD COLUMN archived boolean DEFAULT false;
  END IF;
END $$;

-- Add fields to deals table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deals' AND column_name = 'last_activity_at'
  ) THEN
    ALTER TABLE deals ADD COLUMN last_activity_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deals' AND column_name = 'archived'
  ) THEN
    ALTER TABLE deals ADD COLUMN archived boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deals' AND column_name = 'stage_changed_at'
  ) THEN
    ALTER TABLE deals ADD COLUMN stage_changed_at timestamptz DEFAULT now();
  END IF;
END $$;

-- Create function to update last_activity_at when activity is logged
CREATE OR REPLACE FUNCTION update_last_activity_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  -- Update contact if contact_id is set
  IF NEW.contact_id IS NOT NULL THEN
    UPDATE contacts 
    SET last_activity_at = NEW.date 
    WHERE id = NEW.contact_id;
  END IF;

  -- Update deal if deal_id is set
  IF NEW.deal_id IS NOT NULL THEN
    UPDATE deals 
    SET last_activity_at = NEW.date 
    WHERE id = NEW.deal_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger on activities table
DROP TRIGGER IF EXISTS trigger_update_last_activity ON activities;
CREATE TRIGGER trigger_update_last_activity
  AFTER INSERT ON activities
  FOR EACH ROW
  EXECUTE FUNCTION update_last_activity_timestamp();

-- Create function to update stage_changed_at when pipeline_stage changes
CREATE OR REPLACE FUNCTION update_stage_changed_at()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.pipeline_stage IS DISTINCT FROM NEW.pipeline_stage THEN
    NEW.stage_changed_at = now();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for stage changes
DROP TRIGGER IF EXISTS trigger_update_stage_changed_at ON deals;
CREATE TRIGGER trigger_update_stage_changed_at
  BEFORE UPDATE ON deals
  FOR EACH ROW
  EXECUTE FUNCTION update_stage_changed_at();

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_contacts_archived ON contacts(archived);
CREATE INDEX IF NOT EXISTS idx_contacts_last_activity_at ON contacts(last_activity_at);
CREATE INDEX IF NOT EXISTS idx_deals_archived ON deals(archived);
CREATE INDEX IF NOT EXISTS idx_deals_last_activity_at ON deals(last_activity_at);
CREATE INDEX IF NOT EXISTS idx_deals_stage_changed_at ON deals(stage_changed_at);