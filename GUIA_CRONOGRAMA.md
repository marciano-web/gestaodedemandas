# Guia do Sistema de Cronograma e Gestão de Tempo

Este guia explica como usar o novo sistema de cronograma com auto-distribuição e timer Pomodoro.

---

## Visão Geral do Sistema

O sistema de cronograma permite:

✅ **Cadastrar demandas** com múltiplos serviços
✅ **Auto-distribuição inteligente** de etapas para colaboradores
✅ **Visualização Gantt** do cronograma
✅ **Timer Pomodoro** para rastrear tempo real
✅ **Recalculo automático** de datas quando houver mudanças

---

## 1. Cadastrar uma Nova Demanda

### Passo a passo:

1. **Acesse:** Menu "Nova Demanda"

2. **Preencha os dados básicos:**
   - Nome da demanda (obrigatório)
   - Descrição
   - Cliente
   - Orçamento
   - Data de início

3. **Adicione serviços:**
   - Selecione um tipo de serviço no dropdown
   - O sistema carrega automaticamente as etapas desse serviço
   - Você pode ajustar o tempo estimado de cada etapa

4. **Adicione quantos serviços precisar:**
   - Pode adicionar múltiplos serviços à mesma demanda
   - Cada serviço mantém suas etapas individuais

5. **Clique em "Criar Demanda":**
   - O sistema automaticamente:
     - Distribui as etapas para os colaboradores disponíveis
     - Calcula as datas de início e fim de cada etapa
     - Cria o cronograma completo
     - Respeita fins de semana (só dias úteis)

---

## 2. Visualizar o Cronograma (Gantt)

### Acesse: Menu "Cronograma"

### O que você verá:

- **Linha do tempo** com todas as demandas
- **Barras coloridas** representando cada etapa:
  - 🟦 **Azul:** Em andamento
  - 🟩 **Verde:** Concluída
  - ⬜ **Cinza:** Pendente

- **Barra interna azul escura:** Mostra o progresso real baseado no timer

### Informações de cada etapa:

- Nome da etapa
- Colaborador atribuído
- Tempo estimado vs tempo real gasto
- Datas de início e fim

---

## 3. Editar Datas no Cronograma

### Como alterar uma data:

1. **Clique no ícone de edição** (lápis) ao lado da etapa

2. **Altere as datas:**
   - Data de início
   - Data de fim

3. **Clique em Salvar**

4. **Recalculo automático:**
   - Todas as etapas subsequentes são recalculadas
   - As datas são ajustadas automaticamente
   - Fim de semana é respeitado

> **Exemplo:** Se você alterar a data final da Etapa 1 para 5 dias depois, todas as etapas seguintes são movidas automaticamente para manter a sequência.

---

## 4. Usar o Timer Pomodoro

### Acesse: Menu "Timer"

### Como funciona:

1. **Selecione uma etapa:**
   - Veja a lista de "Minhas Etapas"
   - Clique na etapa que você vai trabalhar
   - Ela ficará destacada em azul

2. **Inicie o timer:**
   - Clique em "Iniciar" (▶️)
   - O timer começa a contar
   - A etapa é marcada como "Em andamento"

3. **Durante o trabalho:**
   - O timer mostra tempo em formato HH:MM:SS
   - Você pode pausar (⏸️) a qualquer momento
   - Ou parar (⏹️) quando terminar

4. **Ao parar o timer:**
   - O sistema pergunta se você quer marcar como concluída
   - O tempo é salvo automaticamente
   - O tempo real é atualizado na etapa

### Acompanhe seu progresso:

- Barra de progresso mostra % concluído
- Tempo real vs tempo estimado
- Status atualizado em tempo real

---

## 5. Como Funciona a Auto-Distribuição

### O sistema distribui etapas automaticamente baseado em:

1. **Disponibilidade do colaborador:**
   - Verifica a carga horária semanal configurada
   - Calcula horas disponíveis por dia
   - Identifica quem está livre mais cedo

2. **Ordem das etapas:**
   - Etapas são atribuídas em sequência
   - Primeira etapa vai para quem está disponível primeiro
   - Próximas etapas são distribuídas conforme carga

3. **Cálculo de datas:**
   - Baseado no tempo estimado de cada etapa
   - Dividido pela carga horária diária do colaborador
   - Pula fins de semana automaticamente

### Exemplo prático:

**Colaboradores:**
- João: 40h/semana (8h/dia) - livre a partir de 01/12
- Maria: 40h/semana (8h/dia) - livre a partir de 05/12

**Demanda com 3 etapas:**
- Etapa 1: 16 horas → Atribuída a João (01/12 a 02/12)
- Etapa 2: 8 horas → Atribuída a João (03/12)
- Etapa 3: 24 horas → Atribuída a João (04/12 a 06/12)

Se João já tivesse trabalho até 10/12, a Etapa 1 seria atribuída a Maria (05/12).

---

## 6. Configurar Colaboradores

### Para o sistema funcionar corretamente:

1. **Acesse:** Menu "Gerenciar Colaboradores"

2. **Configure a carga horária:**
   - Ao cadastrar/editar um colaborador
   - Defina "Carga Horária Semanal" (ex: 40 horas)
   - Padrão: 40 horas (8h por dia, 5 dias por semana)

3. **Carga horária é usada para:**
   - Calcular disponibilidade
   - Distribuir etapas
   - Estimar datas de conclusão

