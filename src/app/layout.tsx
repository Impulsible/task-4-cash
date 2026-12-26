// src/app/layout.tsx
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Inter, Manrope, Playfair_Display } from "next/font/google";
import { Toaster } from "sonner";
import { AppProviders } from "@/components/providers/app-providers";
import { ScrollToTop } from "@/components/layout/scroll-to-top";
import "./globals.css";

// ── Headings: Manrope (Bold, Modern Geometric Sans) ──────────────────────────
const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
  weight: ["500", "600", "700", "800"],
});

// ── Body: Inter (Neutral, High-Legibility) ───────────────────────────────────
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
  fallback: ["system-ui", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
});

// ── Cursive Accent: Playfair Display for "Cash" branding ─────────────────────
const playfair = Playfair_Display({
  variable: "--font-cursive",
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
  weight: ["400", "600", "700"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://task-4-cash.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Task 4 Cash — Post a task. Get it done. Get paid.",
    template: "%s | Task 4 Cash",
  },
  description:
    "Task 4 Cash is Lagos' premier marketplace for everyday errands, skilled home trades, and professional work. Post tasks, hire verified taskers with BVN & NIN verification, and pay securely via Escrow Vault.",
  keywords: [
    "Task 4 Cash",
    "Lagos marketplace",
    "hire tasker Lagos",
    "artisan in Lagos",
    "home cleaning Lekki",
    "emergency plumbing Ikeja",
    "AC repair Victoria Island",
    "generator mechanic Yaba",
    "freelance Nigeria",
    "escrow payment Nigeria",
  ],
  authors: [{ name: "Task 4 Cash Operations Ltd", url: siteUrl }],
  creator: "Task 4 Cash",
  publisher: "Task 4 Cash",
  category: "marketplace",
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: siteUrl,
    siteName: "Task 4 Cash",
    title: "Task 4 Cash — Post a task. Get it done. Get paid.",
    description:
      "Find reliable help or earn doing tasks in Lagos. Verified taskers, secure escrow settlement, and transparent reviews.",
    images: [
      {
        url: "/favicon.png",
        width: 512,
        height: 512,
        alt: "Task 4 Cash Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Task 4 Cash — Post a task. Get it done. Get paid.",
    description:
      "Lagos' trusted marketplace for tasks & services. Post a task, hire verified taskers, and release payment only when satisfied.",
    images: ["/favicon.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png", sizes: "any" },
      { url: "/favicon.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon.png", sizes: "16x16", type: "image/png" },
    ],
    shortcut: ["/favicon.png"],
    apple: [
      { url: "/favicon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F8F6" },
    { media: "(prefers-color-scheme: dark)", color: "#172B3A" },
  ],
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: "Task 4 Cash",
      url: siteUrl,
      slogan: "Post a task. Get it done. Get paid.",
      logo: `${siteUrl}/favicon.png`,
      description:
        "Two-sided verified task and services marketplace operating across Lagos, Nigeria.",
      areaServed: {
        "@type": "City",
        name: "Lagos",
        addressCountry: "NG",
      },
      contactPoint: [
        {
          "@type": "ContactPoint",
          email: "support@task4cash.ng",
          contactType: "customer service",
          areaServed: "NG",
          availableLanguage: ["English", "Yoruba", "Pidgin"],
        },
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "Task 4 Cash",
      url: siteUrl,
      publisher: { "@id": `${siteUrl}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: `${siteUrl}/tasks?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en-NG"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${manrope.variable} ${inter.variable} ${playfair.variable}`}
    >
      <head>
        {/* Explicit direct icon link tags for instant browser recognition */}
        <link rel="icon" href="/favicon.png" type="image/png" sizes="any" />
        <link rel="shortcut icon" href="/favicon.png" type="image/png" />
        <link rel="apple-touch-icon" href="/favicon.png" sizes="180x180" />

        {/* Safe JSON-LD Schema in <head> to prevent body hydration warnings */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-cream font-sans text-ink antialiased selection:bg-brand/10 selection:text-brand">
        {/* Automatic scroll restoration to top on all page transitions */}
        <Suspense fallback={null}>
          <ScrollToTop />
        </Suspense>

        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <AppProviders>
          {children}
          <Toaster
            richColors
            closeButton
            position="top-right"
            toastOptions={{
              style: { fontFamily: "var(--font-inter)" },
            }}
          />
        </AppProviders>
      </body>
    </html>
  );
}