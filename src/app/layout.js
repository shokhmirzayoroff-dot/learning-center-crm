import "./globals.css";
import { getLocale, getT } from "@/i18n";
import { getTheme } from "@/lib/theme";
import ServiceWorker from "@/components/service-worker";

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
  themeColor: "#4f46e5",
};

export default async function RootLayout({ children }) {
  const locale = await getLocale();
  const theme = await getTheme();

  return (
    <html lang={locale} data-theme={theme} className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-bg text-fg">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
