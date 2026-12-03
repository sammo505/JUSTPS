import type { Metadata, Viewport } from "next";
import "./globals.css";
import Loader from "@/components/Loader";
import { RevealObserver } from "@/components/fx";
import { themeInitScript } from "@/lib/themes";

export const metadata: Metadata = {
  title: "JUSTPS — JUST Photographic Society",
  description:
    "JUST Photographic Society — framing the unseen, one shutter at a time.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://justps-web.vercel.app"),
  icons: {
    icon: "/logo-dark.png",
    apple: "/logo-dark.png",
  },
  openGraph: {
    title: "JUSTPS — JUST Photographic Society",
    description:
      "JUST Photographic Society — framing the unseen, one shutter at a time.",
    images: [{ url: "/og-image-v2.png", width: 1200, height: 630, alt: "JUSTPS logo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "JUSTPS — JUST Photographic Society",
    description:
      "JUST Photographic Society — framing the unseen, one shutter at a time.",
    images: ["/og-image-v2.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#080b18",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://api.fontshare.com" />
        {supabaseUrl && <link rel="preconnect" href={supabaseUrl} crossOrigin="" />}
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=cabinet-grotesk@500,700,800&f[]=satoshi@400,500,700,900&display=swap"
        />
      </head>
      <body className="bg-bg text-ink antialiased" suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript() }} />
        <Loader />
        {children}
        <RevealObserver />
      </body>
    </html>
  );
}
