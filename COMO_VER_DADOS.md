# 🔍 Como Ver os Dados na Aplicação

## ⚡ Método Rápido (2 minutos)

### 1. Inicie a aplicação local

```bash
npm run dev
```

### 2. Acesse no navegador

```
http://localhost:5173
```

### 3. Faça login com um dos admins

**Opção A - Lucas Soares**
- Email: `lucas.soares@qualificatec.com`
- Senha: (a senha que você configurou para ele)

**Opção B - Marciano Marques**
- Email: `marciano.marques@qualificatec.com`
- Senha: (a senha que você configurou para ele)

### 4. Você verá no Dashboard:

- ✅ 5 colaboradores cadastrados
- ✅ 6 tipos de serviço
- ✅ 175 entregas registradas
- ✅ Gráficos e estatísticas
- ✅ Histórico completo

---

## 🗄️ Verificar Diretamente no Supabase

### Opção 1: Table Editor (Interface Visual)

1. Acesse: https://app.supabase.com
2. Selecione seu projeto: `toqfysijlwtgcqxrllnb`
3. Clique em **Table Editor** no menu lateral
4. Selecione cada tabela para ver os dados:

#### Tabela: employees
Você verá 5 linhas:
- Barbara Nasorri (Qualidade)
- Marciano Marques (Qualidade)
- Heloiza Carvalho (Qualidade)
- Lucas Soares (Técnico)
- Douglas Ueda (Técnico) - Inativo

#### Tabela: service_types
Você verá 6 linhas:
- Qualificação de Equipamentos
- Mapeamento/Qualificação de Ambientes
- Mapeamento de Rotas
- Validação de Sistemas
- Outras atividades
- Qualificação de Veículos

#### Tabela: deliveries
Você verá **175 linhas** com todas as entregas cadastradas!

### Opção 2: SQL Editor (Queries)

1. No Supabase, vá em **SQL Editor**
2. Cole uma das queries abaixo e clique em **Run**

#### Ver todos os colaboradores ativos

```sql
SELECT
  full_name,
  position,
  role,
  email,
  is_active,
  monthly_cost
FROM employees
WHERE is_active = true
ORDER BY full_name;
```

**Resultado esperado**: 4 colaboradores

#### Ver todos os tipos de serviço

```sql
SELECT
  description,
  average_ticket
FROM service_types
ORDER BY description;
```

**Resultado esperado**: 6 tipos

#### Ver últimas 10 entregas

```sql
SELECT
  e.full_name as colaborador,
  st.description as tipo_servico,
  d.client as cliente,
  d.budget_number as orcamento,
  d.delivery_date as data_entrega,
  d.hours_spent as horas,
  d.observations as observacoes
FROM deliveries d
JOIN employees e ON d.employee_id = e.id
JOIN service_stages ss ON d.service_stage_id = ss.id
JOIN service_types st ON ss.service_type_id = st.id
ORDER BY d.created_at DESC
LIMIT 10;
```

**Resultado esperado**: 10 entregas mais recentes com detalhes

#### Contar total de entregas por colaborador

```sql
SELECT
  e.full_name,
  COUNT(d.id) as total_entregas,
  SUM(d.hours_spent) as total_horas
FROM employees e
LEFT JOIN deliveries d ON e.id = d.employee_id
GROUP BY e.id, e.full_name
ORDER BY total_entregas DESC;
```

#### Ver entregas do mês atual

```sql
SELECT
  e.full_name,
  d.client,
  d.delivery_date,
  d.hours_spent
FROM deliveries d
JOIN employees e ON d.employee_id = e.id
WHERE DATE_TRUNC('month', d.delivery_date) = DATE_TRUNC('month', CURRENT_DATE)
ORDER BY d.delivery_date DESC;
```

---

## 📊 Estatísticas Rápidas

Execute esta query para ver um resumo completo:

```sql
SELECT
  (SELECT COUNT(*) FROM employees WHERE is_active = true) as colaboradores_ativos,
  (SELECT COUNT(*) FROM employees) as total_colaboradores,
  (SELECT COUNT(*) FROM service_types) as tipos_servico,
  (SELECT COUNT(*) FROM deliveries) as total_entregas,
  (SELECT SUM(hours_spent) FROM deliveries) as total_horas_trabalhadas,
  (SELECT COUNT(*) FROM pomodoro_sessions) as sessoes_pomodoro,
  (SELECT COUNT(*) FROM pomodoro_tasks) as tarefas_pomodoro;
```

