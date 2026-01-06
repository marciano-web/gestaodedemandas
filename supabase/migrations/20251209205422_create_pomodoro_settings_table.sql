/*
  # Configurações do Sistema Pomodoro

  ## Nova Tabela

  ### pomodoro_settings (Configurações Pomodoro)
    - `id` (uuid, primary key)
    - `work_duration` (integer) - Duração do período de trabalho em minutos
    - `break_duration` (integer) - Duração da pausa curta em minutos
    - `long_break_duration` (integer) - Duração da pausa longa em minutos
    - `cycles_before_long_break` (integer) - Número de ciclos antes da pausa longa
    - `updated_at` (timestamptz)
    - `updated_by` (uuid, foreign key) - Admin que atualizou

  ## Segurança
  - RLS habilitado
  - Todos usuários autenticados podem LER as configurações
  - Apenas administradores (role = 'admin') podem ATUALIZAR as configurações

  ## Notas Importantes
  1. Tabela terá apenas um único registro com as configurações globais
  2. Valores padrão: 25min trabalho, 5min pausa, 15min pausa longa, 4 ciclos
*/

-- Criar tabela de configurações do Pomodoro
CREATE TABLE IF NOT EXISTS pomodoro_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  work_duration integer DEFAULT 25 CHECK (work_duration > 0),
  break_duration integer DEFAULT 5 CHECK (break_duration > 0),
  long_break_duration integer DEFAULT 15 CHECK (long_break_duration > 0),
  cycles_before_long_break integer DEFAULT 4 CHECK (cycles_before_long_break > 0),
  updated_at timestamptz DEFAULT now(),
  updated_by uuid REFERENCES employees(id) ON DELETE SET NULL
);

-- Inserir configuração padrão (apenas se não existir)
INSERT INTO pomodoro_settings (work_duration, break_duration, long_break_duration, cycles_before_long_break)
SELECT 25, 5, 15, 4
WHERE NOT EXISTS (SELECT 1 FROM pomodoro_settings LIMIT 1);

-- Habilitar RLS
ALTER TABLE pomodoro_settings ENABLE ROW LEVEL SECURITY;

-- Política para LEITURA (todos usuários autenticados)
CREATE POLICY "All authenticated users can read pomodoro settings"
  ON pomodoro_settings FOR SELECT
  TO authenticated
  USING (true);

-- Política para ATUALIZAÇÃO (apenas administradores)
CREATE POLICY "Only admins can update pomodoro settings"
  ON pomodoro_settings FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.auth_user_id = auth.uid()
      AND employees.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees
      WHERE employees.auth_user_id = auth.uid()
      AND employees.role = 'admin'
    )
  );

-- Trigger para atualizar updated_at
DROP TRIGGER IF EXISTS update_pomodoro_settings_updated_at ON pomodoro_settings;
CREATE TRIGGER update_pomodoro_settings_updated_at
  BEFORE UPDATE ON pomodoro_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
