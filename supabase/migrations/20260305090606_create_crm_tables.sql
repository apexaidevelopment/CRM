/*
  # Create CRM Tables for After5 Digital

  ## Tables Created
  
  ### 1. contacts
  - `id` (uuid, primary key) - Unique identifier for each contact
  - `name` (text) - Full name of the contact
  - `email` (text) - Email address
  - `phone` (text) - Phone number
  - `job_title` (text) - Job title or role
  - `company_name` (text) - Company the contact works for
  - `linkedin_url` (text) - LinkedIn profile URL
  - `lead_source` (text) - Where the lead came from
  - `lead_score` (text) - Hot, Warm, or Cold
  - `notes` (text) - Additional notes about the contact
  - `created_at` (timestamptz) - When the contact was created

  ### 2. deals
  - `id` (uuid, primary key) - Unique identifier for each deal
  - `contact_id` (uuid, foreign key) - Links to contacts table
  - `company_name` (text) - Company name for the deal
  - `pipeline_stage` (text) - Current stage in the pipeline
  - `deal_value` (numeric) - Total deal value in GBP
  - `retainer_value` (numeric) - Monthly retainer value in GBP
  - `services` (text[]) - Array of services offered
  - `proposal_status` (text) - Status of the proposal
  - `contract_status` (text) - Status of the contract
  - `next_action` (text) - What needs to happen next
  - `next_follow_up_date` (date) - When to follow up next
  - `notes` (text) - Additional notes about the deal
  - `created_at` (timestamptz) - When the deal was created
  - `updated_at` (timestamptz) - When the deal was last updated

  ### 3. activities
  - `id` (uuid, primary key) - Unique identifier for each activity
  - `deal_id` (uuid, foreign key) - Links to deals table
  - `contact_id` (uuid, foreign key) - Links to contacts table
  - `type` (text) - Type of activity (Call/Email/Meeting/WhatsApp/Note)
  - `date` (timestamptz) - When the activity occurred
  - `summary` (text) - Summary of what happened
  - `outcome` (text) - Outcome (Positive/Neutral/Negative)
  - `created_at` (timestamptz) - When the activity was logged

  ## Security
  - RLS enabled on all tables
  - Public access policies for read and write operations (internal CRM tool)
*/

-- Create contacts table
CREATE TABLE IF NOT EXISTS contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text,
  phone text,
  job_title text,
  company_name text,
  linkedin_url text,
  lead_source text,
  lead_score text DEFAULT 'Warm',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Create deals table
CREATE TABLE IF NOT EXISTS deals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id uuid REFERENCES contacts(id) ON DELETE SET NULL,
  company_name text NOT NULL,
  pipeline_stage text DEFAULT 'New Lead',
  deal_value numeric DEFAULT 0,
  retainer_value numeric DEFAULT 0,
  services text[] DEFAULT '{}',
  proposal_status text DEFAULT '',
  contract_status text DEFAULT '',
  next_action text DEFAULT '',
  next_follow_up_date date,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create activities table
CREATE TABLE IF NOT EXISTS activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid REFERENCES deals(id) ON DELETE CASCADE,
  contact_id uuid REFERENCES contacts(id) ON DELETE CASCADE,
  type text NOT NULL,
  date timestamptz DEFAULT now(),
  summary text NOT NULL,
  outcome text DEFAULT 'Neutral',
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;

-- Create policies for contacts (public access for internal CRM tool)
CREATE POLICY "Allow public read access to contacts"
  ON contacts FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow public insert access to contacts"
  ON contacts FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow public update access to contacts"
  ON contacts FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete access to contacts"
  ON contacts FOR DELETE
  TO anon
  USING (true);

-- Create policies for deals (public access for internal CRM tool)
CREATE POLICY "Allow public read access to deals"
  ON deals FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow public insert access to deals"
  ON deals FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow public update access to deals"
  ON deals FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete access to deals"
  ON deals FOR DELETE
  TO anon
  USING (true);

-- Create policies for activities (public access for internal CRM tool)
CREATE POLICY "Allow public read access to activities"
  ON activities FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow public insert access to activities"
  ON activities FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow public update access to activities"
  ON activities FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete access to activities"
  ON activities FOR DELETE
  TO anon
  USING (true);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_deals_contact_id ON deals(contact_id);
CREATE INDEX IF NOT EXISTS idx_deals_pipeline_stage ON deals(pipeline_stage);
CREATE INDEX IF NOT EXISTS idx_deals_next_follow_up_date ON deals(next_follow_up_date);
CREATE INDEX IF NOT EXISTS idx_activities_deal_id ON activities(deal_id);
CREATE INDEX IF NOT EXISTS idx_activities_contact_id ON activities(contact_id);
CREATE INDEX IF NOT EXISTS idx_activities_date ON activities(date DESC);

-- Create function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for deals table
DROP TRIGGER IF EXISTS update_deals_updated_at ON deals;
CREATE TRIGGER update_deals_updated_at
  BEFORE UPDATE ON deals
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();