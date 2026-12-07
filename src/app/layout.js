import "./globals.css";
import { getLocale, getT } from "@/i18n";
import { getTheme } from "@/lib/theme";

export async function generateMetadata() {
  const t = await getT();
  return {
    title: { default: t("appName"), template: `%s · ${t("appName")}` },
  };
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }) {
  const locale = await getLocale();
  const theme = await getTheme();

  return (
    <html lang={locale} data-theme={theme} className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-bg text-fg">
        {children}
      </body>
    </html>
  );
}
