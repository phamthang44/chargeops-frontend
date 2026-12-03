import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import { I18nProvider } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import "./globals.css";

const SITE_URL = "https://chargeops.online";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ChargeOps · Đặt chỗ trạm sạc xe điện tại Việt Nam",
    template: "%s · ChargeOps",
  },
  description:
    "ChargeOps giúp tài xế xe điện tìm trạm, đặt khung giờ và check-in QR. Chủ trạm có thể quản lý thông tin trạm và đặt chỗ trên Web Console.",
  keywords: [
    "trạm sạc xe điện",
    "đặt chỗ sạc xe điện",
    "sạc ô tô điện",
    "trạm sạc gần đây",
    "sạc xe điện VinFast",
    "ChargeOps",
  ],
  authors: [{ name: "ChargeOps" }],
  alternates: { canonical: SITE_URL },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    url: SITE_URL,
    siteName: "ChargeOps",
    title: "ChargeOps · Đặt chỗ trạm sạc xe điện tại Việt Nam",
    description:
      "Tìm trạm sạc, đặt khung giờ và check-in bằng QR với ChargeOps.",
  },
  twitter: {
    card: "summary_large_image",
    title: "ChargeOps · Đặt chỗ trạm sạc xe điện",
    description: "Tìm trạm sạc, đặt khung giờ và check-in bằng QR với ChargeOps.",
  },
  icons: { icon: "/icon.svg", apple: "/apple-icon" },
  appleWebApp: { capable: true, title: "ChargeOps", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#10B981",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <head>
        <noscript>
          <style>{`.reveal{opacity:1 !important;transform:none !important;}`}</style>
        </noscript>
      </head>
      <body className="font-sans antialiased">
        <I18nProvider>
          {children}
          <LanguageSwitcher variant="floating" className="lang-floating" />
        </I18nProvider>
      </body>
    </html>
  );
}

