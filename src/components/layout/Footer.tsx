import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import {
  BRAND_NAME,
  SALE_NAME,
  SUPPORT_EMAIL,
  SUPPORT_HOTLINE,
} from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-14 border-t border-[#26262E] bg-[#0D0D10]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div>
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

          <div>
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

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Liên hệ 24/7
            </h4>
            <ul className="mt-2.5 space-y-2 text-xs text-zinc-400">
              <li className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-zinc-500" />
                {SUPPORT_HOTLINE} ({SALE_NAME})
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-zinc-500" />
                {SUPPORT_EMAIL}
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                TP. Hồ Chí Minh, Việt Nam
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-[#1E1E24] pt-4 text-center text-[11px] text-zinc-500">
          © 2026 {BRAND_NAME} • ehome.id.vn. Hệ thống tìm phòng trọ &amp; đặt lịch xem phòng 24/7.
        </div>
      </div>
    </footer>
  );
}
