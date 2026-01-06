/*
  # Add Authentication Fields to Employees

  1. Changes to `employees` table
    - Add `email` column (text, unique, required)
    - Add `role` column (text, required, default 'operator')
    - Add `auth_user_id` column (uuid, references auth.users)

  2. Security
    - Maintain existing RLS policies
    - Add check constraint for valid roles

  3. Notes
    - Passwords will be managed by Supabase Auth
    - Roles: 'admin' (full access) and 'operator' (delivery form only)
*/

-- Add email column if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees' AND column_name = 'email'
  ) THEN
    ALTER TABLE employees ADD COLUMN email text UNIQUE;
  END IF;
END $$;

-- Add role column if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees' AND column_name = 'role'
  ) THEN
    ALTER TABLE employees ADD COLUMN role text DEFAULT 'operator' NOT NULL;
  END IF;
END $$;

-- Add auth_user_id column if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees' AND column_name = 'auth_user_id'
  ) THEN
    ALTER TABLE employees ADD COLUMN auth_user_id uuid REFERENCES auth.users(id);
  END IF;
END $$;

-- Add check constraint for valid roles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'employees_role_check'
  ) THEN
    ALTER TABLE employees ADD CONSTRAINT employees_role_check 
      CHECK (role IN ('admin', 'operator'));
  END IF;
END $$;