**Resultado esperado**:
```
colaboradores_ativos: 4
total_colaboradores: 5
tipos_servico: 6
total_entregas: 175
total_horas_trabalhadas: [total de horas]
sessoes_pomodoro: 32
tarefas_pomodoro: 35
```

---

## 🔐 Credenciais de Acesso

### Administradores (podem ver e editar tudo)

1. **Lucas Soares**
   - Email: lucas.soares@qualificatec.com
   - Role: admin
   - Posição: Técnico

2. **Marciano Marques**
   - Email: marciano.marques@qualificatec.com
   - Role: admin
   - Posição: Qualidade

### Operadores (podem registrar entregas)

3. **Barbara Nasorri**
   - Email: barbara.nasorri@qualificatec.com
   - Role: operator
   - Posição: Qualidade
   - Status: Ativa

4. **Heloiza Carvalho**
   - Email: heloiza.carvalho@qualificatec.com
   - Role: operator
   - Posição: Qualidade
   - Status: Ativa

5. **Douglas Ueda**
   - Email: douglas.ueda@qualificatec.com
   - Role: operator
   - Posição: Técnico
   - Status: **Inativo**

---

## 🚨 Troubleshooting

### Não consigo fazer login

**Problema**: "Email ou senha incorretos"

**Solução**:
1. Use um dos emails listados acima
2. Se esqueceu a senha, você pode resetar no Supabase:
   - Vá em **Authentication → Users**
   - Encontre o usuário
   - Clique nos 3 pontinhos → **Send password reset email**

### Os dados não aparecem na aplicação

**Problema**: Dashboard vazio

**Solução**:
1. Abra o Console do navegador (F12)
2. Vá na aba **Console**
3. Procure por erros em vermelho
4. Verifique se as variáveis de ambiente estão corretas no `.env`:
   ```
   VITE_SUPABASE_URL=https://toqfysijlwtgcqxrllnb.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-chave-aqui
   ```
5. Reinicie a aplicação: `npm run dev`

### Vejo "0 rows" no Bolt Database

**Isso é NORMAL!** O painel do Bolt pode mostrar "0 rows" devido ao contexto administrativo, mas os dados EXISTEM no banco.

**Verifique**:
1. Acesse a aplicação web normalmente
2. Ou use o SQL Editor do Supabase

---

## ✅ Checklist de Verificação

Marque conforme você verifica:

- [ ] Acessei http://localhost:5173
- [ ] Fiz login com sucesso
- [ ] Vejo o Dashboard com números
- [ ] Consigo ver lista de colaboradores (aba Colaboradores)
- [ ] Consigo ver tipos de serviço
- [ ] Consigo ver histórico de entregas
- [ ] Timer Pomodoro aparece e funciona
- [ ] Console do navegador (F12) sem erros críticos

Se todos estão marcados: **PERFEITO!** Seus dados estão 100% acessíveis.

---

## 📞 Ainda com dúvidas?

Rode esta query no SQL Editor do Supabase para confirmar que TUDO está lá:

```sql
-- Verificação completa
DO $$
DECLARE
  emp_count INT;
  st_count INT;
  del_count INT;
BEGIN
  SELECT COUNT(*) INTO emp_count FROM employees;
  SELECT COUNT(*) INTO st_count FROM service_types;
  SELECT COUNT(*) INTO del_count FROM deliveries;

  RAISE NOTICE 'Colaboradores: %', emp_count;
  RAISE NOTICE 'Tipos de Serviço: %', st_count;
  RAISE NOTICE 'Entregas: %', del_count;

  IF emp_count = 5 AND st_count = 6 AND del_count = 175 THEN
    RAISE NOTICE '✅ TODOS OS DADOS ESTÃO PRESENTES!';
  ELSE
    RAISE NOTICE '⚠️ Alguns dados podem estar faltando';
  END IF;
END $$;
```

---

**Seus dados estão seguros e prontos para uso!** 🎉
