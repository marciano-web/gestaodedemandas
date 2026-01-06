# Sistema de Notificações e Pausas Automáticas do Pomodoro

## Como Funciona

O sistema agora está configurado para **pausar automaticamente** quando uma fase termina e **exigir** que o usuário clique em PLAY manualmente para iniciar a próxima fase.

### Fluxo de Trabalho

#### 1. Durante o Tempo de Trabalho
- O timer roda contando o tempo de trabalho (ex: 25 minutos)
- Quando termina:
  - ⏸️ **Timer PAUSA automaticamente**
  - 🔔 **Notificação push aparece** com mensagem: "Hora da Pausa!"
  - 🔊 **Som de alarme toca** (3 beeps)
  - O usuário deve **clicar em PLAY** para iniciar a pausa

#### 2. Durante a Pausa
- O timer roda contando o tempo de pausa (ex: 5 minutos)
- Quando termina:
  - ⏸️ **Timer PAUSA automaticamente**
  - 🔔 **Notificação push aparece** com mensagem: "Pausa Finalizada!"
  - 🔊 **Som de alarme toca** (3 beeps)
  - O usuário deve **clicar em PLAY** para iniciar o próximo ciclo de trabalho

#### 3. Pausa Longa
- Após completar os ciclos configurados (ex: 4 pomodoros):
  - ⏸️ **Timer PAUSA automaticamente**
  - 🔔 **Notificação push aparece** com mensagem: "Hora da Pausa Longa!"
  - 🔊 **Som de alarme toca** (3 beeps)
  - O usuário deve **clicar em PLAY** para iniciar a pausa longa

### Notificações Push

As notificações aparecem como **notificações do navegador** (push notifications) que:
- Aparecem mesmo se você estiver em outra aba
- Mostram informações completas:
  - Qual fase terminou
  - Quantos minutos você tem na próxima fase
  - Em qual etapa você está trabalhando
  - Quantos pomodoros completou
- Incluem som de alarme automático
- Ficam visíveis por 15 segundos
- São clicáveis para focar na janela do sistema

### Permissão de Notificações

Na primeira vez que usar o sistema, o navegador pedirá permissão para mostrar notificações:
1. Clique em "Permitir" quando solicitado
2. As notificações funcionarão a partir desse momento
3. O som de alarme toca independente da permissão

### Som de Alarme

O alarme:
- Toca automaticamente quando uma fase termina
- São 3 beeps distintos e audíveis
- Frequências alternadas (800Hz e 1000Hz)
- Volume configurado para ser bem audível
- Funciona mesmo se as notificações estiverem bloqueadas

## Vantagens do Sistema

1. **Controle Total**: Você decide quando iniciar cada fase
2. **Sem Surpresas**: Timer nunca continua automaticamente
3. **Alertas Claros**: Notificações push visíveis + som de alarme
4. **Flexibilidade**: Pode fazer uma pausa mais longa se precisar
5. **Trabalho em Background**: Notificações aparecem mesmo em outras abas

## Configurações

Você pode personalizar:
- Duração do tempo de trabalho (padrão: 25 min)
- Duração da pausa curta (padrão: 5 min)
- Duração da pausa longa (padrão: 15 min)
- Ciclos antes da pausa longa (padrão: 4)

Acesse **"Configurações do Pomodoro"** no menu lateral para ajustar.
