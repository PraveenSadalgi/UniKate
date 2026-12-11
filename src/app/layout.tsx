import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UniKate — Learn. Verify. Get Hired.",
  description: "The unified AI learning, verified portfolio, and smart recruitment ecosystem.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
