import "./globals.css";
import { getLocale, getT } from "@/i18n";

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

  return (
    <html lang={locale} className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        {children}
      </body>
    </html>
  );
}
