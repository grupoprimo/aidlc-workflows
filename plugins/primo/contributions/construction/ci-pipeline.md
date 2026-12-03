---
target: ci-pipeline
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
### Step 1a (primo): Esteira padrão
A esteira é a padrão do grupo: use a skill `primo-ci-pipeline` (workflows
caller dos reusables de `grupoprimo/platform-shared-workflows`). O plano da
skill entra como pergunta de aprovação no Step 2 e os workflows são escritos no
Step 4, depois da resposta. Componente novo também precisa do
`catalog-info.yaml` pela skill `primo-catalog-info`, do mesmo jeito.
## fragment: before-step:2
### Step 1b (primo, app): Esteira de website e mobile-app
Só para repositório `website` ou `mobile-app`, pelo arquétipo da seção "Grupo
Primo — app (website e mobile-app)" das regras do grupo; com vários
repositórios, vale para cada um que a etapa toca. Nos outros arquétipos, este
passo não se aplica.
- A skill `primo-ci-pipeline` escolhe os callers pela tabela de variantes dela:
  o Next com servidor em ECS usa a variante `website-next-ecs`.
- Se a tabela não cobre a variante do repositório, ou o Next roda fora do ECS,
  a pergunta do Step 2 diz isso, a etapa registra a pendência, e a esteira que
  o repositório já tem não muda.
- Segredos de assinatura e chaves de loja ficam só nos environments do GitHub.
  Quais são e com que papel é decisão da Segurança: siga a skill
  `primo-seguranca`, que guarda o estado dessa decisão, e registre o que
  estiver aberto como decisão aberta, com o dono que ela indicar.
- O `catalog-info.yaml` de app tem o `spec.type` igual ao arquétipo, pela skill
  `primo-catalog-info`.
