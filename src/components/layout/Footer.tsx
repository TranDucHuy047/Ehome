import Link from "next/link";
import { ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import {
  BRAND_NAME,
  COMPANY_ADDRESS,
  COMPANY_MAP_EMBED_URL,
  COMPANY_MAP_LINK_URL,
  SALE_NAME,
  SUPPORT_EMAIL,
  SUPPORT_HOTLINE,
} from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-14 border-t border-[#26262E] bg-[#0D0D10]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand */}
          <div className="lg:col-span-3">
            <div className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-ehome.jpg"
                alt="E-Home"
                className="h-8 w-8 shrink-0 rounded-lg border border-zinc-700/80 bg-white object-contain p-0.5"
              />
              <span className="text-sm font-bold tracking-[0.14em] text-zinc-100">
                {BRAND_NAME}
              </span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-zinc-400">
              Hệ thống tìm kiếm phòng trọ, studio và căn hộ dịch vụ hoạt động 24/7. Đặt lịch xem phòng trực tuyến nhanh chóng, minh bạch.
            </p>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Điều hướng
            </h4>
            <ul className="mt-2.5 space-y-1.5 text-xs text-zinc-400">
              <li>
                <Link href="/" className="transition hover:text-zinc-100">
                  Danh sách phòng
                </Link>
              </li>
              <li>
                <Link href="/my-bookings" className="transition hover:text-zinc-100">
                  Lịch hẹn của tôi
                </Link>
              </li>
              <li>
                <Link href="/auth" className="transition hover:text-zinc-100">
                  Đăng nhập / Đăng ký
                </Link>
              </li>
              <li>
                <Link href="/admin" className="transition hover:text-zinc-100">
                  Trang quản trị Sale
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Liên hệ 24/7
            </h4>
            <ul className="mt-2.5 space-y-2 text-xs text-zinc-400">
              <li>
                <a
                  href={`tel:${SUPPORT_HOTLINE.replace(/\./g, "")}`}
                  className="flex items-center gap-2 transition hover:text-zinc-100"
                >
                  <Phone className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                  <span>
                    {SUPPORT_HOTLINE} ({SALE_NAME})
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="flex items-center gap-2 transition hover:text-zinc-100"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                  <span>{SUPPORT_EMAIL}</span>
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                <div className="space-y-1">
                  <span className="block leading-snug text-zinc-300">
                    {COMPANY_ADDRESS}
                  </span>
                  <a
                    href={COMPANY_MAP_LINK_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 underline-offset-2 transition hover:text-zinc-100 hover:underline"
                  >
                    Chỉ đường Google Maps
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </li>
            </ul>
          </div>

          {/* Embedded Google Maps */}
          <div className="sm:col-span-2 lg:col-span-4">
            <div className="overflow-hidden rounded-xl border border-[#26262E] bg-[#141418]">
              <iframe
                title="Bản đồ vị trí eHome – 109 Cộng Hòa, Tân Bình, TP.HCM"
                src={COMPANY_MAP_EMBED_URL}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                className="block h-44 w-full border-0 grayscale-[20%] contrast-[105%] transition duration-300 hover:grayscale-0 sm:h-48"
              />
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-[#1E1E24] pt-4 text-center text-[11px] text-zinc-500">
          © 2026 {BRAND_NAME} • ehome.id.vn. Hệ thống tìm phòng trọ &amp; đặt lịch xem phòng 24/7.
        </div>
      </div>
    </footer>
  );
}
