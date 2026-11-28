"use client";
/* Sepo (sepet + repo): the AIRepo mascot, a shopping bag that shops for your AI agent. Same rig and poses as İdi. */
import IdiLive from "./IdiLive";
import type { IdiProps } from "./Idi";

export default function Sepo(p: Omit<IdiProps, "lt" | "body">) {
  return <IdiLive {...p} body="bag" />;
}
