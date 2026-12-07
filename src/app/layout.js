import "./globals.css";

export const metadata = {
  title: "Learning Center CRM",
  description: "Mini CRM for learning centers: students, groups and payments.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        {children}
      </body>
    </html>
  );
}
