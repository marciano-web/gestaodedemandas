/*
  # Sistema de Cronograma e Gestão de Demandas

  ## Novas Tabelas

  ### 1. demands (Demandas)
    - `id` (uuid, primary key)
    - `name` (text) - Nome/título da demanda
    - `description` (text) - Descrição detalhada
    - `client` (text) - Nome do cliente
    - `budget` (numeric) - Orçamento total
    - `start_date` (date) - Data de início planejada
    - `end_date` (date) - Data de fim planejada
    - `status` (text) - Status: pending, in_progress, completed, cancelled
    - `created_at` (timestamp)
    - `updated_at` (timestamp)

  ### 2. demand_services (Serviços da Demanda)
    - `id` (uuid, primary key)
    - `demand_id` (uuid, foreign key) - Referência à demanda
    - `service_type_id` (uuid, foreign key) - Tipo de serviço
    - `order_index` (integer) - Ordem do serviço na demanda
    - `created_at` (timestamp)

  ### 3. demand_stages (Etapas Agendadas)
    - `id` (uuid, primary key)
    - `demand_service_id` (uuid, foreign key) - Serviço da demanda
    - `service_stage_id` (uuid, foreign key) - Etapa template
    - `name` (text) - Nome da etapa
    - `estimated_hours` (numeric) - Tempo estimado em horas
    - `actual_hours` (numeric) - Tempo real gasto (do timer)
    - `start_date` (date) - Data de início agendada
    - `end_date` (date) - Data de fim agendada
    - `employee_id` (uuid, foreign key) - Colaborador atribuído
    - `status` (text) - Status: pending, in_progress, completed
    - `order_index` (integer) - Ordem da etapa
    - `created_at` (timestamp)
    - `updated_at` (timestamp)

  ### 4. time_tracking (Rastreamento de Tempo - Pomodoro)
    - `id` (uuid, primary key)
    - `demand_stage_id` (uuid, foreign key) - Etapa sendo trabalhada
    - `employee_id` (uuid, foreign key) - Colaborador
    - `start_time` (timestamptz) - Início do timer
    - `end_time` (timestamptz) - Fim do timer (null se ativo)
    - `duration_minutes` (numeric) - Duração em minutos
    - `notes` (text) - Observações opcionais
    - `created_at` (timestamp)

  ### 5. Adicionar campo em employees
    - `weekly_hours` (numeric) - Carga horária semanal do colaborador

  ## Segurança
  - RLS habilitado em todas as tabelas
  - Políticas para usuários autenticados

  ## Notas Importantes
  1. Sistema permite criar demandas com múltiplos serviços
  2. Cada serviço tem suas etapas automaticamente criadas
  3. Etapas são atribuídas automaticamente a colaboradores disponíveis
  4. Timer Pomodoro rastreia tempo real gasto
  5. Datas são recalculadas automaticamente quando alteradas
*/

-- Adicionar campo weekly_hours na tabela employees
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees' AND column_name = 'weekly_hours'
  ) THEN
    ALTER TABLE employees ADD COLUMN weekly_hours numeric DEFAULT 40;
  END IF;
END $$;

-- Criar tabela de demandas
CREATE TABLE IF NOT EXISTS demands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  client text DEFAULT '',
  budget numeric DEFAULT 0,
  start_date date DEFAULT CURRENT_DATE,
  end_date date,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar tabela de serviços da demanda
CREATE TABLE IF NOT EXISTS demand_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  demand_id uuid NOT NULL REFERENCES demands(id) ON DELETE CASCADE,
  service_type_id uuid NOT NULL REFERENCES service_types(id) ON DELETE RESTRICT,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Criar tabela de etapas agendadas
CREATE TABLE IF NOT EXISTS demand_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  demand_service_id uuid NOT NULL REFERENCES demand_services(id) ON DELETE CASCADE,
  service_stage_id uuid NOT NULL REFERENCES service_stages(id) ON DELETE RESTRICT,
  name text NOT NULL,
  estimated_hours numeric NOT NULL DEFAULT 0,
  actual_hours numeric DEFAULT 0,
  start_date date,
  end_date date,
  employee_id uuid REFERENCES employees(id) ON DELETE SET NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar tabela de rastreamento de tempo (Pomodoro)
CREATE TABLE IF NOT EXISTS time_tracking (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  demand_stage_id uuid NOT NULL REFERENCES demand_stages(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  start_time timestamptz NOT NULL DEFAULT now(),
  end_time timestamptz,
  duration_minutes numeric DEFAULT 0,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Criar índices para otimização
CREATE INDEX IF NOT EXISTS idx_demands_status ON demands(status);
CREATE INDEX IF NOT EXISTS idx_demands_dates ON demands(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_demand_services_demand ON demand_services(demand_id);
CREATE INDEX IF NOT EXISTS idx_demand_services_service_type ON demand_services(service_type_id);
CREATE INDEX IF NOT EXISTS idx_demand_stages_demand_service ON demand_stages(demand_service_id);
CREATE INDEX IF NOT EXISTS idx_demand_stages_employee ON demand_stages(employee_id);
CREATE INDEX IF NOT EXISTS idx_demand_stages_status ON demand_stages(status);
CREATE INDEX IF NOT EXISTS idx_demand_stages_dates ON demand_stages(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_time_tracking_demand_stage ON time_tracking(demand_stage_id);
CREATE INDEX IF NOT EXISTS idx_time_tracking_employee ON time_tracking(employee_id);
CREATE INDEX IF NOT EXISTS idx_time_tracking_active ON time_tracking(end_time) WHERE end_time IS NULL;

-- Habilitar RLS
ALTER TABLE demands ENABLE ROW LEVEL SECURITY;
ALTER TABLE demand_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE demand_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_tracking ENABLE ROW LEVEL SECURITY;

-- Políticas para demands
CREATE POLICY "Users can read demands"
  ON demands FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert demands"
  ON demands FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update demands"
  ON demands FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete demands"
  ON demands FOR DELETE
  TO authenticated
  USING (true);

-- Políticas para demand_services
CREATE POLICY "Users can read demand services"
  ON demand_services FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert demand services"
  ON demand_services FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update demand services"
  ON demand_services FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete demand services"
  ON demand_services FOR DELETE
  TO authenticated
  USING (true);

-- Políticas para demand_stages
CREATE POLICY "Users can read demand stages"
  ON demand_stages FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert demand stages"
  ON demand_stages FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update demand stages"
  ON demand_stages FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete demand stages"
  ON demand_stages FOR DELETE
  TO authenticated
  USING (true);

-- Políticas para time_tracking
CREATE POLICY "Users can read time tracking"
  ON time_tracking FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert time tracking"
  ON time_tracking FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update time tracking"
  ON time_tracking FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete time tracking"
  ON time_tracking FOR DELETE
  TO authenticated
  USING (true);

-- Função para atualizar timestamp updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para atualizar updated_at
DROP TRIGGER IF EXISTS update_demands_updated_at ON demands;
CREATE TRIGGER update_demands_updated_at
  BEFORE UPDATE ON demands
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_demand_stages_updated_at ON demand_stages;
CREATE TRIGGER update_demand_stages_updated_at
  BEFORE UPDATE ON demand_stages
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
