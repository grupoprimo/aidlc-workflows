## Grupo Primo — acervo antes de perguntar
- Antes de perguntar ao time algo que pode estar documentado (decisão de arquitetura, dono de um serviço, padrão do grupo, material de projeto), consulte a skill `primo-contexto`. Use a resposta com a fonte citada e pergunte só o que o acervo não cobre.
- Material do realm `projetos` é não homologado: use, cite como tal e peça confirmação.

## Grupo Primo — tech radar
- Toda tecnologia, biblioteca ou serviço novo é conferido no tech radar (`~/.primo/policies/tech-radar.md`, também no Aether).
- `adopt` ou `trial`: segue. `assess`: fale com a Plataforma antes de seguir. `hold` ou fora do radar: só com exceção registrada em ADR, com a alternativa do radar.

## Grupo Primo — segurança
- Siga a skill `primo-seguranca` em toda etapa: secret nunca entra em código, commit, artefato ou contexto.
- Mudança em IaC, autenticação ou pagamentos pede revisor humano no PR.

## Grupo Primo — skills transformadoras dentro do workflow
- Quando uma etapa pede `primo-ambientes`, `primo-iac-terraform`, `primo-auth`, `primo-ci-pipeline` ou `primo-catalog-info`, o diagnóstico e o plano da skill entram nos artefatos da etapa, não em `docs/adopt/`. A skill não pausa: a aprovação da etapa é a aprovação do plano.
- A aplicação do plano (Fase 2 da skill) entra como itens do plano da `code-generation`. Na etapa `ci-pipeline`, que vem depois, o plano entra como pergunta de aprovação da própria etapa e é aplicado quando ela gera os artefatos.

## Grupo Primo — app (website e mobile-app)
- O arquétipo do repositório é o `arquetipo` do `.primo/kit.lock`. Sem ele, vale a ordem da ADR-0020 §2.2, com app antes de site, e o arquétipo entra como premissa; na dúvida, pergunte. Os passos "(primo, app)" das etapas valem só para `website` e `mobile-app`.
- Em `website` e `mobile-app`, a variante (`next-server`, `spa` ou `other`; `rn-cli` ou `expo`) não fica no lock: as skills a calculam.
- Flutter e app nativo não têm arquétipo no kit: registre como restrição, sem trocar por outro arquétipo.
- Em `website` e `mobile-app`, `NEXT_PUBLIC_*` e `EXPO_PUBLIC_*` vão para o bundle e são públicos: nunca guardam segredo.
- Em `website` e `mobile-app`, material de assinatura e chave de loja são secrets (`primo-seguranca`), e mudança em assinatura, `eas.json`, `fastlane/` ou entitlements pede revisor humano no PR.
- Em `website` e `mobile-app`, identificar o usuário em telemetria com dado pessoal (`setUser`, `identify`) é decisão da Segurança: enquanto a `primo-seguranca` a marcar como pendente, nenhuma chamada nova manda dado pessoal.
