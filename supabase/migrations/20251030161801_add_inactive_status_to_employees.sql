/*
  # Add inactive status to employees

  1. Changes
    - Add `is_active` column to employees table (default true)
    - Users marked as inactive won't appear in dropdowns and indicators
    
  2. Security
    - Maintains existing RLS policies
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees' AND column_name = 'is_active'
  ) THEN
    ALTER TABLE employees ADD COLUMN is_active boolean DEFAULT true NOT NULL;
  END IF;
END $$;
