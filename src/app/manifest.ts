import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ききちょこ",
    short_name: "ききちょこ",
    description: "飲んだお酒を写真で記録するアプリ",
    lang: "ja",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f6f7",
    theme_color: "#f3f6f7",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
