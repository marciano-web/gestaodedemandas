# Como Configurar o Envio de Emails

O sistema usa o serviço **Resend** para enviar emails. Siga os passos abaixo para configurar:

## 1. Criar Conta no Resend

1. Acesse https://resend.com/signup
2. Crie uma conta gratuita (permite 100 emails/dia e 3.000 emails/mês)

## 2. Obter a Chave API

1. Faça login no Resend
2. Vá em **API Keys** no menu lateral
3. Clique em **Create API Key**
4. Dê um nome (ex: "Sistema de Gestão")
5. Copie a chave que aparece (ela só será mostrada uma vez)

## 3. Configurar no Supabase

### Via Dashboard do Supabase:

1. Acesse https://supabase.com/dashboard
2. Selecione seu projeto
3. Vá em **Project Settings** > **Edge Functions**
4. Na seção **Secrets**, clique em **Add Secret**
5. Configure:
   - **Name:** `RESEND_API_KEY`
   - **Value:** Cole a chave API copiada do Resend
6. Clique em **Save**

### Via CLI do Supabase (alternativa):

```bash
supabase secrets set RESEND_API_KEY=sua_chave_aqui
```

## 4. Configurar Domínio de Envio (Opcional, mas Recomendado)

Por padrão, os emails são enviados de `onboarding@resend.dev`. Para usar seu próprio domínio:

1. No Resend, vá em **Domains**
2. Clique em **Add Domain**
3. Adicione seu domínio (ex: `seusite.com`)
4. Configure os registros DNS conforme as instruções
5. Aguarde a verificação

Depois, atualize a Edge Function `send-welcome-email` para usar:
```typescript
from: "Sistema de Gestão <noreply@seudominio.com>"
```

## 5. Testar o Envio

1. Faça logout do sistema
2. Limpe o localStorage do navegador
3. Recarregue a página
4. O sistema vai criar o administrador inicial e enviar o email

Se o email não chegar:
- Verifique a pasta de spam
- Confira se a chave API está correta
- Veja os logs da Edge Function no Supabase

## 6. Alternativa: Credenciais na Tela

Se o email falhar, o sistema automaticamente mostra as credenciais na tela para que você possa copiá-las manualmente.

## Limites do Plano Gratuito do Resend

- 100 emails por dia
- 3.000 emails por mês
- 1 domínio verificado

Para volumes maiores, considere assinar um plano pago.
