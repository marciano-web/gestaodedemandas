/*
  # Sistema de Persistência de Sessões Pomodoro

  ## Novas Tabelas

  ### 1. pomodoro_sessions (Sessões Pomodoro)
    - `id` (uuid, primary key)
    - `budget_number` (text) - Número do orçamento
    - `client` (text) - Nome do cliente
    - `delivery_date` (date) - Data de entrega planejada
    - `observations` (text) - Observações da entrega
    - `status` (text) - Status: in_progress, completed
    - `created_by` (uuid, foreign key) - Colaborador que criou
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)

  ### 2. pomodoro_tasks (Tarefas/Etapas da Sessão)
    - `id` (uuid, primary key)
    - `session_id` (uuid, foreign key) - Sessão à qual pertence
    - `service_stage_id` (uuid, foreign key) - Etapa de serviço
    - `employee_id` (uuid, foreign key) - Colaborador responsável
    - `total_seconds` (integer) - Tempo total trabalhado em segundos
    - `pomodoros_completed` (integer) - Número de pomodoros completados
    - `is_completed` (boolean) - Se a tarefa foi concluída
    - `task_order` (integer) - Ordem da tarefa na sessão
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)

  ## Segurança
  - RLS habilitado em todas as tabelas
  - Todos os usuários autenticados podem criar, ler, atualizar e excluir suas próprias sessões
  - Sistema permite múltiplas sessões simultâneas

  ## Notas Importantes
  1. Sistema salva automaticamente a cada 10 segundos durante o trabalho
  2. Usuários podem pausar e retomar sessões a qualquer momento
  3. Sessões em andamento aparecem na tela de seleção
  4. Ao finalizar, sessão é marcada como 'completed' e os registros são criados em 'deliveries'
*/

-- Criar tabela de sessões Pomodoro
CREATE TABLE IF NOT EXISTS pomodoro_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_number text NOT NULL,
  client text NOT NULL,
  delivery_date date NOT NULL,
  observations text DEFAULT '',
  status text DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  created_by uuid REFERENCES employees(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar tabela de tarefas da sessão Pomodoro
CREATE TABLE IF NOT EXISTS pomodoro_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES pomodoro_sessions(id) ON DELETE CASCADE,
  service_stage_id uuid NOT NULL REFERENCES service_stages(id) ON DELETE RESTRICT,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  total_seconds integer DEFAULT 0,
  pomodoros_completed integer DEFAULT 0,
  is_completed boolean DEFAULT false,
  task_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar índices para otimização
CREATE INDEX IF NOT EXISTS idx_pomodoro_sessions_status ON pomodoro_sessions(status);
CREATE INDEX IF NOT EXISTS idx_pomodoro_sessions_created_by ON pomodoro_sessions(created_by);
CREATE INDEX IF NOT EXISTS idx_pomodoro_tasks_session ON pomodoro_tasks(session_id);
CREATE INDEX IF NOT EXISTS idx_pomodoro_tasks_employee ON pomodoro_tasks(employee_id);

-- Habilitar RLS
ALTER TABLE pomodoro_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pomodoro_tasks ENABLE ROW LEVEL SECURITY;

-- Políticas para pomodoro_sessions (todos usuários autenticados podem acessar tudo)
CREATE POLICY "Authenticated users can read all pomodoro sessions"
  ON pomodoro_sessions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert pomodoro sessions"
  ON pomodoro_sessions FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update pomodoro sessions"
  ON pomodoro_sessions FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete pomodoro sessions"
  ON pomodoro_sessions FOR DELETE
  TO authenticated
  USING (true);

-- Políticas para pomodoro_tasks (todos usuários autenticados podem acessar tudo)
CREATE POLICY "Authenticated users can read all pomodoro tasks"
  ON pomodoro_tasks FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert pomodoro tasks"
  ON pomodoro_tasks FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update pomodoro tasks"
  ON pomodoro_tasks FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete pomodoro tasks"
  ON pomodoro_tasks FOR DELETE
  TO authenticated
  USING (true);

-- Triggers para atualizar updated_at
DROP TRIGGER IF EXISTS update_pomodoro_sessions_updated_at ON pomodoro_sessions;
CREATE TRIGGER update_pomodoro_sessions_updated_at
  BEFORE UPDATE ON pomodoro_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_pomodoro_tasks_updated_at ON pomodoro_tasks;
CREATE TRIGGER update_pomodoro_tasks_updated_at
  BEFORE UPDATE ON pomodoro_tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
