"""Vendor explainer-video (MIT, doorlessai) runtime + 3 parameterized templates into public/studio/ev/.
Usage: python3 scripts/vendor-ev.py <path-to-explainer-video-clone>"""
import pathlib, re, shutil, sys
if len(sys.argv) < 2: sys.exit("usage: python3 scripts/vendor-ev.py <path-to-explainer-video-clone>")
SRC = pathlib.Path(sys.argv[1])
DST = pathlib.Path(__file__).resolve().parents[1] / "public" / "studio" / "ev"
(DST / "runtime").mkdir(parents=True, exist_ok=True); (DST / "vendor").mkdir(exist_ok=True); (DST / "t").mkdir(exist_ok=True)

def fix_imports(s, depth):
    up = "../" if depth else "./"
    s = s.replace('"/core/runtime/', f'"{up}runtime/'.replace("./runtime/", "./") if not depth else f'"../runtime/')
    s = s.replace("'/core/runtime/", "'../runtime/")
    s = s.replace('"/node_modules/three/build/three.module.js"', '"../vendor/three.module.js"')
    s = s.replace('"/node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js"', '"../vendor/RoundedBoxGeometry.js"')
    return s

for f in (SRC / "core" / "runtime").glob("*.js"):
    (DST / "runtime" / f.name).write_text(fix_imports(f.read_text(), 1))
shutil.copy(SRC / "node_modules/three/build/three.module.js", DST / "vendor/three.module.js")
rb = (SRC / "node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js").read_text().replace("from 'three'", "from './three.module.js'")
(DST / "vendor/RoundedBoxGeometry.js").write_text(rb)
shutil.copy(SRC / "LICENSE", DST / "LICENSE")
shutil.copy(SRC / "node_modules/three/LICENSE", DST / "vendor/THREE-LICENSE")
(DST / "NOTICE.md").write_text("Runtime and templates adapted from doorlessai/explainer-video (MIT, https://github.com/doorlessai/explainer-video).\nthree.js (MIT) in vendor/. Templates in t/ are AIRepo's parameterized copies: text comes from ?p=<base64url JSON>.\n")

P = """const __P = (() => { try { const r = new URLSearchParams(location.search).get("p"); if (!r) return {}; const b = r.replace(/-/g, "+").replace(/_/g, "/"); const bin = atob(b + "=".repeat((4 - b.length % 4) % 4)); return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))); } catch { return {}; } })();
const __S = (v, d, n = 60) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : d);
"""
def sub(s, old, new, count=1):
    assert old in s, f"missing: {old[:60]}"
    return s.replace(old, new, count)
def after_imports(s):
    # insert before the first top-level statement after the module's import block
    import re as _re
    body = s.index('<script type="module">')
    m = _re.compile(r"^\s*(const|let|function|stage\.|st\.)", _re.M).search(s, body)
    return s[:m.start()] + P + s[m.start():]

# kinetic: 1–4 beats of two lines
k = fix_imports((SRC / "custom/clip-launch/index.html").read_text(), 1)
k = after_imports(k)
m = re.search(r"  const DURATION = 6\.4;\n  const BEATS = \[\n(.*?)\n  \];\n", k, re.S)
k = k[:m.start()] + """  const __PAL = [
    { bg: "#BEF264", fg: "#09090B", slab: "#FFFFFF", accent: "#09090B", l2c: "#09090B" },
    { bg: "#2563EB", fg: "#FFFFFF", slab: "#09090B", accent: "#BEF264", l2c: "#FFFFFF" },
    { bg: "#09090B", fg: "#FFFFFF", slab: "#BEF264", accent: "#FB7185", l2c: "#09090B" },
    { bg: "#FB7185", fg: "#09090B", slab: "#FFFFFF", accent: "#09090B", l2c: "#09090B" },
  ];
  const __B = (Array.isArray(__P.beats) && __P.beats.length ? __P.beats : [{ l1: "KAMERA", l2: "YOK." }, { l1: "VİDEO MODELİ", l2: "YOK." }, { l1: "SADECE", l2: "KOD." }]).slice(0, 4);
  const __BEAT = Math.min(4, Math.max(1.2, Number(__P.beat) || 2));
  const DURATION = __B.length * __BEAT + 0.4;
  const BEATS = __B.map((b, i) => ({ start: i * __BEAT, end: i === __B.length - 1 ? DURATION : (i + 1) * __BEAT, l1: __S(b.l1, "", 18).toLocaleUpperCase(__P.lang || "tr"), l2: __S(b.l2, "", 14).toLocaleUpperCase(__P.lang || "tr"), ...__PAL[i % __PAL.length] }));
""" + k[m.end():]
k = sub(k, "drawCutTransition(stage, t, [2.0, 4.0],", "drawCutTransition(stage, t, BEATS.slice(1).map((b) => b.start),")
(DST / "t/kinetic.html").write_text(k)

