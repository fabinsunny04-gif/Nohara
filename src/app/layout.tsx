import type { Metadata } from "next";
import { Manrope, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Navbar } from "@/components/Navbar";
import { BagDrawerHost } from "@/components/BagDrawerHost";
import { Footer } from "@/components/Footer";
import {
  getStorefrontData,
  toStoreContextProducts,
} from "@/lib/store-data";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://nohara.in"
  ),
  title: "Nohara by Kezeiah | Tailored Short Kurtis and Contemporary Ethnic Wear",
  description:
    "Explore artisan block printed short kurtis featuring sculpted corset backs, flared bell sleeves, and noodle strap silhouettes crafted by Nohara by Kezeiah.",
  openGraph: {
    title: "Nohara by Kezeiah | Rooted but never basic",
    description:
      "Tailored short kurtis featuring heritage Indian prints, adjustable corset backs, and flared bell sleeves built for modern everyday wear.",
    images: [
      {
        url: "/brand/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Nohara by Kezeiah brand crest and wordmark",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Nohara by Kezeiah | Tailored Short Kurtis",
    description:
      "Structured short kurtis featuring artisan prints, corset backs, and flared bell sleeves.",
    images: ["/brand/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const storefront = await getStorefrontData();

  return (
    <html
      lang="en"
      className={`${manrope.variable} ${cormorant.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FFFFFF] text-[#141211]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-sm focus:bg-[#42050A] focus:text-[#FAF8F5] button-sm"
        >
          Skip to content
        </a>
        <Providers
          initialProducts={toStoreContextProducts(storefront.products)}
          initialSettings={storefront.settings}
          initialSizeGuide={storefront.sizeGuideRows}
          initialProfile={null}
        >
          <Navbar />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
          <BagDrawerHost />
        </Providers>
      </body>
    </html>
  );
}
