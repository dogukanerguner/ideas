/* Splits a guide's "💻 Komutlar" lines into what can be pasted into a terminal and what is explanation.
   A line looks like "Label: cmd · cmd2   (hint)", "cmd", "Örnek istek: "…"", "Panel: http://…" or a plain sentence.
   Nothing is rewritten: every part is a verbatim slice of the original line. */

export type Part = {
  /** cmd: paste into a terminal (or agent prompt) as is · url · say: a request to type to the agent ·
      opt: a flag, path or option to add somewhere (code, but not a step on its own) · text: explanation */
  kind: "cmd" | "url" | "say" | "opt" | "text" | "code";
  text: string;
  /** "macOS" in "macOS: brew install x · Windows: winget install x" */
  label?: string;
  /** a bare "word word" command: kept only if the guide uses that program elsewhere (else it is prose like "kaynaktan derleme") */
  weak?: boolean;
  /** what follows the command in the same segment: "(macOS)", "→ http://localhost:8080" */
  hint?: string;
  /** a line of source code (Python/JS), not a shell command: no "$ " prompt */
  src?: boolean;
};

export type Line = { raw: string; label?: string; parts: Part[]; hint?: string };
/** a real step: one line (or one block of code lines) to run, open or type, with the explanation lines after it.
    choose: the lines are alternatives (macOS / Windows / Homebrew …), not steps one after another.
    extra: update / uninstall / reference link: shown, but not an install step (left out of HowTo) */
export type Step = { label?: string; lines: Line[]; tips: string[]; choose?: boolean; extra?: boolean; headed?: boolean };

