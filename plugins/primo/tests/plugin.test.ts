// A suíte do plugin primo: o conteúdo das contribuições e das regras, conferido
// contra as etapas do core do fork e contra o compose de verdade.
//
// Segue o formato da suíte do test-pro: importa tests/harness/ e o dist/ por
// caminho relativo, então só roda dentro deste checkout, depois do
// `bun run check`, que gera o dist/.
//
// Run: bun test plugins/primo/tests/plugin.test.ts

import { NATIVE_FIXTURE_SETUP_TIMEOUT_MS } from "../../../tests/harness/test-budget.ts";
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import type { PluginTestResult } from "../../../dist/claude/.claude/tools/aidlc-plugin-test.ts";
import { harnessByName, type ShippedHarnessName } from "../../../tests/harness/harness-matrix.ts";
import {
  composePluginFixture,
  copyHarnessInstall,
  validatePluginContent,
  walkMarkdownFiles,
} from "../../../tests/harness/plugin-kit.ts";
import { runShippedPluginTest } from "../../../tests/harness/plugin-test-fixtures.ts";
import {
  type AppBlock,
  ancorasQueNaoResolvem,
  blocosDeApp,
  type Contribution,
  lerContribuicao,
  pairFragments,
  paresSemPar,
  skillsDesconhecidas,
} from "./verificadores.ts";

setDefaultTimeout(NATIVE_FIXTURE_SETUP_TIMEOUT_MS);

const HERE = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = join(HERE, "..");
const REPO_ROOT = join(PLUGIN_ROOT, "..", "..");
const CONTRIBUTIONS = join(PLUGIN_ROOT, "contributions");
const CORE_STAGES = join(REPO_ROOT, "core", "aidlc-common", "stages");

// Os harnesses que o primo workflow add aidlc do kit instala: `harness.claude`,
// de dist/claude, e `harness.kiro`, de dist/kiro-ide, no workflows/aidlc/manifest.json
// do kit 01d4481. Um harness a mais no kit ganha o seu caso no T10 e no T11.
const HARNESSES: readonly ShippedHarnessName[] = ["claude", "kiro-ide"];

// Os quatro blocos de grupo que já estão nos installs dos squads. A U37 acrescenta
// os blocos de app ao lado deles, sem mudar o texto (NFR11.2).
const GROUP_BLOCKS = [
  { file: "construction/code-generation.md", anchor: "before-step:2" },
  { file: "construction/build-and-test.md", anchor: "before-step:8" },
  { file: "construction/ci-pipeline.md", anchor: "before-step:2" },
  { file: "operation/observability-setup.md", anchor: "before-step:2" },
] as const;

// O sha256 do texto de cada bloco de grupo (o bloco de order 100 da âncora, como
// lerContribuicao e pairFragments o extraem), calculado na base 25af73deb
// (v2.11.4-primo.4), antes da mudança. Um bloco de grupo só muda de propósito, e
// o hash muda no mesmo commit, com o motivo.
const HASHES_DOS_BLOCOS_DE_GRUPO: Readonly<Record<string, string>> = {
  "construction/code-generation.md before-step:2": "6227aab17d5564fe73b2c9f31c9e30156d55b06b2b14f308cc61ee27a92152e4",
  "construction/build-and-test.md before-step:8": "c39c8142f305f3ed8a6b4b197e87e9bad4d004aa480988fef62645d5a37f2b5c",
  "construction/ci-pipeline.md before-step:2": "0906875c12e6887f4c8a0151b233ff413d3215465f2c0d139757daccfcd9a5a9",
  "operation/observability-setup.md before-step:2": "6e6ce3c7d119df02196879aa4d5df7934057a57f7578b2658508a3b595ec01ed",
};

// O sha256 das quatro seções de regras de grupo (o memory/rules.md inteiro, sem
// espaço nas pontas), calculado na base 25af73deb. A seção de app entra depois
// delas, e elas não mudam (BR5.1).
const GROUP_RULES_HASH = "fbaf1592bd4c8713b2fe2b40aa0c7fbc99a12b2fc99507decfc249bc12d4b2af";

const APP_RULES_HEADING = "## Grupo Primo — app (website e mobile-app)";

