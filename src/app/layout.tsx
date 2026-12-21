import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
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
  title: "Noir Stay | Tìm phòng trọ & Đặt lịch xem phòng 24/7",
  description:
    "Nền tảng tìm phòng trọ, studio, duplex tối giản tông đen – bạc – xám. Lọc phòng nhanh theo quận, khoảng giá và đặt lịch xem phòng trực tuyến 24/7.",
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
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
