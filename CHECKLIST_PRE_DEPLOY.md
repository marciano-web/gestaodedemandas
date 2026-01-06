# ✅ Checklist Pré-Deploy

Use este checklist antes de fazer o deploy para garantir que tudo está configurado corretamente.

## 📦 Arquivos do Projeto

- [ ] Todos os arquivos foram commitados no Git
- [ ] O arquivo `.env` NÃO está no repositório (verificar .gitignore)
- [ ] O arquivo `.env.example` está presente e atualizado
- [ ] O `README.md` está presente
- [ ] O `railway.json` está presente

## 🗄️ Banco de Dados Supabase

- [ ] Projeto Supabase criado e ativo
- [ ] Todas as 11 migrações foram executadas em ordem:
  - [ ] `20251030153340_create_service_management_schema.sql`
  - [ ] `20251030154616_update_rls_policies_for_public_access.sql`
  - [ ] `20251030160230_add_auth_fields_to_employees.sql`
  - [ ] `20251030161801_add_inactive_status_to_employees.sql`
  - [ ] `20251030175916_add_budget_and_client_to_deliveries.sql`
  - [ ] `20251030184352_add_observations_to_deliveries.sql`
  - [ ] `20251030184610_add_monthly_hours_to_employees.sql`
  - [ ] `20251030190248_remove_monthly_hours_column_from_employees.sql`
  - [ ] `20251209160251_create_demand_scheduling_system.sql`
  - [ ] `20251209203015_create_pomodoro_persistence_tables.sql`
  - [ ] `20251209205422_create_pomodoro_settings_table.sql`
- [ ] Tabelas visíveis no Table Editor:
  - [ ] `employees`
  - [ ] `service_types`
  - [ ] `deliveries`
  - [ ] `demands`
  - [ ] `pomodoro_sessions`
  - [ ] `pomodoro_settings`
- [ ] RLS (Row Level Security) está habilitado em todas as tabelas
- [ ] Políticas de segurança (Policies) estão criadas

## 🔑 Credenciais Supabase

- [ ] Project URL copiada (formato: `https://xxxxx.supabase.co`)
- [ ] Anon Key copiada (começa com `eyJ...`)
- [ ] As credenciais são da área **Settings → API** do Supabase

## 📱 GitHub

- [ ] Repositório criado no GitHub
- [ ] Código foi enviado para o repositório (push)
- [ ] O repositório está acessível (público ou privado, conforme sua escolha)

## 🚂 Railway

- [ ] Conta criada no Railway
- [ ] GitHub conectado ao Railway
- [ ] Repositório selecionado para deploy
- [ ] Variáveis de ambiente configuradas:
  - [ ] `VITE_SUPABASE_URL`
  - [ ] `VITE_SUPABASE_ANON_KEY`
  - [ ] `VITE_APP_URL` (pode ficar vazio inicialmente)

## 🧪 Testes Locais

Antes de fazer deploy, teste localmente:

```bash
# Instalar dependências
npm install

# Verificar se build funciona
npm run build

# Rodar localmente
npm run dev
```

- [ ] Build executou sem erros
- [ ] Aplicação abre no navegador (localhost:5173)
- [ ] Login funciona
- [ ] Dashboard carrega
- [ ] Consegue criar um colaborador (teste rápido)

## 🚀 Deploy

- [ ] Deploy no Railway iniciado
- [ ] Build completou com sucesso (status verde)
- [ ] Domínio público gerado
- [ ] Domínio foi adicionado em `VITE_APP_URL`
- [ ] Aplicação acessível pela URL do Railway

## ✅ Verificação Pós-Deploy

- [ ] Página abre sem erros
- [ ] Console do navegador (F12) não mostra erros críticos
- [ ] Tela de Setup Inicial ou Login aparece
- [ ] Consegue fazer login
- [ ] Dashboard carrega corretamente
- [ ] Timer Pomodoro funciona
- [ ] Widget global persiste entre páginas
- [ ] Consegue criar entregas
- [ ] Dados são salvos no banco

## 🔧 Comandos Úteis

### Verificar build localmente
```bash
npm run build
npm run preview
```

### Ver logs no Railway
1. Acesse o painel do Railway
2. Vá em Deployments
3. Clique no deployment ativo
4. Aba "Logs"

### Executar migrações no Supabase
1. Acesse o Supabase
2. Vá em SQL Editor
3. Cole o conteúdo de cada arquivo `.sql` da pasta `supabase/migrations/`
4. Execute em ordem (do mais antigo para o mais novo)

## 📊 Monitoramento

### Logs de erro
- [ ] Railway: Aba "Logs" - sem erros críticos
- [ ] Navegador: Console (F12) - sem erros de conexão
- [ ] Supabase: Logs - sem falhas de autenticação

### Performance
- [ ] Tempo de carregamento < 3 segundos
- [ ] Todas as páginas carregam normalmente
- [ ] Sem travamentos ou lentidão

## 🆘 Se algo der errado

1. **Build falha no Railway**
   - Verifique se todas as dependências estão no `package.json`
   - Veja os logs de erro na aba "Logs"
   - Confirme que `railway.json` está presente

2. **Página em branco**
   - Verifique as variáveis de ambiente no Railway
   - Confirme que `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` estão corretas
   - Veja o console do navegador (F12)

3. **Erro de banco de dados**
   - Confirme que todas as migrações foram executadas
   - Verifique se o Supabase está online
   - Teste a conexão no SQL Editor do Supabase

4. **Login não funciona**
   - Verifique se a tabela `employees` existe
   - Confirme que o RLS está habilitado
   - Veja se há usuários cadastrados (Table Editor)

---

## 📝 Notas

- Primeiro deploy pode levar 5-10 minutos
- Deploys subsequentes levam 2-3 minutos
- Railway faz deploy automático a cada push no GitHub
- Supabase tem 500MB grátis no plano free
- Railway tem $5 de crédito grátis por mês

---

**Tudo checado? Bora fazer deploy! 🚀**
