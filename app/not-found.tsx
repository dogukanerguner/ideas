import Link from "next/link";
import Sepo from "@/components/brand/Sepo";

export default function NotFound() {
  return (
    <main className="wrap" style={{ textAlign: "center", padding: "60px 16px" }}>
      <Sepo pose="shrug" size={200} />
      <h1 style={{ marginTop: 10 }}>This shelf is empty.</h1>
      <p className="muted">Sepo checked every aisle. Search the store, or stock the repo you were looking for.</p>
      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 16 }}>
        <Link className="btn btn-accent" href="/">Search AIRepo</Link>
        <Link className="btn" href="/add">Add a repo</Link>
      </div>
    </main>
  );
}
