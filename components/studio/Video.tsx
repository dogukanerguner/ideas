"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AbsoluteFill, interpolate, Sequence, spring, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { FPS, SIZE, sceneDur, type Aspect, type Scene, type VideoProps, type Voiced } from "./schema";

const C = { bg: "#12131a", panel: "#1e1f26", text: "#f2f2f5", dim: "rgba(242,242,245,.62)", accent: "#ff6363", lime: "#BEF264", blue: "#2563EB" };
const FONT = 'Inter, "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

function b64url(o: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(o));
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

type EvWin = Window & { READY?: boolean; DUR?: number; seekTo?: (t: number) => void; STAGE?: { canvas: HTMLCanvasElement } };

/**
 * An explainer-video template (vendored in /studio/ev, same origin) drawn frame by frame.
 * The template lives in an off-screen iframe; each Remotion frame seeks it and copies its canvas
 * into a canvas inside the composition, so both the Player and the in-browser renderer see pixels.
 */
function EvClip({ tpl, params, aspect, dur }: { tpl: string; params: Record<string, unknown>; aspect: Aspect; dur: number }) {
  const frame = useCurrentFrame();
  const { width, height } = SIZE[aspect];
  const canvas = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [win, setWin] = useState<EvWin | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender(`explainer template ${tpl}`, { timeoutInMilliseconds: 30000 }));
  const src = useMemo(() => `/studio/ev/t/${tpl}.html?capture=1&aspect=${encodeURIComponent(aspect)}&p=${b64url(params)}`, [tpl, aspect, params]);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    let stop = false;
    const t0 = Date.now();
    const poll = () => {
      if (stop) return;
      const w = el.contentWindow as EvWin | null;
      if (w?.READY && w.seekTo && w.STAGE?.canvas) { setWin(w); continueRender(handle); return; }
      if (Date.now() - t0 > 25000) { cancelRender(new Error(`Template ${tpl} did not load`)); return; }
      setTimeout(poll, 50);
    };
    poll();
    return () => { stop = true; };
  }, [src, handle, continueRender, cancelRender, tpl]);

  useLayoutEffect(() => {
    if (!win || !canvas.current) return;
    const total = win.DUR || dur;
    // play the whole template across the scene, holding the last 6% so the end state reads
    const t = Math.min(total, (frame / FPS / (dur * 0.94)) * total);
    win.seekTo!(t);
    const ctx = canvas.current.getContext("2d")!;
    ctx.drawImage(win.STAGE!.canvas, 0, 0, width, height);
  }, [win, frame, dur, width, height]);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <canvas ref={canvas} width={width} height={height} style={{ width: "100%", height: "100%" }} />
      {typeof document !== "undefined" &&
        createPortal(
          <iframe ref={frameRef} src={src} title={tpl} aria-hidden tabIndex={-1}
            style={{ position: "fixed", left: -20000, top: 0, width, height, border: 0, opacity: 0, pointerEvents: "none" }} />,
          document.body,
        )}
    </AbsoluteFill>
  );
}

function Pop({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: React.CSSProperties }) {
  const f = useCurrentFrame();
  const s = spring({ frame: f - delay, fps: FPS, config: { damping: 16, stiffness: 180 } });
  return <div style={{ opacity: s, transform: `translateY(${(1 - s) * 40}px)`, ...style }}>{children}</div>;
}

function Backdrop({ hue = C.accent }: { hue?: string }) {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <AbsoluteFill style={{ background: `radial-gradient(60% 45% at ${50 + 8 * Math.sin(f / 40)}% 30%, ${hue}33, transparent 70%)` }} />
      <AbsoluteFill style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.035) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,.035) 2px, transparent 2px)", backgroundSize: "80px 80px" }} />
    </AbsoluteFill>
  );
}

function scale(aspect: Aspect) {
  return aspect === "16:9" ? 0.82 : aspect === "1:1" ? 0.85 : 1;
}

