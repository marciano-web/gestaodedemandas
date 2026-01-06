/*
  # Atualizar Políticas RLS para Acesso Público

  ## Mudanças
  - Remove políticas que exigem autenticação
  - Adiciona políticas que permitem acesso público temporariamente
  - Permite operações CRUD para todos os usuários

  ## Nota
  Este é um ajuste temporário. Em produção, você deve implementar autenticação adequada.
*/

-- Remover políticas antigas para service_types
DROP POLICY IF EXISTS "Users can read service types" ON service_types;
DROP POLICY IF EXISTS "Users can insert service types" ON service_types;
DROP POLICY IF EXISTS "Users can update service types" ON service_types;
DROP POLICY IF EXISTS "Users can delete service types" ON service_types;

-- Criar novas políticas públicas para service_types
CREATE POLICY "Public can read service types"
  ON service_types FOR SELECT
  USING (true);

CREATE POLICY "Public can insert service types"
  ON service_types FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public can update service types"
  ON service_types FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete service types"
  ON service_types FOR DELETE
  USING (true);

-- Remover políticas antigas para service_stages
DROP POLICY IF EXISTS "Users can read service stages" ON service_stages;
DROP POLICY IF EXISTS "Users can insert service stages" ON service_stages;
DROP POLICY IF EXISTS "Users can update service stages" ON service_stages;
DROP POLICY IF EXISTS "Users can delete service stages" ON service_stages;

-- Criar novas políticas públicas para service_stages
CREATE POLICY "Public can read service stages"
  ON service_stages FOR SELECT
  USING (true);

CREATE POLICY "Public can insert service stages"
  ON service_stages FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public can update service stages"
  ON service_stages FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete service stages"
  ON service_stages FOR DELETE
  USING (true);

-- Remover políticas antigas para employees
DROP POLICY IF EXISTS "Users can read employees" ON employees;
DROP POLICY IF EXISTS "Users can insert employees" ON employees;
DROP POLICY IF EXISTS "Users can update employees" ON employees;
DROP POLICY IF EXISTS "Users can delete employees" ON employees;

-- Criar novas políticas públicas para employees
CREATE POLICY "Public can read employees"
  ON employees FOR SELECT
  USING (true);

CREATE POLICY "Public can insert employees"
  ON employees FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public can update employees"
  ON employees FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete employees"
  ON employees FOR DELETE
  USING (true);

-- Remover políticas antigas para employee_monthly_hours
DROP POLICY IF EXISTS "Users can read employee hours" ON employee_monthly_hours;
DROP POLICY IF EXISTS "Users can insert employee hours" ON employee_monthly_hours;
DROP POLICY IF EXISTS "Users can update employee hours" ON employee_monthly_hours;
DROP POLICY IF EXISTS "Users can delete employee hours" ON employee_monthly_hours;

-- Criar novas políticas públicas para employee_monthly_hours
CREATE POLICY "Public can read employee hours"
  ON employee_monthly_hours FOR SELECT
  USING (true);

CREATE POLICY "Public can insert employee hours"
  ON employee_monthly_hours FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public can update employee hours"
  ON employee_monthly_hours FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete employee hours"
  ON employee_monthly_hours FOR DELETE
  USING (true);

-- Remover políticas antigas para deliveries
DROP POLICY IF EXISTS "Users can read deliveries" ON deliveries;
DROP POLICY IF EXISTS "Users can insert deliveries" ON deliveries;
DROP POLICY IF EXISTS "Users can update deliveries" ON deliveries;
DROP POLICY IF EXISTS "Users can delete deliveries" ON deliveries;

-- Criar novas políticas públicas para deliveries
CREATE POLICY "Public can read deliveries"
  ON deliveries FOR SELECT
  USING (true);

CREATE POLICY "Public can insert deliveries"
  ON deliveries FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public can update deliveries"
  ON deliveries FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete deliveries"
  ON deliveries FOR DELETE
  USING (true);