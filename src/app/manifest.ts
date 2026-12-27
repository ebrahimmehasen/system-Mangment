import type { MetadataRoute } from "next";

/** Lets phones install the system as a full-screen app, and app wrappers read its name and icons. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "404 LEGEND — نظام الإدارة الداخلي",
    short_name: "404 LEGEND",
    lang: "ar",
    dir: "rtl",
    start_url: "/",
    display: "standalone",
    background_color: "#08090d",
    theme_color: "#0f1117",
    icons: [
      { src: "/brand/mark-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/mark-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
