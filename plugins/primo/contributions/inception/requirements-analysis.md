---
target: requirements-analysis
plugin: primo
adds:
  scopes:
    - primo-feature
    - primo-change
fragments:
  - anchor: before-step:6
    order: 110
---
## fragment: before-step:6
### Step 5a (primo, app): Requisitos de website e mobile-app
Só para repositório `website` ou `mobile-app`, pelo arquétipo da seção "Grupo
Primo — app (website e mobile-app)" das regras do grupo; com vários
repositórios, vale para cada um que a etapa toca. Nos outros arquétipos, este
passo não se aplica.
- A análise de completude cobre, como requisito, premissa ou fora de escopo, a
  plataforma e a distribuição (web com ou sem servidor; app com loja,
  distribuição interna de homologação e, no Expo, atualização OTA) e a versão e
  o build que o usuário vê.
- Login e papéis seguem a skill `primo-auth`, sem fluxo de identidade próprio.
- O dado pessoal que o produto quer mandar para telemetria ou analytics é
  decisão da Segurança: registre como decisão aberta, pela skill
  `primo-seguranca`, que guarda o estado dela.
- Observabilidade entra como NFR pela classe de entrega do repositório, com o
  alvo vindo das skills `primo-watch-monitors` e `primo-policy-gate`, e não
  desta etapa.
- Flutter e app nativo não têm arquétipo no kit: registre a falta como
  restrição, sem usar outro arquétipo no lugar.
- Pergunte só o que o repositório e o acervo, pela skill `primo-contexto`, não
  respondem.
