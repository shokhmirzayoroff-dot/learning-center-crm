// Builds the Android / iOS app projects with Capacitor.
//   npm run app:android   → creates/updates android/ and opens Android Studio
//   npm run app:ios       → creates/updates ios/ and opens Xcode (macOS only)
// The app is a thin native shell around your hosted website (APP_SERVER_URL),
// so phones always show the latest version without a store update.
// App name and id come from src/config/brand.js.
import { execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { BRAND } from "../src/config/brand.js";

const platform = process.argv[2];
if (platform !== "android" && platform !== "ios") {
  console.error("Usage: node scripts/app.js android|ios");
  process.exit(1);
}

const serverUrl = (process.env.APP_SERVER_URL ?? "").trim().replace(/\/+$/, "");
if (!/^https?:\/\/.+/.test(serverUrl)) {
  console.error(
    "Set APP_SERVER_URL in .env.local to your hosted site, e.g. APP_SERVER_URL=https://crm.example.uz\n" +
      "(http://<your-computer-IP>:3000 works for testing on the same Wi-Fi.)",
  );
  process.exit(1);
}

const config = {
  appId: BRAND.appId,
  appName: BRAND.appName,
  // Shown only when the server can't be reached (mobile/www/index.html).
  webDir: "mobile/www",
  server: {
    url: serverUrl,
    // Plain http is allowed only for testing on a local network.
    cleartext: serverUrl.startsWith("http://"),
    errorPath: "index.html",
  },
  backgroundColor: BRAND.splashColor,
};
writeFileSync("capacitor.config.json", JSON.stringify(config, null, 2) + "\n");
console.log(`capacitor.config.json: ${BRAND.appName} (${BRAND.appId}) → ${serverUrl}`);

// Keep the offline screen's logo in sync with the brand.
const offline = "mobile/www/index.html";
writeFileSync(offline, readFileSync(offline, "utf8").replace(/<div class="mark">.*?<\/div>/, `<div class="mark">${BRAND.mark}</div>`));

const run = (cmd) => {
  console.log(`> ${cmd}`);
  execSync(cmd, { stdio: "inherit" });
};

if (!existsSync(platform)) run(`npx cap add ${platform}`);
run(`npx cap sync ${platform}`);
if (!process.argv.includes("--no-open")) run(`npx cap open ${platform}`);
