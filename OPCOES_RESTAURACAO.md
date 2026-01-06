# Opções de Restauração de Dados

## Situação Atual

O banco de dados contém:
- ✅ **5 colaboradores** (Lucas, Marciano, Barbara, Heloiza, Douglas)
- ✅ **6 tipos de serviço**
- ✅ **12 estágios de serviço**
- ✅ **176 entregas** registradas
- ✅ **48 registros** de horas mensais
- ✅ **32 sessões** Pomodoro + 35 tarefas

## O Que Você Quer Fazer?

### Opção A: Verificar se os dados estão acessíveis

**Quando usar**: Se você não vê os dados na aplicação mas eles existem no banco.

**Passos**:
1. Rode: `npm run dev`
2. Acesse: http://localhost:5173
3. Faça login com: `lucas.soares@qualificatec.com` ou `marciano.marques@qualificatec.com`
4. Verifique se vê:
   - Dashboard com números
   - Lista de colaboradores
   - Lista de entregas
   - Tipos de serviço

**Se vir os dados**: Tudo OK! Não precisa restaurar nada.

**Se NÃO vir os dados**: Pode ser problema de RLS ou autenticação.

---

### Opção B: Criar backup dos dados atuais

**Quando usar**: Para ter uma cópia de segurança antes de fazer mudanças.

**O que faço**:
- Exporto TODOS os dados atuais (176 entregas, etc) em formato SQL
- Você guarda o arquivo
- Pode restaurar a qualquer momento

**Comando**: Me diga "crie o backup SQL completo"

---

### Opção C: Restaurar de um backup antigo

**Quando usar**: Se você tem um arquivo `.sql` com dados antigos.

**O que você precisa**:
- Arquivo `.sql` ou `.dump` com o backup
- Ou acesso a outro banco Supabase

**Passos**:
1. Me envie o arquivo SQL de backup
2. Eu executo no banco
3. Seus dados são restaurados

**Atenção**: Isso pode SOBRESCREVER dados atuais!

---

### Opção D: Popular com dados de exemplo

**Quando usar**: Para testar o sistema com dados fictícios.

**O que faço**:
- Crio colaboradores de exemplo
- Adiciono tipos de serviço
- Gero entregas de teste
- Você pode deletar depois

---

### Opção E: Importar de arquivo Excel/CSV

**Quando usar**: Se você tem dados em planilha.

**Passos**:
1. Me envie o arquivo Excel ou CSV
2. Eu converto para SQL
3. Importo no banco

**Formatos aceitos**: .xlsx, .csv, .xls

---

### Opção F: Acessar backup automático do Supabase

**Quando usar**: Se você quer restaurar de um ponto anterior no tempo.

**Como fazer**:
1. Acesse: https://app.supabase.com
2. Seu projeto: `toqfysijlwtgcqxrllnb`
3. Vá em **Settings → Backups**
4. Veja se há backups disponíveis
5. Restaure o que quiser

**Nota**: Backups automáticos dependem do seu plano Supabase (Free/Pro).

---

## Recomendação

**Antes de qualquer mudança**:
1. ✅ Verifique se consegue ver os dados na aplicação (Opção A)
2. ✅ Crie um backup dos dados atuais (Opção B)
3. ✅ Aí sim faça restaurações se necessário

## Próximo Passo

**Me diga qual opção você quer seguir** (A, B, C, D, E ou F) e eu te ajudo!

---

## Atalhos Rápidos

### Teste 1: Ver dados via SQL
```sql
-- No Supabase SQL Editor
SELECT COUNT(*) FROM deliveries;  -- Deve retornar 176
SELECT full_name FROM employees;  -- Deve mostrar 5 nomes
```

### Teste 2: Ver dados na aplicação
```bash
npm run dev
# Acesse http://localhost:5173
# Login: lucas.soares@qualificatec.com
```

### Teste 3: Exportar tudo agora
Me diga: "exporta tudo" que eu crio o arquivo SQL completo.
