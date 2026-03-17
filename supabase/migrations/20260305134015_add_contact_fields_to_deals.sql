/*
  # Add Contact Fields to Deals Table

  1. Changes to deals table
    - Add `contact_name` (text) - Primary contact's name
    - Add `contact_email` (text) - Primary contact's email
    - Add `contact_phone` (text) - Primary contact's phone/WhatsApp
    - Add `contact_linkedin` (text) - Primary contact's LinkedIn URL
    - Add `contact_job_title` (text) - Primary contact's job title
    - Add `company_website` (text) - Company website URL

  2. Notes
    - All fields are nullable to support gradual data migration
    - Contact information is now embedded directly in deals
*/

-- Add contact fields to deals table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deals' AND column_name = 'contact_name'
  ) THEN
    ALTER TABLE deals ADD COLUMN contact_name text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deals' AND column_name = 'contact_email'
  ) THEN
    ALTER TABLE deals ADD COLUMN contact_email text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deals' AND column_name = 'contact_phone'
  ) THEN
    ALTER TABLE deals ADD COLUMN contact_phone text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deals' AND column_name = 'contact_linkedin'
  ) THEN
    ALTER TABLE deals ADD COLUMN contact_linkedin text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deals' AND column_name = 'contact_job_title'
  ) THEN
    ALTER TABLE deals ADD COLUMN contact_job_title text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deals' AND column_name = 'company_website'
  ) THEN
    ALTER TABLE deals ADD COLUMN company_website text;
  END IF;
END $$;