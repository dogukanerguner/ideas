"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Player } from "@remotion/player";
import { canRenderMediaOnWeb, renderMediaOnWeb } from "@remotion/web-renderer";
import { CLAUDE_MODELS, openaiModels, writeStoryboard, type Provider } from "./llm";
import { listVoices, PREMADE, speak, type Voice } from "./tts";
import { demoStoryboard } from "./demo";
import { FPS, SIZE, totalFrames, type Aspect, type Lang, type RepoFacts, type Scene, type Storyboard, type VideoProps, type VideoType, type Voiced } from "./schema";
import { StudioVideo } from "./Video";

type Source = { kind: "repo" | "web"; title: string; description: string; text: string; repo?: RepoFacts };

const COPY = {
  en: {
    keys: "1 · Your keys",
    keysNote: "Keys stay in this browser and go straight to the provider. AIRepo never receives them.",
    llm: "Script writer",
    llmKey: (p: Provider) => (p === "anthropic" ? "Claude API key (sk-ant-…)" : "OpenAI API key (sk-…)"),
    model: "Model",
    xi: "ElevenLabs API key (voice, optional)",
    voice: "Voice",
    remember: "Remember keys on this device",
    what: "2 · What is the video about?",
    modes: { prompt: "Prompt", web: "Website", repo: "GitHub repo" },
    promptPh: "e.g. Explain what a vector database is to a frontend developer, with one concrete example.",
    webPh: "https://example.com/product",
    repoPh: "https://github.com/owner/repo",
    extra: "Anything to stress? (optional)",
    shape: "3 · Shape",
    format: "Format",
    formats: { "9:16": "9:16 Shorts / Reels", "16:9": "16:9 YouTube", "1:1": "1:1 Feed" },
    type: "Type",
    types: { explainer: "Explainer", repo: "Repo intro", launch: "Product launch", list: "Top list" },
    length: "Length",
    lang: "Language",
    make: "Write storyboard",
    demo: "Try the demo (no keys)",
    writing: "Writing the storyboard…",
    reading: "Reading the source…",
    voicing: (i: number, n: number) => `Voicing scene ${i}/${n}…`,
    board: "4 · Storyboard",
    boardNote: "Edit any text, then re-voice. On-screen text is short; narration is what the voice says.",
    revoice: "Voice it",
    noVoice: "No ElevenLabs key: the video will be silent with on-screen text only.",
    preview: "5 · Preview & download",
    download: "Download MP4",
    rendering: (p: number) => `Rendering in your browser… ${Math.round(p * 100)}%`,
    cancel: "Cancel",
    cant: "This browser cannot encode MP4 here. Use a recent Chrome or Edge on desktop.",
    needKey: "Add your Claude or OpenAI key first, or try the demo.",
    needInput: "Write a prompt or give a link.",
    credit: "Scenes drawn with explainer-video (MIT) and Remotion.",
    fields: { headline: "On-screen title", sub: "Subtitle", narration: "Narration", items: "Lines (one per line)", prompt: "Typed prompt", done: "Result line", left: "Left side", leftBig: "Left big", right: "Right side", rightBig: "Right big" },
    kinds: { title: "Title", kinetic: "Kinetic type", terminal: "Terminal", compare: "Compare", bullets: "Bullets", repo: "Repo card", cta: "Call to action" },
    del: "Remove",
  },
  tr: {
    keys: "1 · Anahtarların",
    keysNote: "Anahtarlar bu tarayıcıda kalır ve doğrudan sağlayıcıya gider. AIRepo onları hiç görmez.",
    llm: "Senaryoyu yazan",
    llmKey: (p: Provider) => (p === "anthropic" ? "Claude API anahtarı (sk-ant-…)" : "OpenAI API anahtarı (sk-…)"),
    model: "Model",
    xi: "ElevenLabs API anahtarı (seslendirme, isteğe bağlı)",
    voice: "Ses",
    remember: "Anahtarları bu cihazda hatırla",
    what: "2 · Video ne hakkında?",
    modes: { prompt: "Prompt", web: "Web sitesi", repo: "GitHub reposu" },
    promptPh: "ör. Vektör veritabanının ne olduğunu bir frontend geliştiricisine tek bir somut örnekle anlat.",
    webPh: "https://ornek.com/urun",
    repoPh: "https://github.com/sahip/repo",
    extra: "Özellikle vurgulanacak bir şey? (isteğe bağlı)",
    shape: "3 · Biçim",
    format: "Format",
    formats: { "9:16": "9:16 Shorts / Reels", "16:9": "16:9 YouTube", "1:1": "1:1 Akış" },
    type: "Tür",
    types: { explainer: "Anlatım", repo: "Repo tanıtımı", launch: "Ürün lansmanı", list: "Liste" },
    length: "Süre",
    lang: "Dil",
    make: "Senaryoyu yaz",
    demo: "Demoyu dene (anahtarsız)",
    writing: "Senaryo yazılıyor…",
    reading: "Kaynak okunuyor…",
    voicing: (i: number, n: number) => `Sahne ${i}/${n} seslendiriliyor…`,
    board: "4 · Senaryo",
    boardNote: "İstediğin metni düzelt, sonra yeniden seslendir. Ekran yazısı kısa; anlatım sesin söylediği.",
    revoice: "Seslendir",
    noVoice: "ElevenLabs anahtarı yok: video sessiz olur, sadece ekran yazıları görünür.",
    preview: "5 · Önizleme ve indirme",
    download: "MP4 indir",
    rendering: (p: number) => `Tarayıcında render ediliyor… %${Math.round(p * 100)}`,
    cancel: "İptal",
    cant: "Bu tarayıcı burada MP4 kodlayamıyor. Masaüstünde güncel Chrome ya da Edge kullan.",
    needKey: "Önce Claude ya da OpenAI anahtarını ekle, ya da demoyu dene.",
    needInput: "Bir prompt yaz ya da bağlantı ver.",
    credit: "Sahneler explainer-video (MIT) ve Remotion ile çizilir.",
    fields: { headline: "Ekran başlığı", sub: "Alt yazı", narration: "Anlatım", items: "Satırlar (her satıra bir tane)", prompt: "Yazılan komut", done: "Sonuç satırı", left: "Sol taraf", leftBig: "Sol büyük", right: "Sağ taraf", rightBig: "Sağ büyük" },
    kinds: { title: "Başlık", kinetic: "Kinetik yazı", terminal: "Terminal", compare: "Karşılaştırma", bullets: "Maddeler", repo: "Repo kartı", cta: "Çağrı" },
    del: "Kaldır",
  },
};

