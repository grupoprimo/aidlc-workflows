---
target: observability-setup
plugin: primo
adds:
  scopes:
    - primo-feature
fragments:
  - anchor: before-step:2
    order: 100
  - anchor: before-step:2
    order: 110
---
## fragment: before-step:2
### Step 1a (primo): Observabilidade no padrão do grupo
- Serviço que já roda: comece pela skill `primo-sre-assessment` (AS-IS × TO-BE
  pelo Datadog).
- Monitores e Synthetic saem da skill `primo-watch-monitors`, que escreve
  `.datadog/`; quem aplica no Datadog é a esteira.
- Confira o piso do PRIMO-WATCH com `primo-policy-gate`.
## fragment: before-step:2
### Step 1b (primo, app): Observabilidade de website e mobile-app
Só para repositório `website` ou `mobile-app`, pelo arquétipo da seção "Grupo
Primo — app (website e mobile-app)" das regras do grupo; com vários
repositórios, vale para cada um que a etapa toca. Nos outros arquétipos, este
passo não se aplica.
- As skills `primo-watch-monitors` e `primo-policy-gate` tratam cada classe de
  entrega (app, Next servidor, SPA) do seu jeito: siga a classe que elas
  calcularem, sem levar para o app o que vale para backend.
- Declare o `runtime` só quando o padrão pela stack não serve, e monitor
  customizado só com métrica real.
- O que a skill marcar como decisão aberta entra como decisão aberta desta
  etapa, com o dono que ela indicar.
- Dado pessoal em telemetria (RUM, crash reporting e analytics) segue a skill
  `primo-seguranca`: enquanto ela marcar essa decisão como pendente, nenhuma
  chamada nova manda dado pessoal (`setUser`, `identify`).
