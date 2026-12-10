import "./globals.css";
import { getLocale, getT } from "@/i18n";
import { getTheme } from "@/lib/theme";
import ServiceWorker from "@/components/service-worker";
import DevScriptsCheck from "@/components/dev-scripts-check";
import Splash, { SPLASH_SCRIPT } from "@/components/splash";

export async function generateMetadata() {
  const t = await getT();
  return {
    title: { default: t("appName"), template: `%s · ${t("appName")}` },
    applicationName: t("appName"),
    // iOS: open from the home screen as a standalone app.
    appleWebApp: { capable: true, title: t("appName"), statusBarStyle: "default" },
  };
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  // Use the whole phone screen (behind the notch); pages add safe-area padding.
  viewportFit: "cover",
  themeColor: "#4f46e5",
};

export default async function RootLayout({ children }) {
  const locale = await getLocale();
  const theme = await getTheme();
  const t = await getT();

  return (
    // suppressHydrationWarning: the splash script may add data-splash before React loads.
    <html lang={locale} data-theme={theme} className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SPLASH_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-bg text-fg">
        <Splash name={t("appName")} />
        {children}
        <ServiceWorker />
        {process.env.NODE_ENV === "development" && <DevScriptsCheck text={t("dev.scriptsBlocked")} />}
      </body>
    </html>
  );
}
