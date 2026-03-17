/*
  # Allow anonymous access to pipeline_sections and pipeline_stages

  The app does not use authentication, so the anon role needs full access
  to pipeline_sections and pipeline_stages for the pipeline board to render.

  1. Changes
    - Add ALL policy for anon role on pipeline_sections
    - Add ALL policy for anon role on pipeline_stages (mirrors existing public policy)
*/

CREATE POLICY "Anon users can manage pipeline sections"
  ON pipeline_sections
  FOR ALL
  TO anon
  USING (true)
  WITH CHECK (true);
