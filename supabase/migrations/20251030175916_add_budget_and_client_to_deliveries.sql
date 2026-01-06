/*
  # Add budget number and client fields to deliveries

  1. Changes
    - Add `budget_number` column to `deliveries` table
      - Type: text
      - Optional field
    - Add `client` column to `deliveries` table
      - Type: text
      - Optional field
  
  2. Notes
    - These fields will help track budget numbers and client information
    - Both fields are nullable to maintain compatibility with existing data
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deliveries' AND column_name = 'budget_number'
  ) THEN
    ALTER TABLE deliveries ADD COLUMN budget_number text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deliveries' AND column_name = 'client'
  ) THEN
    ALTER TABLE deliveries ADD COLUMN client text;
  END IF;
END $$;