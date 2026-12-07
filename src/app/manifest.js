// Web app manifest (served at /manifest.webmanifest): makes the site installable
// on Android, iOS and desktop as a standalone app.
export default function manifest() {
  return {
    name: "Learning Center CRM",
    short_name: "LC CRM",
    description: "Groups, attendance, homework, grades and payments for learning centers.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f4f6fb",
    theme_color: "#4f46e5",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
