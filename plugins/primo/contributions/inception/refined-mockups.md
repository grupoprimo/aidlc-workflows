---
target: refined-mockups
plugin: primo
adds:
  scopes:
    - primo-feature
fragments:
  - anchor: before-step:2
    order: 110
---
## fragment: before-step:2
### Step 1a (primo, app): Telas de website e mobile-app
Só para repositório `website` ou `mobile-app`, pelo arquétipo da seção "Grupo
Primo — app (website e mobile-app)" das regras do grupo; com vários
repositórios, vale para cada um que a etapa toca. Nos outros arquétipos, este
passo não se aplica.
- As telas usam o design system que o produto já usa, que o acervo diz pela
  skill `primo-contexto`; componente novo só entra com o motivo.
- Em `mobile-app`, os estados de cada tela incluem sem conexão, permissão negada
  e atualização obrigatória; a diferença entre iOS e Android só aparece quando o
  comportamento muda.
- Login e papéis seguem a skill `primo-auth`, sem fluxo de identidade próprio.
- O campo que captura dado pessoal fica marcado. O que vai para telemetria é
  decisão da Segurança, pela skill `primo-seguranca`.
- Link universal ou deep link pede entitlement, que é path sensível, com
  revisor humano no PR.
