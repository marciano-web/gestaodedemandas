# Guia de Clonagem para Novos Ambientes

Este guia explica como criar uma cópia independente desta aplicação para outros departamentos ou atividades.

## Pré-requisitos

- Conta no Supabase (gratuita ou paga)
- Node.js instalado (versão 18 ou superior)
- Git instalado

---

## Passo 1: Criar Novo Projeto no Supabase

1. Acesse [supabase.com](https://supabase.com)
2. Faça login e clique em **"New Project"**
3. Preencha:
   - **Name**: Nome do projeto (ex: "Gestão Serviços - Departamento X")
   - **Database Password**: Crie uma senha forte (guarde ela!)
   - **Region**: Escolha a região mais próxima (ex: South America - São Paulo)
4. Clique em **"Create new project"**
5. Aguarde alguns minutos até o projeto ser criado

---

## Passo 2: Obter Credenciais do Projeto

Após o projeto ser criado:

1. No menu lateral, vá em **Settings** > **API**
2. Copie as informações:
   - **Project URL** (ex: https://xyzabc123.supabase.co)
   - **anon/public key** (chave longa começando com "eyJ...")

---

## Passo 3: Clonar o Código

### 3.1 Baixar o código atual

Se você tem acesso ao repositório Git:
```bash
git clone <url-do-repositorio>
cd <nome-do-projeto>
```

Ou copie todos os arquivos do projeto atual para uma nova pasta.

### 3.2 Instalar dependências

```bash
npm install
```

---

## Passo 4: Configurar Variáveis de Ambiente

1. Copie o arquivo `.env.example` (ou crie um novo `.env`)
2. Edite o arquivo `.env` com as credenciais do novo projeto:

```env
VITE_SUPABASE_URL=https://seu-novo-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-nova-chave-anon
```

---

## Passo 5: Executar Migrações no Novo Banco

### 5.1 Instalar Supabase CLI

```bash
npm install -g supabase
```

### 5.2 Login no Supabase

```bash
supabase login
```

### 5.3 Link com o novo projeto

```bash
supabase link --project-ref <seu-project-ref>
```

O `project-ref` é o ID do projeto (aparece na URL: https://supabase.com/dashboard/project/**xyzabc123**)

### 5.4 Executar as migrações

```bash
supabase db push
```

Isso criará todas as tabelas, políticas RLS e estrutura do banco de dados.

---

## Passo 6: Configurar Autenticação por Email

### 6.1 Configurar SMTP (Opcional mas Recomendado)

1. No Supabase, vá em **Authentication** > **Email Templates**
2. Configure um provedor SMTP personalizado em **Settings** > **Authentication** > **SMTP Settings**
3. Consulte o arquivo `CONFIGURAR_EMAIL.md` para detalhes

### 6.2 Desabilitar confirmação de email (se necessário)

Para ambientes de teste ou internos:

1. Vá em **Authentication** > **Providers** > **Email**
2. Desmarque **"Confirm email"**
3. Clique em **Save**

---

## Passo 7: Configurar Edge Functions (Opcional)

Se quiser usar as funções de envio de email e gestão de acesso:

### 7.1 Deploy da função de envio de email

A aplicação já tem a estrutura. Você pode fazer o deploy usando o Supabase CLI:

```bash
supabase functions deploy send-welcome-email
supabase functions deploy manage-employee-access
```

### 7.2 Configurar variáveis de ambiente das functions

Se usar um serviço de email externo (como Resend):

```bash
supabase secrets set RESEND_API_KEY=sua-chave-resend
```

---

## Passo 8: Testar Localmente

```bash
npm run dev
```

Acesse http://localhost:5173 e faça:

1. **Configuração Inicial**: Crie o primeiro usuário admin
2. **Teste de Login**: Faça login com as credenciais criadas
3. **Cadastre dados**: Adicione colaboradores, tipos de serviço, etc.

---

## Passo 9: Deploy em Produção

### Opção A: Netlify (Recomendado)

1. Crie conta no [Netlify](https://netlify.com)
2. Clique em **"Add new site"** > **"Import an existing project"**
3. Conecte seu repositório Git
4. Configure:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
5. Adicione as variáveis de ambiente:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Clique em **Deploy**

### Opção B: Vercel

1. Crie conta no [Vercel](https://vercel.com)
2. Importe o repositório
3. Configure as mesmas variáveis de ambiente
4. Deploy automático

---

## Passo 10: Configuração Inicial no Novo Ambiente

Após o deploy:

1. Acesse a URL do novo ambiente
2. Complete a **Configuração Inicial** criando o usuário admin
3. Cadastre os **Tipos de Serviço** e suas etapas
4. Adicione os **Colaboradores**
5. Pronto! O sistema está operacional

---

## Checklist Rápido

- [ ] Criar projeto no Supabase
- [ ] Copiar credenciais (URL + anon key)
- [ ] Clonar código da aplicação
- [ ] Configurar arquivo `.env`
- [ ] Executar migrações (`supabase db push`)
- [ ] Configurar autenticação por email (opcional)
- [ ] Testar localmente
- [ ] Fazer deploy em produção
- [ ] Configuração inicial (criar admin)
- [ ] Cadastrar dados iniciais

---

## Dicas Importantes

### Segurança
- **NUNCA** compartilhe as chaves `service_role_key`
- Use sempre a `anon_key` no frontend
- Cada ambiente deve ter suas próprias credenciais

### Backup
- Exporte dados regularmente no Supabase Dashboard
- Mantenha o código em um repositório Git privado

### Custos
- Supabase Free Tier: até 500MB de banco + 2GB de storage
- Para ambientes de produção com muitos usuários, considere planos pagos

### Manutenção
- Quando atualizar a aplicação original, repita as migrações nos outros ambientes
- Mantenha a mesma estrutura de pastas para facilitar atualizações

---

## Suporte

Em caso de dúvidas:
- Documentação Supabase: https://supabase.com/docs
- Documentação Vite: https://vitejs.dev
- Documentação React: https://react.dev

---

## Ambientes Existentes

Liste aqui os ambientes já criados para controle:

| Ambiente | URL | Projeto Supabase | Responsável | Data Criação |
|----------|-----|------------------|-------------|--------------|
| Exemplo  | app.exemplo.com | xyzabc123 | Nome | 01/01/2024 |
