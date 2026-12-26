import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { PORTFOLIO } from "@/data/portfolio";
import { THEME_INIT_SCRIPT, ThemeProvider } from "@/components/ThemeProvider";
import { MotionController } from "@/components/MotionController";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CurtainLoader } from "@/components/CurtainLoader";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import { ScrollRail } from "@/components/ScrollRail";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: PORTFOLIO.metadata.title,
  description: PORTFOLIO.metadata.description,
  openGraph: {
    title: PORTFOLIO.metadata.title,
    description: PORTFOLIO.metadata.description,
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="light"
      data-scroll-behavior="smooth"
      className={manrope.variable}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 btn-primary"
        >
          Skip to content
        </a>
        <ThemeProvider>
          <MotionController>
            <CurtainLoader />
            <AnalyticsTracker />
            <Header />
            <ScrollRail />
            <main id="main">{children}</main>
            <Footer />
          </MotionController>
        </ThemeProvider>
      </body>
    </html>
  );
}
