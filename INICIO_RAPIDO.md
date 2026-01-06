# ⚡ Início Rápido - Deploy em 10 Minutos

Guia ultra-rápido para colocar a aplicação no ar.

---

## 🎯 O que você vai precisar

✅ Conta no GitHub (gratuita)
✅ Conta no Railway (gratuita)
✅ Projeto Supabase já configurado (você já tem!)

---

## 📋 Seus dados do Supabase

Antes de começar, anote:

1. **Supabase URL**: `https://toqfysijlwtgcqxrllnb.supabase.co`
2. **Supabase Anon Key**: (a chave que está no seu .env)

---

## 🚀 Passo a Passo

### 1️⃣ GitHub (3 minutos)

```bash
# Na pasta do projeto, execute:
bash prepare-for-github.sh

# Depois:
git commit -m "Initial commit"
```

Agora crie um repositório no GitHub:
- Acesse: https://github.com/new
- Nome: `sistema-gestao-servicos`
- Clique em "Create repository"

Execute:
```bash
git remote add origin https://github.com/SEU-USUARIO/sistema-gestao-servicos.git
git branch -M main
git push -u origin main
```

### 2️⃣ Railway (5 minutos)

1. Acesse: https://railway.app
2. Login with GitHub
3. New Project → Deploy from GitHub repo
4. Selecione seu repositório
5. Vá em **Variables** e adicione:

```
VITE_SUPABASE_URL = https://toqfysijlwtgcqxrllnb.supabase.co
VITE_SUPABASE_ANON_KEY = (sua chave anon)
VITE_APP_URL = (deixe vazio por agora)
```

6. Vá em **Settings** → **Domains** → **Generate Domain**
7. Copie a URL gerada
8. Volte em **Variables** e atualize:

```
VITE_APP_URL = (cole a URL gerada)
```

### 3️⃣ Pronto! (2 minutos)

Aguarde o deploy finalizar e acesse sua URL!

---

## 🧪 Testar

1. Abra a URL do Railway
2. Você verá a tela de "Setup Inicial"
3. Cadastre o primeiro admin
4. Faça login
5. Pronto! 🎉

---

## 📚 Documentação Completa

Para mais detalhes, consulte:

- **[DEPLOY_RAILWAY.md](DEPLOY_RAILWAY.md)** - Guia completo e detalhado
- **[CHECKLIST_PRE_DEPLOY.md](CHECKLIST_PRE_DEPLOY.md)** - Checklist de verificação
- **[README.md](README.md)** - Documentação do projeto

---

## 🆘 Problemas?

### Build falha
➡️ Verifique se as variáveis de ambiente estão corretas

### Página em branco
➡️ Abra F12 e veja o console - provavelmente é erro de variável

### Login não funciona
➡️ Confirme que as migrações do Supabase foram executadas

---

## 🔄 Atualizar depois

Para atualizar a aplicação:

```bash
git add .
git commit -m "Descrição da mudança"
git push
```

O Railway faz deploy automático! ✨

---

**Boa sorte! 🚀**
