# 🚀 Guia de Deploy no Railway - Passo a Passo

Este guia vai te ajudar a fazer o deploy completo da aplicação no Railway em poucos minutos.

## ⏱️ Tempo estimado: 10-15 minutos

---

## 📋 Parte 1: Preparar o GitHub (5 minutos)

### 1.1 - Criar repositório no GitHub

1. Acesse [github.com](https://github.com) e faça login
2. Clique no botão **"New"** (verde) ou no **"+"** no canto superior direito
3. Escolha **"New repository"**
4. Preencha:
   - **Repository name**: `sistema-gestao-servicos` (ou o nome que preferir)
   - **Description**: "Sistema de gestão de entregas com Pomodoro"
   - **Visibilidade**: Escolha **Private** (recomendado) ou Public
   - **NÃO marque** "Add a README file" (já temos um)
   - **NÃO marque** "Add .gitignore" (já temos um)
5. Clique em **"Create repository"**

### 1.2 - Fazer upload do código

**Opção A: Via linha de comando (se você tem Git instalado)**

```bash
# Navegue até a pasta do projeto
cd caminho/para/o/projeto

# Inicialize o Git (se ainda não foi feito)
git init

# Adicione todos os arquivos
git add .

# Faça o primeiro commit
git commit -m "Initial commit - Sistema de gestão com Pomodoro"

# Adicione o repositório remoto (substitua SEU-USUARIO e NOME-DO-REPO)
git remote add origin https://github.com/SEU-USUARIO/NOME-DO-REPO.git

# Envie o código
git branch -M main
git push -u origin main
```

**Opção B: Via interface do GitHub (mais fácil)**

1. Na página do repositório recém-criado, clique em **"uploading an existing file"**
2. Arraste TODA a pasta do projeto (ou selecione todos os arquivos)
3. Aguarde o upload
4. Clique em **"Commit changes"**

> ⚠️ **IMPORTANTE**: NÃO faça upload do arquivo `.env` - ele será ignorado automaticamente

---

## 🗄️ Parte 2: Verificar Supabase (2 minutos)

### 2.1 - Confirmar que o banco está funcionando

1. Acesse [app.supabase.com](https://app.supabase.com)
2. Abra seu projeto
3. Vá em **Table Editor** no menu lateral
4. Confirme que você vê as tabelas:
   - `employees`
   - `service_types`
   - `deliveries`
   - `demands`
   - `pomodoro_sessions`
   - `pomodoro_settings`

Se NÃO vir essas tabelas, você precisa executar as migrações primeiro!

### 2.2 - Pegar as credenciais

1. No Supabase, vá em **Settings** → **API**
2. Anote (copie para um bloco de notas):
   - **Project URL** (algo como: `https://xxxxx.supabase.co`)
   - **anon public key** (chave longa começando com `eyJ...`)

---

## 🚂 Parte 3: Deploy no Railway (5 minutos)

### 3.1 - Criar conta no Railway

1. Acesse [railway.app](https://railway.app)
2. Clique em **"Login"**
3. Escolha **"Login with GitHub"**
4. Autorize o Railway a acessar sua conta GitHub

### 3.2 - Criar novo projeto

1. No painel do Railway, clique em **"New Project"**
2. Escolha **"Deploy from GitHub repo"**
3. Se for a primeira vez, clique em **"Configure GitHub App"**
4. Dê permissão ao Railway para acessar seus repositórios
5. Selecione o repositório que você criou no passo 1.1

### 3.3 - Aguardar detecção automática

O Railway vai:
- ✅ Detectar que é um projeto Node.js
- ✅ Detectar o `railway.json` (configuração automática)
- ✅ Instalar as dependências
- ⚠️ O build VAI FALHAR nesta etapa (é normal! faltam as variáveis de ambiente)

### 3.4 - Configurar variáveis de ambiente

1. No painel do Railway, clique na aba **"Variables"**
2. Clique em **"New Variable"** e adicione TODAS as seguintes:

   ```
   Variable Name: VITE_SUPABASE_URL
   Value: cole a Project URL do Supabase (passo 2.2)
   ```

   ```
   Variable Name: VITE_SUPABASE_ANON_KEY
   Value: cole a anon public key do Supabase (passo 2.2)
   ```

   ```
   Variable Name: VITE_APP_URL
   Value: deixe vazio por enquanto (vamos preencher depois)
   ```

3. Clique em **"Add"** para cada uma

### 3.5 - Fazer redeploy

1. Vá na aba **"Deployments"**
2. Clique nos 3 pontinhos do último deploy (que falhou)
3. Escolha **"Redeploy"**
4. Aguarde 2-3 minutos até ver **"SUCCESS"** em verde

### 3.6 - Gerar domínio público

1. Vá na aba **"Settings"**
2. Role até a seção **"Domains"**
3. Clique em **"Generate Domain"**
4. O Railway vai criar uma URL tipo: `seu-projeto.up.railway.app`
5. **COPIE** essa URL

### 3.7 - Atualizar variável VITE_APP_URL

1. Volte na aba **"Variables"**
2. Clique em `VITE_APP_URL`
3. Cole a URL que você copiou no passo anterior
4. Clique em **"Update"**
5. O Railway vai fazer redeploy automaticamente

### 3.8 - Acessar aplicação

1. Aguarde 1-2 minutos
2. Clique na URL gerada (ou abra em nova aba)
3. Você deve ver a tela de **Setup Inicial** ou **Login**

---

## ✅ Parte 4: Testar a Aplicação (2 minutos)

### 4.1 - Primeiro acesso

1. Se aparecer **"Setup Inicial"**:
   - Cadastre o primeiro administrador
   - Defina email e senha
   - Faça login

2. Se aparecer **"Login"**:
   - Já existe um admin cadastrado
   - Use as credenciais existentes

### 4.2 - Verificar funcionalidades

Teste rapidamente:
- ✅ Login funciona
- ✅ Dashboard carrega
- ✅ Consegue criar um colaborador
- ✅ Consegue criar um tipo de serviço
- ✅ Timer Pomodoro aparece e funciona
- ✅ Widget global persiste ao trocar de página

---

## 🎉 Pronto! Aplicação está no ar!

Sua URL permanente: `https://seu-projeto.up.railway.app`

---

## 🔄 Como atualizar a aplicação

Sempre que você quiser atualizar:

**Opção A: Via linha de comando**
```bash
git add .
git commit -m "Descrição da mudança"
git push
```

**Opção B: Via GitHub**
1. Acesse seu repositório no GitHub
2. Edite os arquivos diretamente ou faça upload
3. Commit das mudanças

O Railway detectará automaticamente e fará **deploy automático** em 2-3 minutos!

---

## 🆘 Problemas Comuns

### ❌ Build falha com erro de dependências

**Solução**: Verifique se o `package.json` está no repositório

### ❌ Página em branco ou erro 404

**Solução**:
1. Verifique se as variáveis de ambiente estão corretas
2. Vá em Deployments → Logs e veja os erros

### ❌ Erro de conexão com banco

**Solução**:
1. Confirme que `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` estão corretas
2. Teste a conexão do Supabase na interface do Supabase

### ❌ Login não funciona

**Solução**:
1. Confirme que as migrações foram executadas no Supabase
2. Vá no Supabase → SQL Editor e execute as migrações em ordem

---

## 📊 Monitoramento

### Ver logs em tempo real

1. No Railway, vá em **"Deployments"**
2. Clique no deployment ativo
3. Vá na aba **"Logs"**
4. Veja logs em tempo real

### Métricas de uso

1. No Railway, aba **"Metrics"**
2. Veja:
   - CPU usage
   - Memory usage
   - Network traffic

---

## 💰 Custos

**Railway Free Tier**:
- $5 de crédito grátis por mês
- Suficiente para aplicações pequenas
- Se exceder, a aplicação será pausada (não cobra automaticamente)

**Supabase Free Tier**:
- 500MB de banco de dados
- 50.000 autenticações por mês
- Totalmente gratuito

---

## 🔒 Segurança

✅ Suas credenciais do Supabase estão seguras (variáveis de ambiente)
✅ O arquivo `.env` NUNCA é enviado ao GitHub
✅ Railway usa HTTPS automaticamente
✅ Supabase tem RLS (Row Level Security) habilitado

---

## 📞 Precisa de ajuda?

1. Verifique os logs no Railway
2. Verifique a aba de erros no navegador (F12 → Console)
3. Entre em contato com o desenvolvedor

---

**Boa sorte! 🚀**