// Os blocos de app, pela tabela da Functional Design: a âncora (BR1.3), o passo e
// o título (BR1.4) e as skills que cada um cita (BR4.4).
const APP_BLOCKS = [
  {
    file: "inception/requirements-analysis.md",
    anchor: "before-step:6",
    step: "5a",
    title: "Requisitos de website e mobile-app",
    skills: ["primo-contexto", "primo-auth", "primo-seguranca"],
  },
  {
    file: "inception/refined-mockups.md",
    anchor: "before-step:2",
    step: "1a",
    title: "Telas de website e mobile-app",
    skills: ["primo-contexto", "primo-auth", "primo-seguranca"],
  },
  {
    file: "construction/code-generation.md",
    anchor: "before-step:2",
    step: "1b",
    title: "Plano de código em website e mobile-app",
    skills: ["primo-auth", "primo-seguranca", "primo-policy-gate"],
  },
  {
    file: "construction/build-and-test.md",
    anchor: "before-step:3",
    step: "2a",
    title: "Build de website e mobile-app",
    skills: ["primo-ci-pipeline"],
  },
  {
    file: "construction/build-and-test.md",
    anchor: "before-step:8",
    step: "7b",
    title: "Policy gate por classe de entrega",
    skills: ["primo-policy-gate"],
  },
  {
    file: "construction/ci-pipeline.md",
    anchor: "before-step:2",
    step: "1b",
    title: "Esteira de website e mobile-app",
    skills: ["primo-ci-pipeline", "primo-seguranca", "primo-catalog-info"],
  },
  {
    file: "operation/observability-setup.md",
    anchor: "before-step:2",
    step: "1b",
    title: "Observabilidade de website e mobile-app",
    skills: ["primo-watch-monitors", "primo-policy-gate", "primo-seguranca"],
  },
] as const;

// Os blocos de app que repetem a regra de dado pessoal em telemetria (NFR12.3).
const PERSONAL_DATA_IN_TELEMETRY: readonly string[] = ["construction/code-generation.md", "operation/observability-setup.md"];

// As decisões de outros donos que o plugin não pode dar como tomadas (NFR12.2).
const DECISION_IDS = /\b(?:G1-SEG|SEG-PUB|SEG-CRED|G[1-7]|S[1-6]|L[1-3])\b/g;
const DECISION_STATE = /aprovad|aceit|decidid/i;

// As skills do kit, copiadas na ordem do skills/CATALOG.md do kit 01d4481, porque
// o kit não está neste checkout. Uma skill nova citada pelo plugin entra aqui, e
// a U38 confere a lista de novo contra o catálogo quando pina a tag.
const SKILLS_DO_KIT: readonly string[] = [
  "primo",
  "primo-adr",
  "primo-ambientes",
  "primo-arquitetura",
  "primo-auth",
  "primo-bcp",
  "primo-catalog-info",
  "primo-ci-pipeline",
  "primo-contexto",
  "primo-curadoria",
  "primo-dado",
  "primo-guardiao",
  "primo-guardiao-cliente",
  "primo-iac-terraform",
  "primo-intake",
  "primo-mapa",
  "primo-metrica",
  "primo-papel",
  "primo-playbook",
  "primo-policy-gate",
  "primo-politica",
  "primo-postmortem",
  "primo-pr-review",
  "primo-processo",
  "primo-proposta",
  "primo-referencia",
  "primo-runbook",
  "primo-sandeco-loop",
  "primo-sdd",
  "primo-seguranca",
  "primo-skill-creator",
  "primo-sre-assessment",
  "primo-viabilidade-integracao",
  "primo-vulnerabilidades",
  "primo-watch-monitors",
];

// Cada contribuição e cada etapa do core é lida uma vez: os testes só leem, e o
// T13 altera cópias da string em memória.
const cache = new Map<string, string>();

function readOnce(path: string): string {
  const cached = cache.get(path);
  if (cached !== undefined) return cached;
  const text = readFileSync(path, "utf-8");
  cache.set(path, text);
  return text;
}

function readContribution(file: string): string {
  return readOnce(join(CONTRIBUTIONS, file));
}

function readCoreStage(target: string): string {
  const file = walkMarkdownFiles(CORE_STAGES).find((path) => basename(path) === `${target}.md`);
  if (!file) throw new Error(`a etapa ${target} não existe em ${CORE_STAGES}`);
  return readOnce(file);
}

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

