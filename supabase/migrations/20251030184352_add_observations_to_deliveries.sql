/*
  # Add observations field to deliveries

  1. Changes
    - Add `observations` column to `deliveries` table
      - Type: text
      - Optional field for additional notes about the delivery
  
  2. Notes
    - This field will help track additional information about deliveries
    - The field is nullable to maintain compatibility with existing data
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deliveries' AND column_name = 'observations'
  ) THEN
    ALTER TABLE deliveries ADD COLUMN observations text;
  END IF;
END $$;