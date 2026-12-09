// Web app manifest (served at /manifest.webmanifest): makes the site installable
// on Android, iOS and desktop as a standalone app.
import { BRAND } from "@/config/brand";

export default function manifest() {
  return {
    name: BRAND.fullName,
    short_name: BRAND.appName,
    description: "Groups, attendance, homework, grades and payments for learning centers.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: BRAND.splashColor,
    theme_color: "#4f46e5",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
