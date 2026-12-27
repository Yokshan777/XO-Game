import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import {
  ThemeProvider,
  THEME_INIT_SCRIPT,
} from "@/components/layout/ThemeProvider";
import { Navbar } from "@/components/layout/Navbar";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { Footer } from "@/components/layout/Footer";
import { ThemeWipe } from "@/components/layout/ThemeWipe";
import "@/styles/globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "If u can — Multiplayer Tic-Tac-Toe",
    template: "%s · If u can",
  },
  description:
    "Play real-time three-mark Tic-Tac-Toe with friends across devices, complete with persistent rooms, integrated chat, and leaderboards.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3eee7" },
    { media: "(prefers-color-scheme: dark)", color: "#1e2432" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        <ThemeProvider>
          <AuthProvider>
            <Navbar />
            <ThemeWipe>
              <main className="flex-1">{children}</main>
              <Footer />
            </ThemeWipe>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
