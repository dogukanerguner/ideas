import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

type Row = { title: string; sub?: string; right?: string; color?: string; selected?: boolean };

/** A command-palette panel rendered as an image. */
/* The bundled Geist font covers Latin, Latin-1 and Latin Extended (Turkish ş ğ ı İ) plus common punctuation.
   Drop anything else (emoji, CJK, ★) so satori never falls back to a remote font fetch. */
const ascii = (s?: string) => (s ?? "").replace(/[^\x20-\x7E\u00A0-\u024F\u2010-\u2027\u2190-\u2193]/g, "").replace(/\s+/g, " ").trim();

const MARK = `data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stop-color="#ff8a6b"/><stop offset="1" stop-color="#e2444f"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><path d="M23.5 30 V20.5 A8.5 8 0 0 1 40.5 20.5 V30" fill="none" stroke="#1a0b0b" stroke-width="3.6" stroke-linecap="round"/><path d="M19.2 25 H44.8 A2.6 2.6 0 0 1 47.4 27.4 L49.6 50.6 A3.2 3.2 0 0 1 46.4 54 H17.6 A3.2 3.2 0 0 1 14.4 50.6 L16.6 27.4 A2.6 2.6 0 0 1 19.2 25 Z" fill="#1a0b0b"/><path d="M32 32.8 C33.148 38.54 34.46 39.852 40.2 41 C34.46 42.148 33.148 43.46 32 49.2 C30.852 43.46 29.54 42.148 23.8 41 C29.54 39.852 30.852 38.54 32 32.8Z" fill="#ff8a6b"/><circle cx="23.5" cy="30" r="1.9" fill="#ff8a6b"/><circle cx="40.5" cy="30" r="1.9" fill="#ff8a6b"/></svg>').toString("base64")}`;

export function paletteOg(input: { query: string; rows: Row[]; footer: string; hint?: string }) {
  const query = ascii(input.query);
  const footer = ascii(input.footer);
  const rows = input.rows.map((r) => ({ ...r, title: ascii(r.title), sub: ascii(r.sub), right: ascii(r.right) }));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(180deg,#1a1b23,#12131a)", fontFamily: "sans-serif" }}>
        <div style={{ position: "absolute", top: -200, left: 300, width: 600, height: 400, borderRadius: 400, background: "rgba(255,99,99,0.10)", filter: "blur(80px)", display: "flex" }} />
        <div style={{ width: 960, display: "flex", flexDirection: "column", background: "#1e1f26", border: "1px solid rgba(255,255,255,.14)", borderRadius: 22, boxShadow: "0 40px 120px rgba(0,0,0,.6)", overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", height: 104, padding: "0 36px", borderBottom: "1px solid rgba(255,255,255,.08)", fontSize: 40, color: "#f2f2f5", letterSpacing: -1 }}>
            <div style={{ width: 14, height: 46, background: "#ff6363", borderRadius: 3, marginRight: 22, display: "flex" }} />
            <div style={{ display: "flex", flex: 1, overflow: "hidden", whiteSpace: "nowrap" }}>{query}</div>
            <div style={{ display: "flex", fontSize: 24, color: "rgba(242,242,245,.55)", border: "1px solid rgba(255,255,255,.18)", borderRadius: 8, padding: "4px 12px" }}>/</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", padding: "14px 18px" }}>
            {rows.map((r, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", height: 78, padding: "0 18px", borderRadius: 14, background: r.selected ? "rgba(255,255,255,.08)" : "transparent", position: "relative" }}>
                {r.selected && <div style={{ position: "absolute", left: 0, top: 16, bottom: 16, width: 6, background: "#ff6363", borderRadius: 4, display: "flex" }} />}
                <div style={{ width: 46, height: 46, borderRadius: 12, background: r.color ?? "#34353f", marginRight: 22, display: "flex" }} />
                <div style={{ display: "flex", fontSize: 30, color: "#f2f2f5", fontWeight: 600, marginRight: 18, whiteSpace: "nowrap" }}>{r.title}</div>
                <div style={{ display: "flex", flex: 1, fontSize: 25, color: "rgba(242,242,245,.55)", overflow: "hidden", whiteSpace: "nowrap" }}>{r.sub ?? ""}</div>
                {r.right && <div style={{ display: "flex", fontSize: 22, color: "rgba(242,242,245,.7)", border: "1px solid rgba(255,255,255,.18)", borderRadius: 8, padding: "4px 12px", marginLeft: 16 }}>{r.right}</div>}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 64, padding: "0 32px", borderTop: "1px solid rgba(255,255,255,.08)", background: "rgba(0,0,0,.2)", fontSize: 22, color: "rgba(242,242,245,.55)" }}>
            <div style={{ display: "flex", alignItems: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={MARK} width={30} height={30} alt="" style={{ marginRight: 12 }} />
              {footer}
            </div>
            <div style={{ display: "flex" }}>{ascii(input.hint) || "Open  |  Actions"}</div>
          </div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
