/*
  # Remove monthly_hours column from employees

  1. Changes
    - Remove `monthly_hours` column from `employees` table
      - This field is no longer needed as we use the employee_monthly_hours table instead
  
  2. Notes
    - The monthly hours data is now stored in the employee_monthly_hours table
    - This provides more flexibility to track hours per month per year
*/

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees' AND column_name = 'monthly_hours'
  ) THEN
    ALTER TABLE employees DROP COLUMN monthly_hours;
  END IF;
END $$;