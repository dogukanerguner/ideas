"use client";

import type { Lang, Voiced, Word } from "./schema";

export type Voice = { id: string; name: string };

/** ElevenLabs premade voices that every account can use (multilingual model speaks Turkish too). */
export const PREMADE: Voice[] = [
  { id: "21m00Tcm4TlvDq8ikWAM", name: "Rachel" },
  { id: "pNInz6obpgDQGcFmaJgB", name: "Adam" },
  { id: "EXAVITQu4vr4xnSDxMaL", name: "Sarah" },
  { id: "TX3LPaxmHKxFdv7VOQHJ", name: "Liam" },
];

export async function listVoices(key: string): Promise<Voice[]> {
  const r = await fetch("https://api.elevenlabs.io/v1/voices", { headers: { "xi-api-key": key } });
  if (!r.ok) throw new Error(r.status === 401 ? "ElevenLabs key was rejected." : `ElevenLabs error ${r.status}`);
  const j = await r.json();
  return (j.voices as { voice_id: string; name: string }[]).map((v) => ({ id: v.voice_id, name: v.name }));
}

type Alignment = { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };

function toWords(al: Alignment | null | undefined): Word[] {
  if (!al) return [];
  const out: Word[] = [];
  let cur: Word | null = null;
  al.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) { if (cur) out.push(cur); cur = null; return; }
    if (!cur) cur = { w: "", s: al.character_start_times_seconds[i], e: 0 };
    cur.w += ch;
    cur.e = al.character_end_times_seconds[i];
  });
  if (cur) out.push(cur);
  return out;
}

function audioDuration(url: string): Promise<number> {
  return new Promise((res, rej) => {
    const a = new Audio();
    a.preload = "metadata";
    a.onloadedmetadata = () => res(a.duration);
    a.onerror = () => rej(new Error("Could not read the voice audio."));
    a.src = url;
  });
}

/** One narration line → MP3 blob URL + word timings. The key goes from this browser straight to ElevenLabs. */
export async function speak(p: { key: string; voice: string; text: string; lang: Lang }): Promise<Voiced> {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(p.voice)}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": p.key, "content-type": "application/json" },
    body: JSON.stringify({ text: p.text, model_id: "eleven_multilingual_v2", language_code: p.lang, voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.2 } }),
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    const msg = j?.detail?.message ?? j?.detail ?? "";
    throw new Error(r.status === 401 ? "ElevenLabs key was rejected." : `ElevenLabs error ${r.status}${msg ? `: ${typeof msg === "string" ? msg : JSON.stringify(msg)}` : ""}`);
  }
  const j = await r.json();
  const bytes = Uint8Array.from(atob(j.audio_base64), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
  const words = toWords(j.normalized_alignment ?? j.alignment);
  const dur = await audioDuration(url).catch(() => words.at(-1)?.e ?? 2);
  return { url, dur, words };
}
