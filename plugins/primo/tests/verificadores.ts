// Verificadores da suíte do plugin primo: funções puras sobre o texto de uma
// contribuição e de uma etapa do core. Nenhuma lê nem escreve disco, então o
// T13 as exercita com cópias alteradas em memória, sem tocar o plugin (D3).
//
// A leitura de uma contribuição e a regra de âncora copiam as do compose do
// engine (`locateAnchor` e o pareamento de `fragments` em
// scripts/plugin-hooks-template/compose.ts). A cópia existe para o teste
// apontar o erro no arquivo do plugin, sem compor um install; o T11 confere a
// cópia contra o compose de verdade, e uma mudança no compose aparece lá.

export interface FragmentEntry {
  anchor: string;
  order: number;
}

export interface FragmentBlock {
  anchor: string;
  text: string;
}

export interface Contribution {
  target: string;
  entries: FragmentEntry[];
  blocks: FragmentBlock[];
}

export interface PairedFragment {
  anchor: string;
  order: number;
  text: string;
}

export interface AppBlock extends PairedFragment {
  step: string;
  title: string;
}

const FRONTMATTER = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/;
const APP_TITLE = /^### Step (\d+[a-z]) \(primo, app\): (.+)$/;
// Os escopos do plugin têm nome de skill, mas não são skill do kit.
const PLUGIN_SCOPES = new Set(["primo-feature", "primo-change"]);

// O frontmatter com as entradas de `fragments`, na ordem em que aparecem, e os
// blocos `## fragment: <anchor>` do corpo, na ordem do corpo.
export function lerContribuicao(text: string): Contribution {
  const parts = text.replace(/\r\n/g, "\n").match(FRONTMATTER);
  const frontmatter = parts?.[1] ?? "";
  const list = frontmatter.match(/^fragments:\n([\s\S]*?)(?=^\S|$(?![\s\S]))/m)?.[1] ?? "";
  return {
    target: frontmatter.match(/^target:\s*(\S+)\s*$/m)?.[1] ?? "",
    entries: [...list.matchAll(/-\s*anchor:\s*(\S+)\s*\n\s*order:\s*(\d+)/g)].map((entry) => ({
      anchor: entry[1] ?? "",
      order: Number(entry[2]),
    })),
    blocks: bodyBlocks(parts?.[2] ?? ""),
  };
}

// Um `## fragment:` dentro de um bloco de código é exemplo, não delimitador,
// como no compose.
function bodyBlocks(body: string): FragmentBlock[] {
  const blocks: FragmentBlock[] = [];
  let anchor: string | null = null;
  let lines: string[] = [];
  let fence: { char: string; length: number } | null = null;
  const close = (): void => {
    if (anchor !== null) blocks.push({ anchor, text: lines.join("\n").trim() });
  };
  for (const line of body.split("\n")) {
    const marker = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (marker) {
      const char = marker[1]?.[0] ?? "";
      const length = marker[1]?.length ?? 0;
      if (fence === null) fence = { char, length };
      else if (char === fence.char && length >= fence.length && (marker[2] ?? "").trim() === "") fence = null;
    }
    const header = fence === null ? line.match(/^## fragment:\s*(\S+)\s*$/) : null;
    if (header) {
      close();
      anchor = header[1] ?? "";
      lines = [];
    } else if (anchor !== null) {
      lines.push(line);
    }
  }
  close();
  return blocks;
}

function queueByAnchor(blocks: FragmentBlock[]): Map<string, string[]> {
  const queue = new Map<string, string[]>();
  for (const { anchor, text } of blocks) queue.set(anchor, [...(queue.get(anchor) ?? []), text]);
  return queue;
}

// Cada entrada com o seu bloco, pareados por âncora, primeiro com primeiro,
// como o compose faz. Entrada sem bloco, ou com bloco vazio, fica de fora.
export function pairFragments(contribution: Contribution): PairedFragment[] {
  const queue = queueByAnchor(contribution.blocks);
  return contribution.entries.flatMap((entry) => {
    const text = queue.get(entry.anchor)?.shift();
    return text ? [{ ...entry, text }] : [];
  });
}

// O que o compose descartaria ao parear: entrada sem bloco, bloco sem entrada e
// par (anchor, order) repetido (BR1.2, BR1.5).
export function paresSemPar(contribution: Contribution): string[] {
  const findings: string[] = [];
  const queue = queueByAnchor(contribution.blocks);
  const seen = new Set<string>();
  for (const { anchor, order } of contribution.entries) {
    const pair = `${anchor} order ${order}`;
    if (seen.has(pair)) findings.push(`par repetido: ${pair}`);
    seen.add(pair);
    if (!queue.get(anchor)?.shift()) findings.push(`entrada sem bloco: ${pair}`);
  }
  for (const [anchor, leftovers] of queue) {
    for (const leftover of leftovers) if (leftover) findings.push(`bloco sem entrada: ${anchor}`);
  }
  return findings;
}

// As âncoras das entradas que o compose não acharia na etapa, ou acharia depois
// do Completion Handoff (BR1.3, BR1.4). O verificador conhece as duas formas que
// o plugin usa; outra forma sai como não resolvida até ele aprender a regra dela.
export function ancorasQueNaoResolvem(contribution: Contribution, stage: string): string[] {
  const text = stage.replace(/\r\n/g, "\n");
  return contribution.entries.map(({ anchor }) => anchor).filter((anchor) => !resolves(anchor, text));
}

function resolves(anchor: string, stage: string): boolean {
  const step = anchor.match(/^before-step:(\d+)$/);
  if (step) {
    const wanted = Number(step[1]);
    const handoff = stage.search(/^### Step \d+: Completion Handoff\b/m);
    // A fronteira de palavra depois do número é a do compose: ela deixa um
    // título "### Step 1a (primo)" de fora, e uma faixa "### Step 3-7" conta.
    for (const heading of stage.matchAll(/^### Step (\d+)(?:-(\d+))?\b.*$/gm)) {
      const from = Number(heading[1]);
      const to = heading[2] ? Number(heading[2]) : from;
      if (wanted >= from && wanted <= to) return handoff === -1 || (heading.index ?? 0) <= handoff;
    }
    return false;
  }
  const section = anchor.match(/^in:([\w -]+)$/);
  if (section) return new RegExp(`^## ${section[1]}\\b`, "m").test(stage);
  return false;
}

// Todo `primo-<nome>` entre crases que não está na lista de skills do kit, fora
// os escopos do plugin. O sensor primo-policy-gate também é skill, e está na lista.
export function skillsDesconhecidas(text: string, skills: readonly string[]): string[] {
  const known = new Set(skills);
  const cited = [...text.matchAll(/`(primo-[a-z0-9-]+)`/g)].map((match) => match[1] ?? "");
  return [...new Set(cited)].filter((name) => !known.has(name) && !PLUGIN_SCOPES.has(name));
}

// Os blocos pareados cujo título é "### Step <n><letra> (primo, app): <título>".
export function blocosDeApp(contribution: Contribution): AppBlock[] {
  return pairFragments(contribution).flatMap((paired) => {
    const title = (paired.text.split("\n", 1)[0] ?? "").match(APP_TITLE);
    return title ? [{ ...paired, step: title[1] ?? "", title: title[2] ?? "" }] : [];
  });
}
