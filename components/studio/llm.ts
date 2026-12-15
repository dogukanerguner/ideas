"use client";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod/v4";
import { StoryboardSchema, type Aspect, type Lang, type RepoFacts, type Storyboard, type VideoType } from "./schema";

export type Provider = "anthropic" | "openai";
export const CLAUDE_MODELS = ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"] as const;

export type Brief = {
  type: VideoType;
  aspect: Aspect;
  seconds: number;
  lang: Lang;
  prompt: string;
  source: string; // page text, README, or ""
  repo: RepoFacts | null;
};

const SYSTEM = `You write storyboards for short narrated videos made of code-drawn scenes (no stock footage, no AI video).
Return ONLY the JSON object the schema describes. Every scene has every field; fill the ones its kind uses and leave the rest "" or [].

Scene kinds and the fields they use:
- title: headline (≤ 28 chars), sub (≤ 40 chars). Opening card.
- kinetic: items = 2–3 beats, each "LINE ONE | LINE TWO" (each line ≤ 14 chars, punchy, shown huge one beat at a time). Great hook.
- terminal: prompt (≤ 60 chars, a command or an instruction typed to an AI agent), done (≤ 22 chars, the result line, e.g. "✓ ready"). A 3D console types the prompt, a progress bar runs, the result appears.
- compare: headline (≤ 30 chars), left + leftBig (the heavy/expensive/slow side: left ≤ 30 chars sentence, leftBig ≤ 8 chars like "$30"), right + rightBig (the light/better side, rightBig ≤ 10 chars). A balance scale.
- bullets: headline (≤ 28 chars), items = 3 short points (each ≤ 34 chars).
- repo: headline = repo name, sub = one-line what it does (≤ 60 chars). Only when a GitHub repo is given.
- cta: headline (≤ 26 chars), sub (≤ 40 chars). Closing call to action.

Rules:
- narration: what the voice says during the scene, spoken language, 1–2 short sentences, no markdown, no emoji. Numbers as the listener should hear them.
- Start with a strong hook in the first scene (kinetic or title). End with cta.
- Pace: about 2.3 spoken words per second. Total narration must fit the requested length.
- Never invent facts, numbers, prices or star counts. Use only what the brief and source say; if unsure, leave numbers out.
- On-screen text is short and different from the narration (it supports it, it doesn't repeat it word for word).
- Write narration and on-screen text in the requested language with correct characters (Turkish: ç ğ ı İ ö ş ü).`;

function userBrief(b: Brief): string {
  const kind = { explainer: "an explainer", repo: "a GitHub repo introduction (what it is, how to install/use it, who it's for)", launch: "a product launch teaser", list: "a top-list video" }[b.type];
  const scenes = b.seconds <= 15 ? "4–5" : b.seconds <= 30 ? "5–7" : "8–11";
  return [
    `Make ${kind}. Length: about ${b.seconds} seconds (${scenes} scenes). Format: ${b.aspect}. Language: ${b.lang === "tr" ? "Turkish" : "English"}.`,
    b.prompt && `Creator's request:\n${b.prompt}`,
    b.repo && `Repo facts (verified): ${b.repo.fullName} · ${b.repo.stars} GitHub stars · license ${b.repo.license || "unknown"} · ${b.repo.language || ""}\n${b.repo.description}${b.repo.install ? `\nInstall: ${b.repo.install}` : ""}`,
    b.source && `Source material (may be truncated):\n${b.source.slice(0, 24000)}`,
  ].filter(Boolean).join("\n\n");
}

function openaiSchema() {
  // strict mode wants a bare schema: no $schema keyword
  const { $schema: _drop, ...rest } = z.toJSONSchema(StoryboardSchema, { target: "draft-7" }) as Record<string, unknown>;
  return rest;
}

function clean(sb: Storyboard): Storyboard {
  const scenes = sb.scenes.filter((s) => s.narration.trim() || s.headline.trim()).slice(0, 14);
  if (!scenes.length) throw new Error("The model returned no scenes. Try again or change the prompt.");
  return { title: sb.title.slice(0, 120), scenes };
}

export async function writeStoryboard(p: { provider: Provider; key: string; model: string; brief: Brief }): Promise<Storyboard> {
  if (p.provider === "anthropic") {
    // BYOK: the key goes from this browser straight to api.anthropic.com, never to AIRepo.
    const client = new Anthropic({ apiKey: p.key, dangerouslyAllowBrowser: true });
    const res = await client.beta.messages.parse({
      model: p.model,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      output_config: { effort: "medium", format: betaZodOutputFormat(StoryboardSchema) },
      messages: [{ role: "user", content: userBrief(p.brief) }],
    });
    if (res.stop_reason === "refusal") throw new Error("Claude declined this request. Try a different prompt.");
    if (res.stop_reason === "max_tokens") throw new Error("The storyboard was cut off. Try a shorter length.");
    if (!res.parsed_output) throw new Error("Claude's answer could not be read as a storyboard. Try again.");
    return clean(res.parsed_output);
  }
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${p.key}` },
    body: JSON.stringify({
      model: p.model,
      messages: [{ role: "system", content: SYSTEM }, { role: "user", content: userBrief(p.brief) }],
      response_format: { type: "json_schema", json_schema: { name: "storyboard", strict: true, schema: openaiSchema() } },
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.error?.message ?? `OpenAI error ${r.status}`);
  const msg = j?.choices?.[0]?.message;
  if (msg?.refusal) throw new Error(`OpenAI declined: ${msg.refusal}`);
  const parsed = StoryboardSchema.safeParse(JSON.parse(msg?.content ?? "{}"));
  if (!parsed.success) throw new Error("OpenAI's answer could not be read as a storyboard. Try again.");
  return clean(parsed.data);
}

/** Lists the chat models this OpenAI key can use, newest-looking first. */
export async function openaiModels(key: string): Promise<string[]> {
  const r = await fetch("https://api.openai.com/v1/models", { headers: { authorization: `Bearer ${key}` } });
  if (!r.ok) return [];
  const j = await r.json();
  return (j.data as { id: string; created: number }[])
    .filter((m) => /^(gpt-|o\d)/.test(m.id) && !/(audio|realtime|transcribe|tts|image|search|embedding|instruct)/.test(m.id))
    .sort((a, b) => b.created - a.created)
    .map((m) => m.id);
}
