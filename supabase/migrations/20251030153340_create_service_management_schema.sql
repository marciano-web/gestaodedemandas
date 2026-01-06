/*
  # Sistema de Gestão de Serviços e Colaboradores

  ## Novas Tabelas

  ### 1. service_types (Tipos de Serviço)
    - `id` (uuid, primary key)
    - `description` (text) - Descrição do serviço
    - `average_ticket` (numeric) - Ticket médio do serviço
    - `created_at` (timestamp)
    - `updated_at` (timestamp)

  ### 2. service_stages (Etapas do Serviço)
    - `id` (uuid, primary key)
    - `service_type_id` (uuid, foreign key) - Referência ao tipo de serviço
    - `name` (text) - Nome da etapa
    - `average_cost` (numeric) - Custo médio da etapa
    - `estimated_hours` (numeric) - Tempo estimado em horas
    - `order_index` (integer) - Ordem da etapa
    - `created_at` (timestamp)

  ### 3. employees (Colaboradores)
    - `id` (uuid, primary key)
    - `full_name` (text) - Nome completo
    - `position` (text) - Cargo
    - `monthly_cost` (numeric) - Custo mensal
    - `created_at` (timestamp)
    - `updated_at` (timestamp)

  ### 4. employee_monthly_hours (Horas Mensais dos Colaboradores)
    - `id` (uuid, primary key)
    - `employee_id` (uuid, foreign key) - Referência ao colaborador
    - `year` (integer) - Ano
    - `month` (integer) - Mês (1-12)
    - `total_hours` (numeric) - Total de horas trabalhadas no mês
    - `created_at` (timestamp)
    - `updated_at` (timestamp)
    - Constraint única para employee_id + year + month

  ### 5. deliveries (Entregas)
    - `id` (uuid, primary key)
    - `employee_id` (uuid, foreign key) - Referência ao colaborador
    - `service_stage_id` (uuid, foreign key) - Referência à etapa do serviço
    - `delivery_date` (date) - Data da entrega
    - `quality_delivered` (boolean) - Entregue com qualidade
    - `delivered_on_time` (boolean) - Entregue no prazo
    - `hours_spent` (numeric) - Horas gastas na entrega
    - `created_at` (timestamp)
    - `updated_at` (timestamp)

  ## Segurança

  ### RLS (Row Level Security)
  - Habilitado em todas as tabelas
  - Políticas para usuários autenticados poderem:
    - Ler todos os registros
    - Inserir novos registros
    - Atualizar registros existentes
    - Deletar registros

  ## Notas Importantes
  1. O sistema permite cadastro completo de serviços com suas etapas
  2. Colaboradores podem ter horas registradas mês a mês por 12 meses
  3. Entregas são vinculadas a etapas específicas e colaboradores
  4. Todos os valores monetários usam tipo numeric para precisão
  5. Índices criados para otimizar consultas frequentes
*/

-- Criar tabela de tipos de serviço
CREATE TABLE IF NOT EXISTS service_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  description text NOT NULL,
  average_ticket numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar tabela de etapas de serviço
CREATE TABLE IF NOT EXISTS service_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_type_id uuid NOT NULL REFERENCES service_types(id) ON DELETE CASCADE,
  name text NOT NULL,
  average_cost numeric NOT NULL DEFAULT 0,
  estimated_hours numeric NOT NULL DEFAULT 0,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Criar tabela de colaboradores
CREATE TABLE IF NOT EXISTS employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  position text NOT NULL,
  monthly_cost numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar tabela de horas mensais dos colaboradores
CREATE TABLE IF NOT EXISTS employee_monthly_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  year integer NOT NULL,
  month integer NOT NULL CHECK (month >= 1 AND month <= 12),
  total_hours numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(employee_id, year, month)
);

-- Criar tabela de entregas
CREATE TABLE IF NOT EXISTS deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  service_stage_id uuid NOT NULL REFERENCES service_stages(id) ON DELETE CASCADE,
  delivery_date date NOT NULL DEFAULT CURRENT_DATE,
  quality_delivered boolean NOT NULL DEFAULT true,
  delivered_on_time boolean NOT NULL DEFAULT true,
  hours_spent numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar índices para otimização
CREATE INDEX IF NOT EXISTS idx_service_stages_service_type ON service_stages(service_type_id);
CREATE INDEX IF NOT EXISTS idx_employee_monthly_hours_employee ON employee_monthly_hours(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_monthly_hours_year_month ON employee_monthly_hours(year, month);
CREATE INDEX IF NOT EXISTS idx_deliveries_employee ON deliveries(employee_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_service_stage ON deliveries(service_stage_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_date ON deliveries(delivery_date);

-- Habilitar RLS
ALTER TABLE service_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_monthly_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;

-- Políticas para service_types
CREATE POLICY "Users can read service types"
  ON service_types FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert service types"
  ON service_types FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update service types"
  ON service_types FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete service types"
  ON service_types FOR DELETE
  TO authenticated
  USING (true);

-- Políticas para service_stages
CREATE POLICY "Users can read service stages"
  ON service_stages FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert service stages"
  ON service_stages FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update service stages"
  ON service_stages FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete service stages"
  ON service_stages FOR DELETE
  TO authenticated
  USING (true);

-- Políticas para employees
CREATE POLICY "Users can read employees"
  ON employees FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert employees"
  ON employees FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update employees"
  ON employees FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete employees"
  ON employees FOR DELETE
  TO authenticated
  USING (true);

-- Políticas para employee_monthly_hours
CREATE POLICY "Users can read employee hours"
  ON employee_monthly_hours FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert employee hours"
  ON employee_monthly_hours FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update employee hours"
  ON employee_monthly_hours FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete employee hours"
  ON employee_monthly_hours FOR DELETE
  TO authenticated
  USING (true);

-- Políticas para deliveries
CREATE POLICY "Users can read deliveries"
  ON deliveries FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert deliveries"
  ON deliveries FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update deliveries"
  ON deliveries FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete deliveries"
  ON deliveries FOR DELETE
  TO authenticated
  USING (true);