const TR = /[çğıöşüÇĞİÖŞÜ]/;
const WORDS = new Set(["ve", "ile", "veya", "ya", "sonra", "bir", "en", "yani", "ama", "da", "de", "her", "ek", "elle", "yoksa", "gerekirse", "once", "ilk"]);
/** "macOS / Linux / WSL", "Windows (PowerShell)", "Zsh (~/.zshrc sonuna)": a short label before ": " (not a URL scheme) */
const LABEL = /^((?:[^:"“`·()]|\([^()]*\)){1,60}?):\s+(?!\/\/)(.+)$/;
/** a label reads like one: not a command with flags/quotes ("claude -p "soru": …"), not "cmd   (hint: …" */
const okLabel = (l: string) => !/["“=`]|\s{2,}|\s-|^[/~.]/.test(l.replace(/\([^()]*\)/g, "()")) && (l.match(/\(/g)?.length ?? 0) === (l.match(/\)/g)?.length ?? 0);
function splitLabel(s: string): { label?: string; body: string } {
  const m = s.match(LABEL);
  return m && okLabel(m[1]) ? { label: m[1].trim(), body: m[2] } : { body: s };
}

/** quoted strings and trailing "# comment" / "// comment" removed: what is left must not read as Turkish prose */
const bare = (s: string) => s.replace(/"[^"]*"|'[^']*'|“[^”]*”/g, '""').replace(/\s(#|\/\/)\s.*$/, "");

/** common CLIs: a plain "word args" line starting with one of these is a command */
const KNOWN = new Set("npx npm pnpm yarn bun bunx deno node uv uvx pip pip3 pipx python python3 git cd make curl wget brew winget scoop choco apt sudo docker podman claude codex gemini opencode ollama cargo go rustup source eval export mkdir chmod snap flatpak code bash sh zsh irm iex powershell gh".split(" "));

/** a line of Python / JS source: imports, definitions, assignments, calls */
export function isSource(s: string): boolean {
  const b = bare(s).trim();
  if (/→/.test(b)) return false;
  return (
    /^(from [\w.]+ )?import [\w{*]/.test(b) ||
    /^(def|class|with|return|const|let|var|type|function|async|await|export)\s/.test(b) ||
    /^[A-Za-z_$][\w$.]*\s*[+-]?=\s*.*[(\[{"'\d]/.test(b) || // x = f(…), notlar = client.create_collection("notlar")
    /^[A-Za-z_$][\w$]*(\.[\w$]+)*\(.*\);?$/.test(b) || // demo.launch(), print(…)
    /^<([a-z][\w-]*)(\s[^<>]*)?>.*<\/\1>$|^<[a-z][\w-]*(\s[^<>]*)?\/>$/i.test(b) || // <script src="…"></script>
    /^(""\s*:\s*)?\{.*\}$/.test(b) // "mcpServers": { … } (a JSON snippet)
  );
}

/** "strong": surely a command · "weak": a plain "word word" line that may be prose · "src": source code · false: not a command */
export function isCommand(s: string): "strong" | "weak" | "src" | false {
  if (isSource(s)) return "src";
  const b = bare(s);
  // a sentence ("ek başlatma ayarlarını kaldır, …", "repo klasöründe lazygit"), a UI path, or a key map ("space = stage")
  if (TR.test(b) || /→|\s=\s/.test(b)) return false;
  const first = b.split(/\s/)[0];
  if (!first || first.endsWith(",") || /^https?:/.test(first)) return false;
  if (first === "&") return "strong"; // PowerShell: & ([scriptblock]::Create(…))
  if (/^[A-Z_][A-Z0-9_]*=/.test(first)) return "strong"; // ENV=1 cmd
  if (/^\/[a-z][\w:-]*$/.test(first)) return "strong"; // agent slash command: /plugin, /understand-chat
  if (/^\.{1,2}\/\S/.test(first)) return "strong"; // ./run.sh
  if (/^[a-z][\w.-]*\/[\w./-]+\.(sh|py|mjs|js|ts)$/.test(first)) return "strong"; // scripts/install.sh
  if (!/^[a-z][\w.@+-]*$/.test(first) || WORDS.has(first)) return false;
  if (/^[\w-]+\.(json|md|toml|ya?ml|txt|html)$/.test(b.trim())) return false; // a file name, not a program
  return KNOWN.has(first) || /\s-|["'|<>@/]|\S=\S/.test(b) ? "strong" : "weak";
}

/** an English request to paste to the agent, written without quotes ("Use Archify to draw: …") */
const isPrompt = (s: string) => /^[A-Z]/.test(s) && !TR.test(s) && !/→|:$/.test(s) && s.split(/\s+/).length >= 6;

/** "(irm https://…/install.ps1)" after "iex" is part of the command, not a hint like "(Windows)" or "(ya da pip install x)" */
const codeParen = (h: string) => KNOWN.has(h.replace(/^\(/, "").split(/\s/)[0]);

function part(seg: string, inner = true): Part {
  const s = seg.trim();
  if (inner) {
    const { label, body } = splitLabel(s);
    if (label) { const p = part(body, false); if (p.kind !== "text") return { ...p, label }; }
  }
  if (/^https?:\/\/\S+$/.test(s)) return { kind: "url", text: s };
  if (/^["“].*["”]$/.test(s) && !TR.test(bare(s))) return { kind: "say", text: s }; // "…" ya da "…"
  if (/^["“][^"”]*["”]$/.test(s)) return { kind: "say", text: s };
  // "brew install ffmpeg (macOS)", "/clear (yeni sohbet)", "open-webui serve → http://localhost:8080": the command, then a hint
  const t = s.match(/^(.*?\S)\s+(\([^()]*\)|→\s.+)$/);
  if (t && !codeParen(t[2])) { const p = part(t[1], false); if (p.kind === "cmd" || p.kind === "opt") return { ...p, hint: t[2] }; }
  const c = isCommand(s);
  if (c) return { kind: "cmd", text: s, ...(c === "weak" ? { weak: true } : c === "src" ? { src: true } : {}) };
  if (/^(--?[a-z]|~\/)\S*(\s\S+)*$/.test(s) && !TR.test(bare(s))) return { kind: "opt", text: s }; // --offline, -e X=1, ~/.config/x
  if (isPrompt(s)) return { kind: "say", text: s };
  return { kind: "text", text: s };
}

export function parseLine(raw: string): Line {
  const { label, body: b0 } = splitLabel(raw);
  let body = b0;
  // "   (paket adında iki y var)" or " (Windows)" at the end: a hint, not part of the command
  let hint: string | undefined;
  const h = body.match(/^(.*?\S)(?:\s{3,}|\s+)(\([^()]*\))$/);
  if (h && !/^["“]/.test(h[1]) && !codeParen(h[2])) { body = h[1]; hint = h[2]; }
  else { const w = body.match(/^(.*?\S)\s{3,}(.+)$/); if (w) { body = w[1]; hint = w[2]; } }
  const parts = body.split(/\s+·\s+/).map((x, i) => part(x, i > 0));
  return { raw, label, parts, hint };
}

export const runnable = (l: Line) => l.parts.some((p) => p.kind === "cmd" || p.kind === "url" || p.kind === "say" || p.kind === "code");

/** labels of install alternatives: consecutive lines with these labels are "pick one", not steps 1, 2, 3 */
const ALT = /^(macOS|Linux|Windows|WSL|Homebrew|WinGet|Scoop|Chocolatey|npm|pnpm|yarn|bun|deno|cargo|uv|pip|Python|JavaScript|Docker|Debian|Ubuntu|Fedora|Arch)\b/i;
/** not an install step: maintenance commands and reference links */
const EXTRA = /^(Kaldır|Kaldırma|Güncelle|Güncelleme|Tam rehber|Doküman|Belgeler|Örnekler|Model lisansı|Bot güvenliği|İlk oturum rehberi)\b/i;
/** "…/anarlog.sources dosyasının içeriği:": the lines under it are a file's text, verbatim */
const FILE_HEADING = /(içeriği|dosyası)$/i;
const shellLine = (raw: string) => KNOWN.has(raw.trim().split(/\s/)[0]);

/** real steps in order; explanation-only lines become tips of the step before them (or lead tips before the first).
    names: the repo and tool name, which count as known programs ("lazygit", "graphify install"). */
export function toSteps(lines: string[], names: string[] = []): { steps: Step[]; tips: string[] } {
  // parsed trimmed; a code line keeps its leading indentation (Python bodies) via src below
  const parsed = lines.map((l) => parseLine(l.trim()));
  const src = new Map(parsed.map((l, i) => [l, lines[i].trimEnd()]));
  // programs this guide surely runs: every word of its strong commands ("pip install comfy-cli" → comfy)
  const vocab = new Set([...names.map((n) => n.toLowerCase()), ...names.flatMap((n) => n.toLowerCase().split(/[\s._-]+/))]);
  for (const l of parsed) for (const p of l.parts) if (p.kind === "cmd" && !p.weak && !p.src) for (const w of p.text.toLowerCase().split(/[\s"'@/=:]+/)) if (w) { vocab.add(w); for (const x of w.split(/[.-]+/)) if (x.length > 2) vocab.add(x); }
  for (const l of parsed) l.parts = l.parts.map(({ weak, ...p }) => (weak && !vocab.has(p.text.split(/\s/)[0]) ? { ...p, kind: "text", text: p.hint ? `${p.text} ${p.hint}` : p.text, hint: undefined } : p));

  const steps: Step[] = [];
  const lead: string[] = [];
  const tip = (t: string) => (steps.length ? steps[steps.length - 1].tips : lead).push(t);
  let heading: string | undefined; // "Docker Compose:" / "İlk demo (app.py):" names the step under it
  let block: string[] = []; // consecutive source-code lines (or a file's text): one step, one copy button
  let inFile = false;
  const flush = () => {
    if (!block.length) return;
    const text = block.join("\n");
    steps.push({ label: heading, lines: [{ raw: text, parts: [{ kind: "code", text }] }], tips: [] });
    block = [];
    heading = undefined;
    inFile = false;
  };
  for (const l of parsed) {
    const raw = l.raw.trim();
    if ((inFile && !shellLine(raw)) || (!l.label && isSource(raw)) || (block.length && !l.label && /^(return|print|yield)\b/.test(raw))) {
      block.push(src.get(l) ?? raw);
      continue;
    }
    flush();
    if (runnable(l)) {
      const label = heading && l.label ? `${heading} · ${l.label}` : l.label ?? heading;
      steps.push({ label, lines: [{ ...l, label }], tips: [], ...(label && EXTRA.test(label) ? { extra: true } : {}), ...(heading ? { headed: true } : {}) });
      heading = undefined;
      continue;
    }
    if (heading) tip(`${heading}:`);
    heading = undefined;
    if (/:$/.test(raw) && !l.label) {
      heading = raw.replace(/:$/, "");
      inFile = FILE_HEADING.test(heading);
      continue;
    }
    tip(l.raw);
  }
  flush();
  if (heading) tip(`${heading}:`);

  // consecutive "macOS: … / Windows: … / Homebrew: …" one-line steps → one "pick one" step
  const out: Step[] = [];
  for (const s of steps) {
    const prev = out[out.length - 1];
    // a "Debian / Ubuntu (APT deposu):" heading starts a sequence of commands, not one alternative
    const alt = (x: Step) => !x.extra && !x.headed && x.lines.length >= 1 && x.lines.every((ln) => ln.label && ALT.test(ln.label) && ln.parts.some((p) => p.kind === "cmd"));
    if (prev && alt(s) && alt(prev) && !prev.tips.length) {
      prev.lines.push(...s.lines);
      prev.tips.push(...s.tips);
      prev.choose = true;
      prev.label = undefined;
    } else out.push(s);
  }
  return { steps: out, tips: lead };
}

const partMd = (p: Part) =>
  `${p.label ? `${p.label}: ` : ""}${p.kind === "cmd" || p.kind === "opt" ? `\`${p.text}\`` : p.text}${p.hint ? ` ${p.hint}` : ""}`;

/** "**Label:** `cmd` · `cmd2` (hint)" for Markdown (code blocks fenced, indented under a list item) */
export function lineMd(l: Line, indent = "   "): string {
  if (l.parts.length === 1 && l.parts[0].kind === "code") return `\n${indent}\`\`\`\n${l.parts[0].text.split("\n").map((x) => indent + x).join("\n")}\n${indent}\`\`\``.replace(/^\n/, "");
  return `${l.label ? `**${l.label}:** ` : ""}${l.parts.map(partMd).join(" · ")}${l.hint ? ` ${l.hint}` : ""}`;
}

export function stepMd(s: Step, indent = "   "): string {
  const head = s.choose ? "Birini seç:" : s.label && s.lines[0].parts[0]?.kind === "code" ? `**${s.label}:**` : "";
  const body = s.choose || s.lines[0].parts[0]?.kind === "code"
    ? s.lines.map((l) => (s.choose ? `\n${indent}- ${lineMd(l)}` : `\n${lineMd(l, indent)}`)).join("")
    : lineMd(s.lines[0]);
  // one bullet per note: plain indented lines would run together into one paragraph
  const tips = s.tips.map((t) => `\n${indent}- Not: ${t}`).join("");
  return `${head}${body}${tips}`.trim();
}

/** plain text of a step for JSON-LD / FAQ (no Markdown) */
export const stepText = (s: Step) => (s.choose ? `Birini seç: ${s.lines.map((l) => l.raw).join(" | ")}` : s.lines.map((l) => l.raw).join("\n"));

/** a short name for the HowTo step: its label, else its first command */
export function stepName(s: Step, i: number): string {
  if (s.choose) return `Kurulum (${s.lines.map((l) => l.label).join(", ")})`;
  if (s.label) return s.label;
  const c = s.lines[0].parts.find((p) => p.kind !== "text")?.text.split("\n")[0] ?? `Adım ${i + 1}`;
  return c.length > 60 ? `${c.slice(0, 57)}…` : c;
}

/** the guide's first install command with its label ("macOS / Linux: curl …"), for the summary box */
export function firstCommand(steps: Step[]): { label?: string; text: string; more: boolean } | undefined {
  for (const s of steps) {
    if (s.extra) continue;
    for (const l of s.lines) for (const p of l.parts) if (p.kind === "cmd" && !p.src) return { label: p.label ?? l.label, text: p.text, more: !!s.choose };
  }
  return undefined;
}

/** one-line plain summary of a step for FAQ answers: "macOS / Linux: curl … ya da Windows: irm …", "Başlat: cd projem · claude" */
export function stepShort(s: Step): string {
  const one = (l: Line) => {
    // hints stay: "ollama run gemma4 (küçük makine: gemma4:e2b)"
    const p = l.parts.filter((x) => x.kind !== "text" && x.kind !== "opt").map((x) => (x.kind === "code" ? `${x.text.split("\n")[0]} …` : `${x.label ? `${x.label}: ` : ""}${x.text}${x.hint ? ` ${x.hint}` : ""}`));
    return `${l.label ? `${l.label}: ` : ""}${p.join(" · ")}${l.hint ? ` ${l.hint}` : ""}`;
  };
  const label = !s.choose && s.label && !s.lines[0].label ? `${s.label}: ` : "";
  return label + s.lines.map(one).join(" ya da ");
}

/** the main (install/use) steps, without updates, uninstall and reference links */
export const mainSteps = (steps: Step[]) => steps.filter((s) => !s.extra);
export const extraSteps = (steps: Step[]) => steps.filter((s) => s.extra);
