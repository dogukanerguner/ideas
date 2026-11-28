import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
export default function manifest(): MetadataRoute.Manifest {
  return { name: SITE.title, short_name: "AIRepo", description: SITE.tagline, start_url: "/", display: "standalone", background_color: "#12131a", theme_color: "#12131a", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }, { src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }] };
}
