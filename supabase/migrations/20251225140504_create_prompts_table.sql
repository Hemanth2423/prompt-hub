/*
  # Prompt Buddy - Database Schema

  ## Overview
  Creates the core database structure for Prompt Buddy Chrome Extension
  with Superhuman-inspired UX.

  ## New Tables
  
  ### `prompts`
  Main table for storing user prompts and default examples.
  
  **Columns:**
  - `id` (uuid, primary key) - Unique identifier for each prompt
  - `user_id` (uuid, nullable) - References auth.users; NULL for default prompts
  - `heading` (text) - Short title for the prompt (max 15 words)
  - `prompt_text` (text) - The actual prompt content
  - `is_default` (boolean) - True for example prompts visible to all users
  - `sort_order` (integer) - Custom ordering position
  - `created_at` (timestamptz) - Creation timestamp
  - `updated_at` (timestamptz) - Last modification timestamp

  ## Security
  
  **Row Level Security (RLS):**
  - Enabled on `prompts` table
  - Users can view their own prompts + all default prompts
  - Users can only create/update/delete their own prompts
  - Default prompts are read-only for all users
  
  ## Indexes
  - Index on `user_id` for faster queries
  - Index on `is_default` for filtering example prompts
  - Index on `sort_order` for ordering
*/

-- Create prompts table
CREATE TABLE IF NOT EXISTS prompts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  heading text NOT NULL,
  prompt_text text NOT NULL,
  is_default boolean DEFAULT false NOT NULL,
  sort_order integer DEFAULT 0 NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT heading_length CHECK (array_length(string_to_array(heading, ' '), 1) <= 15)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS prompts_user_id_idx ON prompts(user_id);
CREATE INDEX IF NOT EXISTS prompts_is_default_idx ON prompts(is_default);
CREATE INDEX IF NOT EXISTS prompts_sort_order_idx ON prompts(sort_order);

-- Enable Row Level Security
ALTER TABLE prompts ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view their own prompts and all default prompts
CREATE POLICY "Users can view own prompts and defaults"
  ON prompts
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR is_default = true
  );

-- RLS Policy: Anonymous users can view default prompts
CREATE POLICY "Anyone can view default prompts"
  ON prompts
  FOR SELECT
  TO anon
  USING (is_default = true);

-- RLS Policy: Users can insert their own prompts
CREATE POLICY "Users can insert own prompts"
  ON prompts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid() AND is_default = false
  );

-- RLS Policy: Users can update their own prompts
CREATE POLICY "Users can update own prompts"
  ON prompts
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() AND is_default = false)
  WITH CHECK (user_id = auth.uid() AND is_default = false);

-- RLS Policy: Users can delete their own prompts
CREATE POLICY "Users can delete own prompts"
  ON prompts
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() AND is_default = false);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at
CREATE TRIGGER update_prompts_updated_at
  BEFORE UPDATE ON prompts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert 8 default example prompts
INSERT INTO prompts (id, user_id, heading, prompt_text, is_default, sort_order, created_at) VALUES
  (
    gen_random_uuid(),
    NULL,
    'Extract Strategic Insights',
    'Act like a strategy consultant. Identify the 5 most valuable insights and explain what decisions each one informs.',
    true,
    1,
    now()
  ),
  (
    gen_random_uuid(),
    NULL,
    'Turn Information Into Action',
    'Translate this into a 5-step plan with clear owners, quick wins, and measurable results.',
    true,
    2,
    now()
  ),
  (
    gen_random_uuid(),
    NULL,
    'Surface Hidden Assumptions',
    'Reveal the unstated assumptions or blind spots shaping this argument - and what changes if they''re wrong.',
    true,
    3,
    now()
  ),
  (
    gen_random_uuid(),
    NULL,
    'Compare Opposing Views',
    'Map this idea against two competing perspectives. Show where they align, where they differ, and which context fits each.',
    true,
    4,
    now()
  ),
  (
    gen_random_uuid(),
    NULL,
    'Distill for a Specific Role',
    'Filter this through the lens of a [role]:

- Marketer → What drives reach or conversion
- Founder → What affects cash flow or growth
- Analyst → What changes the metrics',
    true,
    5,
    now()
  ),
  (
    gen_random_uuid(),
    NULL,
    'Build a Reusable Model',
    'Extract the repeatable framework hidden in this text. Label each stage, its input, and output.',
    true,
    6,
    now()
  ),
  (
    gen_random_uuid(),
    NULL,
    'Extract Contrarian Takeaways',
    'Find insights that would challenge smart peers - still credible, but unexpected. Write each as a sharp one-liner.',
    true,
    7,
    now()
  ),
  (
    gen_random_uuid(),
    NULL,
    'Identify Leverage Points',
    'Highlight the 3 leverage points where small actions could create outsized results. Explain why each one matters.',
    true,
    8,
    now()
  )
ON CONFLICT DO NOTHING;