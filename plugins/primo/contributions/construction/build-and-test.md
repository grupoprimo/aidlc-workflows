---
target: build-and-test
plugin: primo
adds:
  sensors:
    - primo-policy-gate
  scopes:
    - primo-feature
    - primo-change
fragments:
  - anchor: before-step:8
    order: 100
  - anchor: before-step:3
    order: 110
  - anchor: before-step:8
    order: 110
---
## fragment: before-step:8
### Step 7a (primo): Policy gate
Antes de escrever o resumo, rode a Fase 1 da skill `primo-policy-gate` (Steps
1 a 3: o checker fica em `.primo-central/`) e registre no resumo os FAIL e WARN
por regra. O sensor `primo-policy-gate` roda o mesmo checker quando o resumo é
gravado.
## fragment: before-step:3
### Step 2a (primo, app): Build de website e mobile-app
Só para repositório `website` ou `mobile-app`, pelo arquétipo da seção "Grupo
Primo — app (website e mobile-app)" das regras do grupo; com vários
repositórios, vale para cada um que a etapa toca. Nos outros arquétipos, este
passo não se aplica.
- As instruções de build usam o gerenciador do `packageManager` do
  `package.json` e, sem ele, o do lockfile versionado, sempre na forma
  `<pm> run <script>`: no Yarn 1, `yarn check` é comando do próprio Yarn e
  encobre o script `check`.
- O build de `website` é o do repositório; no Next, `next build` com as envs
  públicas preenchidas com placeholder.
- O build de `mobile-app` é o bundle JS: `expo export` com config do Expo e
  `react-native bundle` nos outros, o mesmo que o PR da esteira da skill
  `primo-ci-pipeline` roda.
- Build nativo assinado e envio à loja são da esteira, com os segredos nos
  environments: a etapa não assina e não pede chave real.
## fragment: before-step:8
### Step 7b (primo, app): Policy gate por classe de entrega
Só para repositório `website` ou `mobile-app`, pelo arquétipo da seção "Grupo
Primo — app (website e mobile-app)" das regras do grupo; com vários
repositórios, vale para cada um que a etapa toca. Nos outros arquétipos, este
passo não se aplica.
- Ao lado dos FAIL e WARN por regra do Step 7a, o resumo traz a classe de
  entrega que a skill `primo-policy-gate` calculou (app, Next servidor, SPA ou
  backend) e, quando ela diverge dos achados, o `source-root` que a skill
  apontar.
- Cada WARN fica listado, e nenhum WARN reprova a etapa: o sensor do plugin só
  avisa.
