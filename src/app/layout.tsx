import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.ehome.id.vn"),
  title: {
    default: "eHome | Tìm phòng trọ & Đặt lịch xem phòng 24/7",
    template: "%s | eHome",
  },
  description:
    "eHome (ehome.id.vn) – Hệ thống tìm phòng trọ, studio, căn hộ dịch vụ tại TP.HCM. Hình ảnh thực tế, phí dịch vụ minh bạch, đặt lịch xem phòng trực tuyến 24/7.",
  openGraph: {
    title: "eHome | Tìm phòng trọ & Đặt lịch xem phòng 24/7",
    description:
      "Tìm phòng trọ nhanh tại Tân Bình, Phú Nhuận và TP.HCM. Đặt lịch xem phòng miễn phí 24/7 cùng eHome.",
    url: "https://www.ehome.id.vn",
    siteName: "eHome",
    locale: "vi_VN",
    type: "website",
    images: [
      {
        url: "/logo-ehome.jpg",
        width: 500,
        height: 500,
        alt: "E-Home Logo",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} h-full antialiased dark`}
    >
      <body className="flex min-h-full flex-col bg-[#0A0A0C] text-[#FAFAFA] font-sans">
        <ToastProvider>
          <AuthProvider>
            <Suspense
              fallback={
                <header className="sticky top-0 z-40 h-14 border-b border-[#26262E] bg-[#0A0A0C]/90 sm:h-16" />
              }
            >
              <Header />
            </Suspense>
            <main className="flex-1">{children}</main>
            <Footer />
            <Suspense fallback={null}>
              <ChatWidget />
            </Suspense>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
