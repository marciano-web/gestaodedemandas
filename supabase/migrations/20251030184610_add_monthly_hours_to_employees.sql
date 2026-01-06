/*
  # Add monthly hours field to employees

  1. Changes
    - Add `monthly_hours` column to `employees` table
      - Type: numeric
      - Default: 160 (standard monthly working hours)
      - Represents the available working hours per month
  
  2. Notes
    - This field will help calculate employee utilization and capacity
    - Default value of 160 hours assumes 8 hours per day, 20 working days per month
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees' AND column_name = 'monthly_hours'
  ) THEN
    ALTER TABLE employees ADD COLUMN monthly_hours numeric DEFAULT 160;
  END IF;
END $$;