function TitleCard({ s, aspect, hue }: { s: Scene; aspect: Aspect; hue: string }) {
  const k = scale(aspect);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.text }}>
      <Backdrop hue={hue} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90, textAlign: "center", gap: 34 * k }}>
        <Pop><div style={{ fontSize: 118 * k, fontWeight: 850, letterSpacing: -3, lineHeight: 1.02 }}>{s.headline}</div></Pop>
        {s.sub && <Pop delay={8}><div style={{ fontSize: 48 * k, color: C.dim, fontWeight: 500, lineHeight: 1.25 }}>{s.sub}</div></Pop>}
        <Pop delay={14}><div style={{ width: 160, height: 12, borderRadius: 6, background: hue, margin: "0 auto" }} /></Pop>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function Bullets({ s, aspect }: { s: Scene; aspect: Aspect }) {
  const k = scale(aspect);
  const items = s.items.slice(0, 4);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.text }}>
      <Backdrop hue={C.blue} />
      <AbsoluteFill style={{ justifyContent: "center", padding: aspect === "16:9" ? "0 160px" : "0 84px", gap: 40 * k }}>
        <Pop><div style={{ fontSize: 84 * k, fontWeight: 850, letterSpacing: -2, lineHeight: 1.05 }}>{s.headline}</div></Pop>
        {items.map((it, i) => (
          <Pop key={i} delay={10 + i * 9}>
            <div style={{ display: "flex", alignItems: "center", gap: 28, background: C.panel, border: "2px solid rgba(255,255,255,.1)", borderRadius: 28, padding: `${30 * k}px ${36 * k}px` }}>
              <div style={{ flexShrink: 0, width: 64 * k, height: 64 * k, borderRadius: 18, background: [C.accent, C.lime, C.blue, "#FB7185"][i], color: "#12131a", fontWeight: 900, fontSize: 38 * k, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</div>
              <div style={{ fontSize: 50 * k, fontWeight: 650, lineHeight: 1.2 }}>{it}</div>
            </div>
          </Pop>
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function RepoCard({ s, aspect, repo, lang }: { s: Scene; aspect: Aspect; repo: VideoProps["repo"]; lang: VideoProps["lang"] }) {
  const k = scale(aspect);
  const f = useCurrentFrame();
  const stars = repo ? Math.round(interpolate(f, [8, 40], [0, repo.stars], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })) : 0;
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.text }}>
      <Backdrop hue={C.lime} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 70 }}>
        <Pop style={{ width: "100%", maxWidth: 940 }}>
          <div style={{ background: C.panel, border: "2px solid rgba(255,255,255,.12)", borderRadius: 40, padding: 56 * k, display: "flex", flexDirection: "column", gap: 30 * k }}>
            <div style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 34 * k, color: C.dim }}>github.com/{repo?.fullName ?? s.headline}</div>
            <div style={{ fontSize: 92 * k, fontWeight: 850, letterSpacing: -2, lineHeight: 1 }}>{(repo?.fullName ?? s.headline).split("/").pop()}</div>
            <div style={{ fontSize: 46 * k, lineHeight: 1.3 }}>{s.sub || repo?.description}</div>
            {repo && (
              <div style={{ display: "flex", gap: 20, flexWrap: "wrap", fontSize: 38 * k, fontWeight: 700 }}>
                <span style={{ background: "#2a2b33", borderRadius: 16, padding: "12px 22px" }}>★ {stars.toLocaleString(lang === "tr" ? "tr-TR" : "en-US")}</span>
                {repo.license && <span style={{ background: "#2a2b33", borderRadius: 16, padding: "12px 22px" }}>{repo.license}</span>}
                {repo.language && <span style={{ background: "#2a2b33", borderRadius: 16, padding: "12px 22px" }}>{repo.language}</span>}
              </div>
            )}
            {repo?.install && (
              <div style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 34 * k, background: "#0c0d12", color: C.lime, borderRadius: 18, padding: "20px 24px", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>$ {repo.install}</div>
            )}
          </div>
        </Pop>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function Captions({ v, aspect }: { v: Voiced; aspect: Aspect }) {
  const f = useCurrentFrame();
  const t = f / FPS;
  const words = v.words;
  if (!words.length) return null;
  let i = words.findIndex((w) => w.e >= t);
  if (i < 0) i = words.length - 1;
  if (t > words[words.length - 1].e + 0.4) return null;
  const start = i - (i % 4);
  const chunk = words.slice(start, start + 4);
  const k = scale(aspect);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: aspect === "9:16" ? 300 : 90, pointerEvents: "none" }}>
      <div style={{ fontFamily: FONT, fontWeight: 850, fontSize: 64 * k, lineHeight: 1.15, textAlign: "center", maxWidth: "86%", background: "rgba(10,10,14,.78)", borderRadius: 24, padding: "14px 28px", color: "#fff" }}>
        {chunk.map((w, j) => (
          <span key={j} style={{ color: start + j === i ? C.lime : "#fff" }}>{w.w}{j < chunk.length - 1 ? " " : ""}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
}

function SceneView({ s, i, p, dur }: { s: Scene; i: number; p: VideoProps; dur: number }) {
  const tr = p.lang === "tr";
  const params = useMemo(() => {
    if (s.kind === "kinetic") {
      const beats = (s.items.length ? s.items : [`${s.headline} | ${s.sub}`]).slice(0, 4).map((x) => {
        const [l1, l2 = ""] = x.split("|").map((y) => y.trim());
        return { l1, l2 };
      });
      return { beats, beat: Math.max(1.2, (dur - 0.4) / beats.length), lang: p.lang };
    }
    if (s.kind === "terminal")
      return { prompt: s.prompt || s.headline, done: s.done || (tr ? "✓ hazır" : "✓ done"), label: tr ? "ajan ›" : "agent ›", busy: tr ? "çalışıyor" : "working", doneHead: tr ? "tamam" : "done" };
    if (s.kind === "compare")
      return { title: s.headline, sub: s.sub, leftLine: s.left, leftBig: s.leftBig, leftSmall: "", rightLine: s.right, rightBig: s.rightBig };
    return {};
  }, [s, dur, p.lang, tr]);

  if (s.kind === "kinetic" || s.kind === "terminal" || s.kind === "compare")
    return <EvClip tpl={s.kind} params={params} aspect={p.aspect} dur={dur} />;
  if (s.kind === "bullets") return <Bullets s={s} aspect={p.aspect} />;
  if (s.kind === "repo") return <RepoCard s={s} aspect={p.aspect} repo={p.repo} lang={p.lang} />;
  return <TitleCard s={s} aspect={p.aspect} hue={s.kind === "cta" ? C.lime : [C.accent, C.blue][i % 2]} />;
}

export function StudioVideo(p: VideoProps) {
  const { durationInFrames } = useVideoConfig();
  let at = 0;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      {p.sb.scenes.map((s, i) => {
        const v = p.voice[i] ?? null;
        const dur = sceneDur(s, v);
        const from = at;
        const len = Math.min(Math.round(dur * FPS), durationInFrames - from);
        at += Math.round(dur * FPS);
        if (len <= 0) return null;
        return (
          <Sequence key={i} from={from} durationInFrames={len} name={`${i + 1} ${s.kind}`}>
            <SceneView s={s} i={i} p={p} dur={dur} />
            {v && <Audio src={v.url} />}
            {v && <Captions v={v} aspect={p.aspect} />}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}
