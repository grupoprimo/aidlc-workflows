---
target: code-generation
plugin: primo
adds:
  scopes:
    - primo-feature
    - primo-change
fragments:
  - anchor: before-step:2
    order: 100
  - anchor: before-step:2
    order: 110
---
## fragment: before-step:2
### Step 1a (primo): O que entra no plano
- Em repo do scaffold, módulo, use-case e apresentação novos saem dos
  geradores Plop (skill `primo-arquitetura`), não de arquivo escrito à mão.
- Se `infrastructure-design` ou `nfr-design` aprovaram plano de
  `primo-iac-terraform` ou `primo-auth`, a aplicação desse plano entra como
  itens deste plano.
- Dependência nova passa pelo tech radar antes de entrar no plano.
## fragment: before-step:2
### Step 1b (primo, app): Plano de código em website e mobile-app
Só para repositório `website` ou `mobile-app`, pelo arquétipo da seção "Grupo
Primo — app (website e mobile-app)" das regras do grupo; com vários
repositórios, vale para cada um que a etapa toca. Nos outros arquétipos, este
passo não se aplica.
- Login e papéis saem da skill `primo-auth`, no front do Next e no app Expo.
- Itens em assinatura, `eas.json`, `fastlane/`, entitlements e configuração de
  assinatura do Gradle ou do Xcode são path sensível, com revisor humano no PR,
  pela skill `primo-seguranca`. Material de assinatura e chave de loja ficam
  fora do plano, do código e do contexto.
- Nenhum segredo em `NEXT_PUBLIC_*` nem em `EXPO_PUBLIC_*`: os dois vão para o
  bundle.
- Log no navegador e no app sem logger de backend; o que o checker espera de
  cada classe de entrega vem da skill `primo-policy-gate`.
- Nenhuma chamada nova manda dado pessoal para telemetria (`setUser`,
  `identify`) enquanto a skill `primo-seguranca` marcar essa decisão como
  pendente.
- O `## Testing Contract` do plano traz os comandos do repositório para os
  testes e o build, porque o gate local de app só roda lint e typecheck.