const USES: Record<Scene["kind"], (keyof (typeof COPY)["en"]["fields"])[]> = {
  title: ["headline", "sub"],
  kinetic: ["items"],
  terminal: ["prompt", "done"],
  compare: ["headline", "left", "leftBig", "right", "rightBig"],
  bullets: ["headline", "items"],
  repo: ["headline", "sub"],
  cta: ["headline", "sub"],
};

const LS = "airepo-studio-keys";

export default function Studio({ lang: uiLang }: { lang: Lang }) {
  const d = COPY[uiLang];
  const [provider, setProvider] = useState<Provider>("anthropic");
  const [llmKey, setLlmKey] = useState("");
  const [model, setModel] = useState<string>(CLAUDE_MODELS[0]);
  const [oaModels, setOaModels] = useState<string[]>([]);
  const [xiKey, setXiKey] = useState("");
  const [voices, setVoices] = useState<Voice[]>(PREMADE);
  const [voice, setVoice] = useState(PREMADE[0].id);
  const [remember, setRemember] = useState(false);

  const [mode, setMode] = useState<"prompt" | "web" | "repo">("prompt");
  const [prompt, setPrompt] = useState("");
  const [link, setLink] = useState("");
  const [aspect, setAspect] = useState<Aspect>("9:16");
  const [type, setType] = useState<VideoType>("explainer");
  const [seconds, setSeconds] = useState(30);
  const [lang, setLang] = useState<Lang>(uiLang);

  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [sb, setSb] = useState<Storyboard | null>(null);
  const [repo, setRepo] = useState<RepoFacts | null>(null);
  const [voice_, setVoice_] = useState<(Voiced | null)[]>([]);
  const [renderP, setRenderP] = useState<number | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(LS) ?? "null");
      if (s) { setRemember(true); setProvider(s.provider ?? "anthropic"); setLlmKey(s.llmKey ?? ""); setXiKey(s.xiKey ?? ""); if (s.model) setModel(s.model); if (s.voice) setVoice(s.voice); }
    } catch {}
  }, []);
  useEffect(() => {
    try {
      if (remember) localStorage.setItem(LS, JSON.stringify({ provider, llmKey, xiKey, model, voice }));
      else localStorage.removeItem(LS);
    } catch {}
  }, [remember, provider, llmKey, xiKey, model, voice]);

  useEffect(() => {
    if (provider !== "openai" || !llmKey.startsWith("sk-")) return;
    let live = true;
    openaiModels(llmKey).then((m) => { if (!live || !m.length) return; setOaModels(m); setModel((cur) => (m.includes(cur) ? cur : m[0])); }).catch(() => {});
    return () => { live = false; };
  }, [provider, llmKey]);
  useEffect(() => {
    if (provider === "anthropic" && !CLAUDE_MODELS.includes(model as (typeof CLAUDE_MODELS)[number])) setModel(CLAUDE_MODELS[0]);
  }, [provider, model]);
  useEffect(() => {
    if (xiKey.length < 20) return;
    let live = true;
    listVoices(xiKey).then((v) => { if (live && v.length) { setVoices(v); setVoice((cur) => (v.some((x) => x.id === cur) ? cur : v[0].id)); } }).catch(() => {});
    return () => { live = false; };
  }, [xiKey]);

  // localhost-only test hook: lets the dev check voiced renders without typing real keys into the page
  useEffect(() => {
    if (location.hostname !== "localhost") return;
    (window as unknown as { __studio: unknown }).__studio = { setVoice: setVoice_, setSb };
  }, []);

  // free blob URLs of the old voice track when it is replaced
  const prevVoice = useRef<(Voiced | null)[]>([]);
  useEffect(() => {
    const old = prevVoice.current;
    prevVoice.current = voice_;
    old.forEach((v) => v && !voice_.includes(v) && URL.revokeObjectURL(v.url));
  }, [voice_]);

  async function voiceAll(board: Storyboard, l: Lang) {
    if (!xiKey) { setVoice_(board.scenes.map(() => null)); return; }
    const out: (Voiced | null)[] = [];
    for (let i = 0; i < board.scenes.length; i++) {
      const text = board.scenes[i].narration.trim();
      setBusy(d.voicing(i + 1, board.scenes.length));
      out.push(text ? await speak({ key: xiKey, voice, text, lang: l }) : null);
    }
    setVoice_(out);
  }

  async function run() {
    setErr("");
    if (!llmKey) return setErr(d.needKey);
    if (mode === "prompt" ? !prompt.trim() : !link.trim()) return setErr(d.needInput);
    try {
      let source: Source | null = null;
      if (mode !== "prompt") {
        setBusy(d.reading);
        const r = await fetch(`/api/studio/source?url=${encodeURIComponent(link.trim())}`);
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? `Error ${r.status}`);
        source = j;
      }
      setBusy(d.writing);
      const facts = source?.repo ?? null;
      const board = await writeStoryboard({
        provider, key: llmKey, model,
        brief: {
          type: facts && type === "explainer" ? "repo" : type, aspect, seconds, lang, prompt: prompt.trim(),
          source: source ? `${source.title}\n${source.description}\n\n${source.text}` : "",
          repo: facts,
        },
      });
      setRepo(facts);
      setSb(board);
      await voiceAll(board, lang);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy("");
    }
  }

  function demo() {
    setErr("");
    setRepo(null);
    const board = demoStoryboard(lang);
    setSb(board);
    setVoice_(board.scenes.map(() => null));
  }

  async function revoice() {
    if (!sb) return;
    setErr("");
    try { await voiceAll(sb, lang); } catch (e) { setErr((e as Error).message); } finally { setBusy(""); }
  }

  function edit(i: number, patch: Partial<Scene>) {
    setSb((b) => (b ? { ...b, scenes: b.scenes.map((s, j) => (j === i ? { ...s, ...patch } : s)) } : b));
  }
  function remove(i: number) {
    setSb((b) => (b ? { ...b, scenes: b.scenes.filter((_, j) => j !== i) } : b));
    setVoice_((v) => v.filter((_, j) => j !== i));
  }

  const props: VideoProps | null = useMemo(() => (sb ? { sb, aspect, voice: sb.scenes.map((_, i) => voice_[i] ?? null), repo, lang } : null), [sb, aspect, voice_, repo, lang]);
  const frames = props ? totalFrames(props) : 1;
  const { width, height } = SIZE[aspect];

  async function download() {
    if (!props) return;
    setErr("");
    const check = await canRenderMediaOnWeb({ width, height, container: "mp4", muted: !props.voice.some(Boolean) });
    if (!check.canRender) return setErr(`${d.cant} (${check.issues.map((x) => x.message).join("; ")})`);
    abort.current = new AbortController();
    setRenderP(0);
    try {
      const res = await renderMediaOnWeb({
        composition: { id: "studio", component: StudioVideo, width, height, fps: FPS, durationInFrames: frames, defaultProps: props },
        inputProps: props,
        container: "mp4",
        muted: !props.voice.some(Boolean),
        licenseKey: "free-license",
        signal: abort.current.signal,
        onProgress: (p) => setRenderP(p.progress),
      });
      const blob = await res.getBlob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${(sb?.title || "airepo-studio").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").toLowerCase() || "video"}-${aspect.replace(":", "x")}.mp4`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch (e) {
      if (!abort.current?.signal.aborted) setErr((e as Error).message);
    } finally {
      setRenderP(null);
      abort.current = null;
    }
  }

  const seg = (cur: string, set: (v: never) => void, opts: [string, string][]) => (
    <div className="chips" role="radiogroup">
      {opts.map(([v, label]) => (
        <button key={v} type="button" role="radio" aria-checked={cur === v} className={`btn btn-sm${cur === v ? " btn-accent" : ""}`} onClick={() => set(v as never)}>{label}</button>
      ))}
    </div>
  );

  return (
    <div className="studio">
      <section className="panel panel-pad studio-sec">
        <h2>{d.keys}</h2>
        <p className="muted studio-note">{d.keysNote}</p>
        <label className="studio-l">{d.llm}</label>
        {seg(provider, setProvider, [["anthropic", "Claude"], ["openai", "OpenAI"]])}
        <div className="grid2 studio-grid">
          <input className="field" type="password" autoComplete="off" spellCheck={false} placeholder={d.llmKey(provider)} value={llmKey} onChange={(e) => setLlmKey(e.target.value.trim())} aria-label={d.llmKey(provider)} />
          {provider === "anthropic" ? (
            <select className="field" value={model} onChange={(e) => setModel(e.target.value)} aria-label={d.model}>
              {CLAUDE_MODELS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          ) : oaModels.length ? (
            <select className="field" value={model} onChange={(e) => setModel(e.target.value)} aria-label={d.model}>
              {oaModels.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          ) : (
            <input className="field" placeholder={`${d.model} (gpt-…)`} value={model.startsWith("claude") ? "" : model} onChange={(e) => setModel(e.target.value.trim())} aria-label={d.model} />
          )}
        </div>
        <div className="grid2 studio-grid">
          <input className="field" type="password" autoComplete="off" spellCheck={false} placeholder={d.xi} value={xiKey} onChange={(e) => setXiKey(e.target.value.trim())} aria-label={d.xi} />
          <select className="field" value={voice} onChange={(e) => setVoice(e.target.value)} aria-label={d.voice}>
            {voices.map((v) => <option key={v.id} value={v.id}>{d.voice}: {v.name}</option>)}
          </select>
        </div>
        <label className="studio-check"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> {d.remember}</label>
      </section>

      <section className="panel panel-pad studio-sec">
        <h2>{d.what}</h2>
        {seg(mode, setMode, [["prompt", d.modes.prompt], ["web", d.modes.web], ["repo", d.modes.repo]])}
        {mode === "prompt" ? (
          <textarea className="field studio-ta" rows={4} placeholder={d.promptPh} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        ) : (
          <>
            <input className="field studio-grid" inputMode="url" placeholder={mode === "web" ? d.webPh : d.repoPh} value={link} onChange={(e) => setLink(e.target.value)} />
            <textarea className="field studio-ta" rows={2} placeholder={d.extra} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
          </>
        )}
      </section>

      <section className="panel panel-pad studio-sec">
        <h2>{d.shape}</h2>
        <label className="studio-l">{d.format}</label>
        {seg(aspect, setAspect, Object.entries(d.formats))}
        <label className="studio-l">{d.type}</label>
        {seg(type, setType, Object.entries(d.types))}
        <label className="studio-l">{d.length}</label>
        {seg(String(seconds), (v: string) => setSeconds(Number(v)), [["15", "15 s"], ["30", "30 s"], ["60", "60 s"]])}
        <label className="studio-l">{d.lang}</label>
        {seg(lang, setLang, [["tr", "Türkçe"], ["en", "English"]])}
        <div className="studio-actions">
          <button type="button" className="btn btn-accent" disabled={Boolean(busy) || renderP !== null} onClick={run}>{d.make}</button>
          <button type="button" className="btn" disabled={Boolean(busy) || renderP !== null} onClick={demo}>{d.demo}</button>
          {busy && <span className="muted">{busy}</span>}
        </div>
        {err && <p className="note studio-err" role="alert">{err}</p>}
      </section>

      {sb && props && (
        <>
          <section className="panel panel-pad studio-sec">
            <h2>{d.board}</h2>
            <p className="muted studio-note">{d.boardNote}</p>
            {sb.scenes.map((s, i) => (
              <div key={i} className="studio-scene">
                <div className="studio-scene-h">
                  <span className="chip">{i + 1} · {d.kinds[s.kind]}</span>
                  <button type="button" className="btn btn-sm" onClick={() => remove(i)} disabled={sb.scenes.length < 2}>{d.del}</button>
                </div>
                {USES[s.kind].map((f) => (
                  f === "items" ? (
                    <textarea key={f} className="field studio-ta" rows={Math.max(2, s.items.length)} aria-label={d.fields[f]} placeholder={d.fields[f]} value={s.items.join("\n")} onChange={(e) => edit(i, { items: e.target.value.split("\n") })} />
                  ) : (
                    <input key={f} className="field studio-grid" aria-label={d.fields[f]} placeholder={d.fields[f]} value={s[f]} onChange={(e) => edit(i, { [f]: e.target.value })} />
                  )
                ))}
                <textarea className="field studio-ta" rows={2} aria-label={d.fields.narration} placeholder={d.fields.narration} value={s.narration} onChange={(e) => edit(i, { narration: e.target.value })} />
              </div>
            ))}
            <div className="studio-actions">
              <button type="button" className="btn" disabled={Boolean(busy) || !xiKey || renderP !== null} onClick={revoice}>{d.revoice}</button>
              {!xiKey && <span className="muted">{d.noVoice}</span>}
            </div>
          </section>

          <section className="panel panel-pad studio-sec">
            <h2>{d.preview}</h2>
            <div className="studio-player" style={{ aspectRatio: `${width} / ${height}`, maxWidth: aspect === "9:16" ? 380 : "100%" }}>
              <Player component={StudioVideo} inputProps={props} durationInFrames={frames} fps={FPS} compositionWidth={width} compositionHeight={height} controls acknowledgeRemotionLicense style={{ width: "100%", height: "100%" }} />
            </div>
            <div className="studio-actions">
              {renderP === null ? (
                <button type="button" className="btn btn-accent" disabled={Boolean(busy)} onClick={download}>{d.download}</button>
              ) : (
                <>
                  <span className="muted">{d.rendering(renderP)}</span>
                  <button type="button" className="btn btn-sm" onClick={() => abort.current?.abort()}>{d.cancel}</button>
                </>
              )}
              <span className="muted mono">{(frames / FPS).toFixed(1)} s · {width}×{height}</span>
            </div>
          </section>
        </>
      )}
      <p className="muted studio-credit">{d.credit} <a href="https://github.com/doorlessai/explainer-video" rel="noopener">explainer-video</a> · <a href="https://www.remotion.dev" rel="noopener">Remotion</a></p>
    </div>
  );
}