// Todo texto que o plugin manda para um install: contribuições, regras, escopos e
// sensores. A pasta tests/ não vai.
function pluginTexts(): Array<{ file: string; text: string }> {
  return walkMarkdownFiles(PLUGIN_ROOT)
    .map((path) => relative(PLUGIN_ROOT, path))
    .filter((file) => !file.startsWith("tests"))
    .map((file) => ({ file, text: readOnce(join(PLUGIN_ROOT, file)) }));
}

const CONTRIBUTION_FILES = walkMarkdownFiles(CONTRIBUTIONS).map((path) => relative(CONTRIBUTIONS, path));

function appBlocks(file: string): AppBlock[] {
  return blocosDeApp(lerContribuicao(readContribution(file)));
}

function appBlock(file: string, anchor: string): AppBlock | undefined {
  return appBlocks(file).find((block) => block.anchor === anchor && block.order === 110);
}

function stepOf(anchor: string): number {
  return Number(anchor.slice("before-step:".length));
}

// BR1.4: o número é o do passo anterior à âncora, e a letra é a seguinte à do
// bloco de grupo da mesma âncora, ou `a` quando não há bloco de grupo.
function expectedStep(contribution: Contribution, anchor: string): string {
  const group = pairFragments(contribution).find((paired) => paired.anchor === anchor && paired.order === 100);
  const letter = group?.text.match(/^### Step \d+([a-z]) \(primo\):/)?.[1];
  return `${stepOf(anchor) - 1}${letter ? String.fromCharCode(letter.charCodeAt(0) + 1) : "a"}`;
}

// A guarda é o primeiro parágrafo depois do título, antes da lista do passo.
function guardOf(text: string): string {
  const lines = text.split("\n").slice(1);
  const end = lines.findIndex((line) => line.trim() === "" || line.startsWith("- "));
  return (end === -1 ? lines : lines.slice(0, end)).join(" ");
}

// Os itens de lista de um bloco, cada um numa linha só, com as continuações juntas.
function listItems(text: string): string[] {
  const items: string[] = [];
  for (const line of text.split("\n")) {
    if (line.startsWith("- ")) items.push(line.slice(2));
    else if (items.length > 0 && /^\s+\S/.test(line)) items[items.length - 1] += ` ${line.trim()}`;
  }
  return items;
}

// Uma frase de estado de decisão (aprovada, aceita, decidida) perto do id de uma
// decisão de outro dono.
function decisionStates(text: string): string[] {
  const flat = text.replace(/\s+/g, " ");
  return [...flat.matchAll(DECISION_IDS)]
    .filter((id) => {
      const at = id.index ?? 0;
      return DECISION_STATE.test(flat.slice(Math.max(0, at - 80), at + id[0].length + 80));
    })
    .map((id) => id[0]);
}

function headingHoldsStep(line: string, step: number): boolean {
  const heading = line.match(/^### Step (\d+)(?:-(\d+))?\b/);
  if (!heading) return false;
  const from = Number(heading[1]);
  const to = heading[2] ? Number(heading[2]) : from;
  return step >= from && step <= to;
}

// No texto composto de uma etapa, o bloco de app vem logo antes do passo do core
// da âncora e, quando há bloco de grupo na mesma âncora, logo depois dele.
function appBlockPlacement(composed: string, { anchor, step, title }: (typeof APP_BLOCKS)[number]): string[] {
  const headings = [...composed.matchAll(/^### Step .*$/gm)].map((heading) => heading[0]);
  const at = headings.indexOf(`### Step ${step} (primo, app): ${title}`);
  if (at === -1) return [`${anchor}: sem o bloco de app ${step}`];
  const findings: string[] = [];
  const next = headings[at + 1] ?? "";
  if (!headingHoldsStep(next, stepOf(anchor))) {
    findings.push(`${anchor}: depois do bloco de app vem "${next}", e não o Step ${stepOf(anchor)} do core`);
  }
  if (!step.endsWith("a")) {
    const group = `### Step ${step.slice(0, -1)}${String.fromCharCode(step.charCodeAt(step.length - 1) - 1)} (primo):`;
    const previous = headings[at - 1] ?? "";
    if (!previous.startsWith(group)) findings.push(`${anchor}: antes do bloco de app vem "${previous}", e não o bloco de grupo`);
  }
  return findings;
}

describe("T0 — blocos de grupo sem mudança (NFR11.2)", () => {
  test("T0: o sha256 de cada bloco de grupo (order 100) é o da linha de base", () => {
    const keys = GROUP_BLOCKS.map(({ file, anchor }) => `${file} ${anchor}`);
    expect(Object.keys(HASHES_DOS_BLOCOS_DE_GRUPO).sort()).toEqual([...keys].sort());
    for (const { file, anchor } of GROUP_BLOCKS) {
      const key = `${file} ${anchor}`;
      const block = pairFragments(lerContribuicao(readContribution(file))).find(
        (paired) => paired.anchor === anchor && paired.order === 100,
      );
      expect(block, `${key}: sem bloco de order 100`).toBeDefined();
      expect(sha256(block?.text ?? ""), key).toBe(HASHES_DOS_BLOCOS_DE_GRUPO[key] ?? "");
    }
  });
});

// Cópias alteradas em memória: nada é escrito no plugin (D3).
describe("T13 — os verificadores acusam o erro (BR6.7, NFR13.3)", () => {
  test("T13a: a âncora before-step:99 na ci-pipeline não resolve", () => {
    const text = readContribution("construction/ci-pipeline.md")
      .replace("anchor: before-step:2", "anchor: before-step:99")
      .replace("## fragment: before-step:2", "## fragment: before-step:99");
    expect(ancorasQueNaoResolvem(lerContribuicao(text), readCoreStage("ci-pipeline"))).toEqual(["before-step:99"]);
  });

  test("T13b: um bloco sem entrada na code-generation é acusado", () => {
    const text = `${readContribution("construction/code-generation.md")}\n## fragment: before-step:5\n### Step 4a (primo): Bloco sem entrada\n- Texto de teste.\n`;
    expect(paresSemPar(lerContribuicao(text))).toEqual(["bloco sem entrada: before-step:5"]);
  });

  test("T13c: uma skill fora do kit é acusada", () => {
    const text = `${readContribution("construction/code-generation.md")}\nSiga também a skill \`primo-inexistente\`.\n`;
    expect(skillsDesconhecidas(text, SKILLS_DO_KIT)).toEqual(["primo-inexistente"]);
  });
});

describe("caracterização — o plugin de hoje (BR6.2)", () => {
  test("T1: o validador de conteúdo do fork não acha nada (BR6.3, BR5.3)", () => {
    expect(validatePluginContent(PLUGIN_ROOT)).toEqual([]);
  });

  test("T2: toda entrada de fragments tem o seu bloco, e o par (anchor, order) é único (BR1.2, BR1.5)", () => {
    expect(CONTRIBUTION_FILES.length).toBeGreaterThan(0);
    const findings = CONTRIBUTION_FILES.flatMap((file) =>
      paresSemPar(lerContribuicao(readContribution(file))).map((finding) => `${file}: ${finding}`),
    );
    expect(findings).toEqual([]);
  });

  test("T3: toda âncora resolve na etapa do core, antes do Completion Handoff (BR1.3)", () => {
    const findings: string[] = [];
    let withFragments = 0;
    for (const file of CONTRIBUTION_FILES) {
      const contribution = lerContribuicao(readContribution(file));
      if (contribution.entries.length === 0) continue;
      withFragments += 1;
      for (const anchor of ancorasQueNaoResolvem(contribution, readCoreStage(contribution.target))) {
        findings.push(`${file}: ${anchor}`);
      }
    }
    expect(withFragments).toBeGreaterThan(0);
    expect(findings).toEqual([]);
  });

  test("T7: toda skill citada pelo plugin está no kit (BR4.4)", () => {
    const findings = [
      ...CONTRIBUTION_FILES.map((file) => ({ file: join("contributions", file), text: readContribution(file) })),
      { file: "memory/rules.md", text: readOnce(join(PLUGIN_ROOT, "memory", "rules.md")) },
    ].flatMap(({ file, text }) => skillsDesconhecidas(text, SKILLS_DO_KIT).map((name) => `${file}: ${name}`));
    expect(findings).toEqual([]);
  });

  // O plugin cita a skill pelo nome e pelo tema; quem abre o arquivo certo é a
  // skill. Caminho de harness só pelo {{HARNESS_DIR}}, que o build troca por harness.
  test("T8: nenhum texto cita arquivo de dentro de skill nem pasta literal de harness (BR4.1, BR4.5)", () => {
    const forbidden = /(?<![\w-])(?:references|assets|evals)\/|(?<![\w}])\.(?:claude|kiro|codex|cursor|opencode)\/|\.github\/copilot/g;
    const texts = pluginTexts();
    expect(texts.length).toBeGreaterThan(0);
    const findings = texts.flatMap(({ file, text }) => [...text.matchAll(forbidden)].map((match) => `${file}: ${match[0]}`));
    expect(findings).toEqual([]);
  });
});

describe("T10 — o aidlc plugin test compõe o plugin sem drop (BR6.5, D4)", () => {
  let scratch = "";

  beforeAll(() => {
    scratch = mkdtempSync(join(tmpdir(), "aidlc-primo-plugin-test-"));
  });

  afterAll(() => {
    if (scratch) rmSync(scratch, { recursive: true, force: true });
  });

  for (const harness of HARNESSES) {
    test(`T10 (${harness}): sai com 0, sem drop, com o grafo bom e o segundo compose sem mudança`, () => {
      const install = copyHarnessInstall(harness, join(scratch, harness));
      const tools = join(install, harnessByName(harness).manifest.harnessDir, "tools");
      const run = runShippedPluginTest(tools, [PLUGIN_ROOT, "--install", install, "--harness", harness, "--json"], REPO_ROOT);
      expect(run.status, `${run.stdout}${run.stderr}`).toBe(0);
      const result = JSON.parse(run.stdout) as PluginTestResult;
      expect(result.drops).toEqual([]);
      expect(result.graph.compiled).toBe(true);
      expect(result.graph.missingStages).toEqual([]);
      expect(result.graph.missingScopes).toEqual([]);
      expect(result.idempotent).toBe(true);
    });
  }
});

describe("conteúdo de app (FR13.1)", () => {
  test("T4: as seis etapas têm o bloco (primo, app), com order 110, na âncora e no passo da tabela (BR1.1 a BR1.4)", () => {
    const files = [...new Set(APP_BLOCKS.map(({ file }) => file))];
    expect(files).toHaveLength(6);
    for (const file of files) {
      const contribution = lerContribuicao(readContribution(file));
      const found = blocosDeApp(contribution).map(({ anchor, order, step, title }) => ({ anchor, order, step, title }));
      const expected = APP_BLOCKS.filter((block) => block.file === file).map(({ anchor, step, title }) => ({
        anchor,
        order: 110,
        step,
        title,
      }));
      expect(found, file).toEqual(expected);
      for (const { anchor, step } of expected) expect(expectedStep(contribution, anchor), `${file} ${anchor}`).toBe(step);
    }
  });

  test("T5: todo bloco de app abre com a guarda de website e mobile-app (BR2.1)", () => {
    const blocks = CONTRIBUTION_FILES.flatMap((file) => appBlocks(file).map((block) => ({ file, block })));
    expect(blocks).toHaveLength(APP_BLOCKS.length);
    const findings: string[] = [];
    for (const { file, block } of blocks) {
      const guard = guardOf(block.text);
      for (const part of ["`website`", "`mobile-app`", "Grupo Primo — app", "não se aplica"]) {
        if (!guard.includes(part)) findings.push(`${file} ${block.anchor}: a guarda não tem ${part}`);
      }
    }
    expect(findings).toEqual([]);
  });

  test("T6: cada bloco de app cita as skills da sua etapa (BR4.4, NFR12.3)", () => {
    const findings: string[] = [];
    for (const { file, anchor, skills } of APP_BLOCKS) {
      const block = appBlock(file, anchor);
      if (!block) {
        findings.push(`${file} ${anchor}: sem bloco de app`);
        continue;
      }
      for (const skill of skills) {
        if (!block.text.includes(`\`${skill}\``)) findings.push(`${file} ${anchor}: não cita ${skill}`);
      }
      const personalData = listItems(block.text).some((item) =>
        ["`primo-seguranca`", "dado pessoal", "telemetria", "pendente"].every((part) => item.includes(part)),
      );
      if (PERSONAL_DATA_IN_TELEMETRY.includes(file) && !personalData) {
        findings.push(`${file} ${anchor}: nenhum item manda seguir a primo-seguranca para dado pessoal em telemetria`);
      }
    }
    expect(findings).toEqual([]);
  });

  test("T9: a seção de app das regras é a última, com os seis itens da BR5.2, e nada dá decisão de outro dono como tomada (BR5.1, BR5.2, BR4.2)", () => {
    const rules = readOnce(join(PLUGIN_ROOT, "memory", "rules.md")).replace(/\r\n/g, "\n");
    const start = rules.indexOf(`\n${APP_RULES_HEADING}\n`);
    expect(start, "sem a seção de app").toBeGreaterThan(-1);
    expect(sha256(rules.slice(0, start).trim()), "as quatro seções de grupo mudaram").toBe(GROUP_RULES_HASH);
    const section = rules.slice(start + 1);
    expect(section.match(/^## /gm) ?? [], "há seção depois da de app").toHaveLength(1);
    const lines = section.split("\n").slice(1).filter((line) => line.trim() !== "");
    expect(lines.filter((line) => line.startsWith("- ")), "a seção não tem seis itens de uma linha").toEqual(lines);
    expect(lines).toHaveLength(6);
    for (const token of ["arquetipo", ".primo/kit.lock", "Flutter", "NEXT_PUBLIC_*", "EXPO_PUBLIC_*", "revisor humano", "primo-seguranca"]) {
      expect(section, `a seção de app não tem ${token}`).toContain(token);
    }
    const texts = [section, ...CONTRIBUTION_FILES.flatMap((file) => appBlocks(file).map((block) => block.text))];
    expect(texts.flatMap(decisionStates)).toEqual([]);
  });

  test("T12: a nfr-design segue a primo-auth, sem nomear o IdP legado nem as configs de import (BR1.8, NFR12.4)", () => {
    const block = pairFragments(lerContribuicao(readContribution("construction/nfr-design.md"))).find(
      (paired) => paired.anchor === "in:Constraints" && paired.order === 100,
    );
    expect(block, "sem o bloco in:Constraints de order 100").toBeDefined();
    const text = block?.text ?? "";
    expect(text).toContain("`primo-auth`");
    expect(text).not.toMatch(/keycloak/i);
    expect(text).not.toMatch(/configs? de import/i);
  });
});

describe("T11 — o install composto tem os blocos de app no lugar (BR1.2, BR1.3, BR6.5)", () => {
  let scratch = "";

  beforeAll(() => {
    scratch = mkdtempSync(join(tmpdir(), "aidlc-primo-compose-"));
  });

  afterAll(() => {
    if (scratch) rmSync(scratch, { recursive: true, force: true });
  });

  for (const harness of HARNESSES) {
    test(`T11 (${harness}): todo passo do primo antes do Completion Handoff, e o de app logo depois do de grupo`, () => {
      const fixture = composePluginFixture({ plugin: "primo", harness, projectDir: join(scratch, harness, "project") });
      expect(fixture.dropLogs).toBe("");
      const stagesDir = join(fixture.projectDir, harnessByName(harness).manifest.harnessDir, "aidlc-common", "stages");
      const stages = walkMarkdownFiles(stagesDir).map((path) => ({
        path,
        text: readFileSync(path, "utf-8").replace(/\r\n/g, "\n"),
      }));

      const late: string[] = [];
      for (const { path, text } of stages) {
        const handoff = text.search(/^### Step \d+: Completion Handoff\b/m);
        for (const step of text.matchAll(/^### Step[^\n]*\(primo[^)]*\):[^\n]*$/gm)) {
          if (handoff === -1 || (step.index ?? 0) > handoff) late.push(`${relative(stagesDir, path)}: ${step[0]}`);
        }
      }
      expect(late).toEqual([]);

      const findings = APP_BLOCKS.flatMap((block) => {
        const composed = stages.find(({ path }) => basename(path) === basename(block.file))?.text ?? "";
        return appBlockPlacement(composed, block).map((finding) => `${block.file}: ${finding}`);
      });
      expect(findings).toEqual([]);
    });
  }
});
