import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "@/styles/globals.css";
import { cookies } from "next/headers";
import { LocaleProvider } from "@/providers/locale-provider";
import { getT } from "@/lib/i18n/server";

const sans = Be_Vietnam_Pro({
  variable: "--font-sans",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: "ConstructHub", description: t("app.description") };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const t = await getT();
  const theme = (await cookies()).get("theme")?.value === "dark" ? "dark" : "light";

  return (
    <html lang={t.locale} className={`${sans.variable} ${theme} h-full bg-background antialiased`}>
      {/* Browser extensions add attributes to <body> before React loads; this ignores only those attribute differences. */}
      <body className="min-h-dvh flex flex-col" suppressHydrationWarning>
        <LocaleProvider locale={t.locale}>{children}</LocaleProvider>
        <Toaster theme={theme} richColors closeButton position="top-right" />
      </body>
    </html>
  );
}
