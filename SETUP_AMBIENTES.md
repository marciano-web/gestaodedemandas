# Setup dos Ambientes - Guia Rápido

Este guia facilita a criação dos dois ambientes independentes:

1. **Sistema de Gestão de Demandas - Técnicos**
2. **Sistema de Gestão de Demandas - Comercial/Administrativo**

---

## Pré-requisitos

- [ ] Node.js instalado (versão 18+)
- [ ] Git instalado
- [ ] Conta no Supabase (criar em https://supabase.com)
- [ ] Supabase CLI instalado: `npm install -g supabase`

---

## PARTE 1: Configuração no Supabase (Para cada ambiente)

### Ambiente 1: Técnicos

#### 1.1 Criar Projeto no Supabase

1. Acesse https://supabase.com/dashboard
2. Clique em **"New Project"**
3. Preencha:
   - **Name**: `Gestão Demandas - Técnicos`
   - **Database Password**: *[Crie uma senha forte e anote]*
   - **Region**: `South America (São Paulo)`
4. Clique em **"Create new project"**
5. ⏱️ Aguarde 2-3 minutos até completar

#### 1.2 Obter Credenciais

Após criar o projeto:

1. Vá em **Settings** > **API**
2. Anote:
   - **Project URL**: `https://[seu-id].supabase.co`
   - **Project API keys** > **anon public**: `eyJ...` (chave longa)
   - **Project Reference ID**: `[seu-id]` (está na URL)

---

### Ambiente 2: Comercial/Administrativo

#### 2.1 Criar Projeto no Supabase

1. No dashboard do Supabase, clique em **"New Project"** novamente
2. Preencha:
   - **Name**: `Gestão Demandas - Comercial/Administrativo`
   - **Database Password**: *[Crie outra senha forte e anote]*
   - **Region**: `South America (São Paulo)`
3. Clique em **"Create new project"**
4. ⏱️ Aguarde 2-3 minutos

#### 2.2 Obter Credenciais

1. Vá em **Settings** > **API**
2. Anote:
   - **Project URL**: `https://[outro-id].supabase.co`
   - **Project API keys** > **anon public**: `eyJ...`
   - **Project Reference ID**: `[outro-id]`

---

## PARTE 2: Setup Local e Deploy

### Passo 1: Preparar Estrutura

Execute no terminal:

```bash
# Criar diretórios para cada ambiente
mkdir -p ~/gestao-demandas-tecnicos
mkdir -p ~/gestao-demandas-comercial

# Copiar código para Técnicos
cp -r . ~/gestao-demandas-tecnicos/
cd ~/gestao-demandas-tecnicos
rm -rf node_modules dist
npm install

# Copiar código para Comercial
cp -r . ~/gestao-demandas-comercial/
cd ~/gestao-demandas-comercial
rm -rf node_modules dist
npm install
```

---

### Passo 2: Configurar Ambiente - TÉCNICOS

```bash
cd ~/gestao-demandas-tecnicos
```

#### 2.1 Criar arquivo .env

Crie o arquivo `.env` com o conteúdo:

```env
VITE_SUPABASE_URL=https://[SEU-ID-TECNICOS].supabase.co
VITE_SUPABASE_ANON_KEY=[SUA-CHAVE-ANON-TECNICOS]
```

*Substitua pelos valores do Ambiente 1*

#### 2.2 Executar Migrações

```bash
# Login no Supabase (só precisa fazer uma vez)
supabase login

# Linkar com o projeto
supabase link --project-ref [SEU-ID-TECNICOS]

# Executar todas as migrações
supabase db push
```

✅ Isso criará todas as tabelas, políticas e estrutura do banco!

#### 2.3 Configurar Autenticação

1. Acesse o projeto no Supabase Dashboard
2. Vá em **Authentication** > **Providers** > **Email**
3. **Desmarque** "Confirm email" (para facilitar o cadastro)
4. Clique em **Save**

#### 2.4 Testar Localmente

```bash
npm run dev
```

Acesse http://localhost:5173 e:
- Complete a **Configuração Inicial**
- Crie o usuário admin
- Teste o login

---

### Passo 3: Configurar Ambiente - COMERCIAL/ADMINISTRATIVO

```bash
cd ~/gestao-demandas-comercial
```

#### 3.1 Criar arquivo .env

Crie o arquivo `.env` com o conteúdo:

```env
VITE_SUPABASE_URL=https://[SEU-ID-COMERCIAL].supabase.co
VITE_SUPABASE_ANON_KEY=[SUA-CHAVE-ANON-COMERCIAL]
```

*Substitua pelos valores do Ambiente 2*

#### 3.2 Executar Migrações

```bash
# Linkar com o segundo projeto
supabase link --project-ref [SEU-ID-COMERCIAL]

# Executar todas as migrações
supabase db push
```

#### 3.3 Configurar Autenticação

1. Acesse o segundo projeto no Supabase Dashboard
2. Vá em **Authentication** > **Providers** > **Email**
3. **Desmarque** "Confirm email"
4. Clique em **Save**

#### 3.4 Testar Localmente

```bash
npm run dev
```

Acesse http://localhost:5173 e complete a configuração inicial.

---

## PARTE 3: Deploy em Produção

### Opção A: Netlify (Recomendado)

#### Para o Ambiente TÉCNICOS:

1. Faça build:
   ```bash
   cd ~/gestao-demandas-tecnicos
   npm run build
   ```

2. Acesse https://app.netlify.com/
3. Arraste a pasta `dist` para fazer upload
4. Após o deploy, vá em **Site settings** > **Environment variables**
5. Adicione:
   - `VITE_SUPABASE_URL`: [URL do projeto Técnicos]
   - `VITE_SUPABASE_ANON_KEY`: [Chave anon do projeto Técnicos]
6. Em **Site settings** > **Build & deploy** > **Build settings**:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
7. Faça **Redeploy** para aplicar as variáveis

#### Para o Ambiente COMERCIAL:

Repita o processo acima com:
```bash
cd ~/gestao-demandas-comercial
npm run build
```

Use as credenciais do projeto Comercial/Administrativo.

---

### Opção B: Via Git + Netlify (Automático)

#### Setup do Git para cada ambiente:

**Técnicos:**
```bash
cd ~/gestao-demandas-tecnicos
git init
git add .
git commit -m "Setup ambiente Técnicos"
# Criar repositório no GitHub/GitLab e fazer push
```

**Comercial:**
```bash
cd ~/gestao-demandas-comercial
git init
git add .
git commit -m "Setup ambiente Comercial"
# Criar repositório no GitHub/GitLab e fazer push
```

No Netlify:
1. **Add new site** > **Import an existing project**
2. Conecte cada repositório
3. Configure as variáveis de ambiente
4. Deploy automático

---

## PARTE 4: Configuração Inicial em Produção

### Ambiente Técnicos

1. Acesse a URL do Netlify (ex: https://tecnicos-demandas.netlify.app)
2. Complete a **Configuração Inicial**:
   - Nome: *seu nome*
   - Email: *seu email*
   - Senha: *senha segura*
3. Faça login
4. Cadastre os **Tipos de Serviço** específicos da área técnica
5. Adicione os **Colaboradores** da equipe técnica

### Ambiente Comercial/Administrativo

1. Acesse a URL do Netlify (ex: https://comercial-demandas.netlify.app)
2. Complete a **Configuração Inicial** (pode ser a mesma pessoa ou outra)
3. Cadastre os **Tipos de Serviço** da área comercial/administrativa
4. Adicione os **Colaboradores** dessas equipes

---

## Checklist Completo

### Ambiente 1: Técnicos
- [ ] Projeto criado no Supabase
- [ ] Credenciais anotadas
- [ ] Código copiado para pasta separada
- [ ] Arquivo .env configurado
- [ ] Migrações executadas (`supabase db push`)
- [ ] Confirmação de email desabilitada
- [ ] Testado localmente
- [ ] Deploy feito no Netlify
- [ ] Configuração inicial completa
- [ ] Dados iniciais cadastrados

### Ambiente 2: Comercial/Administrativo
- [ ] Projeto criado no Supabase
- [ ] Credenciais anotadas
- [ ] Código copiado para pasta separada
- [ ] Arquivo .env configurado
- [ ] Migrações executadas (`supabase db push`)
- [ ] Confirmação de email desabilitada
- [ ] Testado localmente
- [ ] Deploy feito no Netlify
- [ ] Configuração inicial completa
- [ ] Dados iniciais cadastrados

---

## Resumo das URLs (Preencher depois)

| Ambiente | URL Produção | Projeto Supabase | Admin |
|----------|--------------|------------------|-------|
| Técnicos | https://... | [project-id] | [email] |
| Comercial/Administrativo | https://... | [project-id] | [email] |

---

## Dicas Importantes

### Segurança
- Cada ambiente tem seu próprio banco de dados
- Usuários e dados são **100% isolados**
- Nunca compartilhe as chaves entre ambientes

### Manutenção
- Para atualizar ambos, repita o processo com o código atualizado
- Faça backup regular dos dados no Supabase Dashboard

### Custos
- Supabase Free: 500MB por projeto (suficiente para começar)
- Netlify Free: ilimitado para sites estáticos

---

## Suporte

Problemas comuns:

**Erro ao executar migrações:**
- Verifique se está usando o `project-ref` correto
- Execute `supabase login` novamente

**Build falha:**
- Verifique se o `.env` está configurado
- Execute `npm install` novamente

**Login não funciona:**
- Confirme que desabilitou "Confirm email" no Supabase
- Verifique se as credenciais no `.env` estão corretas