# terminal: an agent prompt types, renders, done
c = fix_imports((SRC / "custom/clip-cli-bare/index.html").read_text(), 1)
c = after_imports(c)
c = sub(c, 'const PROMPT = "Bu konuyu 20 saniyelik animasyonlu videoya çevir";\nconst PROMPT_LINES = ["Bu konuyu 20 saniyelik", "animasyonlu videoya çevir"];',
 """const PROMPT = __S(__P.prompt, "Bu konuyu 20 saniyelik animasyonlu videoya çevir", 72);
const PROMPT_LINES = (() => { const w = PROMPT.split(/\\s+/), L = [""]; for (const x of w) { const cur = L[L.length - 1]; if ((cur + " " + x).trim().length > 24 && L.length < 3) L.push(x); else L[L.length - 1] = (cur + " " + x).trim(); } return L; })();
const __LBL = __S(__P.label, "ajan ›", 20), __BUSY = __S(__P.busy, "render ediliyor", 22), __DONEH = __S(__P.doneHead, "render tamam", 22), __DONE = __S(__P.done, "✓ video.mp4 hazır", 24);""")
c = sub(c, 'g.fillText("ajan ›", 65, 83, 1400);', 'g.fillText(__LBL, 65, 83, 1400);')
c = sub(c, 'g.fillText(done ? "render tamam" : "render ediliyor", 65, 83, 1400);', 'g.fillText(done ? __DONEH : __BUSY, 65, 83, 1400);')
c = sub(c, 'g.fillText(done ? "✓ video.mp4 hazır" :', 'g.fillText(done ? __DONE :')
(DST / "t/terminal.html").write_text(c)

# compare: a balance scale, heavy left vs light right
q = fix_imports((SRC / "custom/clip-cost/index.html").read_text(), 1)
q = after_imports(q)
q = sub(q, '[0.0, "Video başına maliyet", "README\'nin iddiası"],', '[0.0, __S(__P.title, "Video başına maliyet", 34), __S(__P.sub, "", 40)],')
q = sub(q, '[1.7, "AI video modeli: $5–30", "video başına (README\'ye göre)"],', '[1.7, __S(__P.leftLine, "AI video modeli: $5–30", 34), __S(__P.leftSub, "", 40)],')
q = sub(q, '[4.0, "Kodla: $0 API", "yerelde render, API ücreti yok"],', '[4.0, __S(__P.rightLine, "Kodla: $0 API", 34), __S(__P.rightSub, "", 40)],')
q = sub(q, 'g.fillText("$5–30",w/2,h*0.52);', 'g.fillText(__S(__P.leftBig, "$5–30", 8),w/2,h*0.52);')
q = sub(q, 'g.fillText("/ video",w/2,h*0.72);', 'g.fillText(__S(__P.leftSmall, "/ video", 12),w/2,h*0.72);')
q = sub(q, 'g.fillText("$0 API",w/2,h*0.63);', 'g.fillText(__S(__P.rightBig, "$0 API", 10),w/2,h*0.63);')
(DST / "t/compare.html").write_text(q)
print("vendored →", DST)
