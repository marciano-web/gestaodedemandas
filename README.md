# Sistema de Gestão de Serviços - Pomodoro Edition

Sistema completo de gestão de entregas de serviços com controle de tempo usando técnica Pomodoro, cronogramas inteligentes e persistência de dados.

## 🚀 Funcionalidades

### Para Administradores
- ✅ Dashboard com visão geral de entregas e performance
- ✅ Gerenciamento completo de colaboradores (CRUD)
- ✅ Gerenciamento de tipos de serviços
- ✅ Cadastro de entregas com cronograma automático
- ✅ Visualização Gantt de cronogramas
- ✅ Relatórios em PDF
- ✅ Sistema de autenticação seguro
- ✅ Configuração de tempos Pomodoro globais

### Para Operadores
- ✅ Timer Pomodoro integrado
- ✅ Widget global que persiste entre páginas
- ✅ Registro de entregas vinculado ao tempo
- ✅ Histórico de entregas
- ✅ Notificações sonoras e visuais

## 🛠️ Tecnologias

- **Frontend**: React + TypeScript + Vite
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth
- **PDF**: jsPDF + jsPDF-AutoTable
- **Icons**: Lucide React

## 📋 Pré-requisitos

- Node.js 18+
- Conta no Supabase (gratuita)
- Conta no Railway (gratuita) ou GitHub + Railway conectados

## 🔧 Instalação Local

### 1. Clone o repositório

```bash
git clone https://github.com/seu-usuario/seu-repositorio.git
cd seu-repositorio
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure as variáveis de ambiente

Copie o arquivo `.env.example` para `.env`:

```bash
cp .env.example .env
```

Edite o arquivo `.env` com suas credenciais do Supabase:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anonima
VITE_APP_URL=http://localhost:5173
```

### 4. Configure o banco de dados

As migrações do banco já estão no projeto. Acesse seu projeto no Supabase:

1. Vá em **SQL Editor**
2. Execute cada arquivo de migração em ordem (do mais antigo para o mais novo)
3. Os arquivos estão em: `supabase/migrations/`

### 5. Execute o projeto

```bash
npm run dev
```

Acesse `http://localhost:5173`

## 🚢 Deploy no Railway

### Opção 1: Deploy Automático (Recomendado)

1. **Faça push do código para o GitHub**

   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Conecte ao Railway**
   - Acesse [railway.app](https://railway.app)
   - Clique em "New Project"
   - Selecione "Deploy from GitHub repo"
   - Escolha seu repositório

3. **Configure as variáveis de ambiente**

   No painel do Railway, vá em **Variables** e adicione:

   ```
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-chave-anonima
   VITE_APP_URL=${{RAILWAY_PUBLIC_DOMAIN}}
   ```

4. **Deploy automático**

   O Railway detectará automaticamente que é um projeto Vite e fará o deploy.

### Opção 2: Deploy Manual via CLI

1. **Instale o Railway CLI**

   ```bash
   npm install -g @railway/cli
   ```

2. **Faça login**

   ```bash
   railway login
   ```

3. **Inicialize e faça deploy**

   ```bash
   railway init
   railway up
   ```

4. **Configure as variáveis de ambiente**

   ```bash
   railway variables set VITE_SUPABASE_URL=sua-url
   railway variables set VITE_SUPABASE_ANON_KEY=sua-chave
   ```

## 🔐 Primeiro Acesso

Na primeira vez que acessar o sistema:

1. Você verá uma tela de **Setup Inicial**
2. Cadastre o primeiro administrador
3. Faça login com as credenciais criadas
4. Você será solicitado a trocar a senha

## 📚 Estrutura do Projeto

```
├── src/
│   ├── components/          # Componentes React
│   │   ├── Dashboard.tsx    # Dashboard principal
│   │   ├── PomodoroTimer.tsx
│   │   ├── GlobalPomodoroWidget.tsx
│   │   ├── DeliveryForm.tsx
│   │   └── ...
│   ├── lib/
│   │   └── supabase.ts      # Cliente Supabase
│   ├── utils/
│   │   ├── scheduleCalculator.ts  # Lógica de cronogramas
│   │   └── passwordGenerator.ts
│   └── App.tsx
├── supabase/
│   ├── migrations/          # Migrações do banco
│   └── functions/           # Edge Functions
├── .env.example
├── railway.json             # Configuração Railway
└── README.md
```

## 🗄️ Banco de Dados

### Tabelas Principais

- **employees**: Colaboradores do sistema
- **service_types**: Tipos de serviço
- **deliveries**: Entregas cadastradas
- **demands**: Cronogramas de entregas
- **pomodoro_sessions**: Sessões Pomodoro
- **pomodoro_settings**: Configurações globais de tempo

### Migrações

Execute as migrações na ordem:

1. `20251030153340_create_service_management_schema.sql`
2. `20251030154616_update_rls_policies_for_public_access.sql`
3. `20251030160230_add_auth_fields_to_employees.sql`
4. `20251030161801_add_inactive_status_to_employees.sql`
5. `20251030175916_add_budget_and_client_to_deliveries.sql`
6. `20251030184352_add_observations_to_deliveries.sql`
7. `20251030184610_add_monthly_hours_to_employees.sql`
8. `20251030190248_remove_monthly_hours_column_from_employees.sql`
9. `20251209160251_create_demand_scheduling_system.sql`
10. `20251209203015_create_pomodoro_persistence_tables.sql`
11. `20251209205422_create_pomodoro_settings_table.sql`

## 🔒 Segurança

- ✅ Row Level Security (RLS) habilitado em todas as tabelas
- ✅ Autenticação via Supabase Auth
- ✅ Senhas criptografadas
- ✅ Tokens JWT para sessões
- ✅ Políticas de acesso por role (admin/operator)

## 🆘 Troubleshooting

### Erro de conexão com banco

Verifique se:
- As variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` estão corretas
- Seu projeto Supabase está ativo
- As migrações foram executadas

### Build falha no Railway

Verifique se:
- O `package.json` tem o script `build`
- Todas as dependências estão instaladas
- As variáveis de ambiente estão configuradas

### Pomodoro não persiste

Verifique se:
- As tabelas `pomodoro_sessions` e `pomodoro_settings` foram criadas
- O RLS está configurado corretamente
- O usuário está autenticado

## 📝 Licença

Projeto proprietário - Todos os direitos reservados

## 👥 Suporte

Para dúvidas ou problemas, entre em contato com o administrador do sistema.

---

**Desenvolvido com ❤️ usando React + Supabase**