---

## 7. Diferença entre Tempo Estimado e Tempo Real

### Tempo Estimado:
- Definido ao criar a etapa
- Usado para calcular datas
- Pode ser editado antes de começar

### Tempo Real:
- Contabilizado pelos timers
- Soma de todos os períodos trabalhados
- Atualizado automaticamente

### Visualização:
- **No Cronograma:** Barra azul escura mostra progresso real
- **No Timer:** "3.5h / 8h" (real / estimado)
- **Nas Entregas:** Usa o tempo real para relatórios

---

## 8. Status das Etapas

### Pendente (Cinza):
- Ainda não iniciada
- Sem timer ativo
- Aguardando início

### Em Andamento (Azul):
- Timer foi iniciado pelo menos uma vez
- Pode ter tempo contabilizado
- Aguardando conclusão

### Concluída (Verde):
- Marcada como concluída
- Trabalho finalizado
- Não aparece mais na lista de timers

---

## 9. Fluxo Completo - Exemplo

### Cenário: Criar site para Cliente ABC

**1. Cadastrar Demanda:**
```
Nome: Site Cliente ABC
Cliente: ABC Ltda
Orçamento: R$ 15.000
Data Início: 01/12/2025

Serviços:
- Web Design (3 etapas: Wireframe, Layout, Prototipagem)
- Desenvolvimento Web (2 etapas: Frontend, Backend)
```

**2. Sistema Auto-Distribui:**
```
Etapa 1 - Wireframe → João (01/12 a 02/12, 16h)
Etapa 2 - Layout → Maria (01/12 a 03/12, 24h)
Etapa 3 - Prototipagem → João (03/12 a 04/12, 16h)
Etapa 4 - Frontend → Maria (04/12 a 08/12, 32h)
Etapa 5 - Backend → João (05/12 a 09/12, 40h)
```

**3. Colaboradores Trabalham:**
- João acessa Timer, seleciona "Wireframe"
- Inicia timer, trabalha 2h, pausa
- Retoma, trabalha mais 4h
- Total: 6h no primeiro dia

**4. Acompanhamento:**
- Admin vê no Cronograma: Wireframe 37% concluída (6h / 16h)
- Barra azul mostra progresso visual
- Se atrasar, admin pode ajustar datas (recalculo automático)

**5. Conclusão:**
- João marca Wireframe como concluída
- Tempo real: 18h (vs 16h estimado)
- Próxima etapa (Layout) continua conforme planejado

---

## 10. Dicas e Boas Práticas

### Para Administradores:

✅ **Configure carga horária** correta de cada colaborador
✅ **Cadastre tipos de serviço** com tempos realistas
✅ **Revise o cronograma** regularmente no Gantt
✅ **Ajuste datas** se houver mudanças no projeto
✅ **Acompanhe progresso** via barras de progresso

### Para Colaboradores:

✅ **Use o timer** sempre que trabalhar em uma etapa
✅ **Pause o timer** ao fazer pausas
✅ **Marque como concluída** quando finalizar
✅ **Seja consistente** com os registros de tempo

### Geral:

✅ O sistema **não conta** fins de semana
✅ Datas são **recalculadas automaticamente** quando você edita
✅ Tempo real **sobrescreve** estimativas nos relatórios
✅ **Múltiplos colaboradores** podem ter etapas paralelas

---

## 11. Perguntas Frequentes

### P: Posso alterar o colaborador atribuído a uma etapa?
**R:** Sim! No cronograma, edite a etapa e altere o colaborador. As datas serão recalculadas.

### P: E se um colaborador não conseguir trabalhar no período planejado?
**R:** Basta editar as datas no cronograma. O sistema recalcula tudo automaticamente.

### P: O timer funciona se eu fechar o navegador?
**R:** Não. O timer para se você fechar. Pause antes de fechar para salvar o tempo.

### P: Posso ter múltiplas pessoas trabalhando na mesma demanda?
**R:** Sim! Etapas diferentes podem ser atribuídas a pessoas diferentes, mesmo dentro do mesmo serviço.

### P: O que acontece se eu esquecer de pausar o timer?
**R:** Ao parar o timer, ele salva o tempo até aquele momento. Revise e ajuste o tempo real se necessário.

### P: Posso ver quanto tempo cada pessoa gastou em uma demanda?
**R:** Sim! No cronograma, veja o tempo real de cada etapa. Ou use o Dashboard para relatórios completos.

---

## 12. Solução de Problemas

### Timer não inicia:
- ✓ Verifique se selecionou uma etapa
- ✓ Verifique se não há timer ativo em outra etapa
- ✓ Recarregue a página

### Etapas não aparecem no Timer:
- ✓ Verifique se você é o colaborador atribuído
- ✓ Etapas concluídas não aparecem
- ✓ Verifique o status da etapa

### Cronograma não atualiza:
- ✓ Recarregue a página
- ✓ Verifique se salvou as alterações
- ✓ Confirme se tem permissão (admin)

---

## Resumo

O novo sistema de cronograma transforma o trabalho da equipe:

- **Planejamento automático** economiza tempo
- **Visualização clara** facilita acompanhamento
- **Timer integrado** garante rastreamento preciso
- **Recalculo automático** adapta-se a mudanças
- **Dados reais** melhoram futuras estimativas

Comece cadastrando uma demanda simples para testar o sistema!
