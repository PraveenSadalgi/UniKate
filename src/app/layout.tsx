import type { Metadata } from "next";
import { PlatformSplashScreen } from "@/components/ui/platform-splash-screen";
import { ThemeProvider } from "@/components/ui/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "UniKate — From Learning to Getting Hired, Unified.",
  description:
    "Unified AI-powered education-to-employment ecosystem. Learn visually. Verify effortlessly. Hire fairly.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body
        className="min-h-full flex flex-col bg-[#F8FAFC] text-[#0F172A] font-sans"
        suppressHydrationWarning
      >
        <ThemeProvider>
          <PlatformSplashScreen />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
