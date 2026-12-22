"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CalendarClock,
  ChevronRight,
  HelpCircle,
  Home,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  Phone,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  BOOKING_STATUS_META,
  SALE_NAME,
  SUPPORT_HOTLINE,
  SUPPORT_ZALO,
} from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { BookingStatus } from "@/types/database";

interface HeaderNotification {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  unread: boolean;
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, loading, isAdmin, signOut, isConfigured } = useAuth();
  const { showToast } = useToast();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openPopover, setOpenPopover] = useState<"help" | "bell" | "account" | null>(null);
  const [notifications, setNotifications] = useState<HeaderNotification[]>([]);
  const rightActionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;

    const loadRealNotifications = async () => {
      if (!profile || !isConfigured) {
        if (active) setNotifications([]);
        return;
      }

      const supabase = createClient();
      if (!supabase) return;

      if (isAdmin) {
        const { data } = await supabase
          .from("bookings")
          .select("id, customer_name, viewing_date, time_slot, status")
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(5);

        if (!active) return;
        const rows = (data ?? []) as {
          id: string;
          customer_name: string;
          viewing_date: string;
          time_slot: string;
          status: BookingStatus;
        }[];
        setNotifications(
          rows.map((b) => ({
            id: b.id,
            title: `Khách ${b.customer_name} chờ xác nhận`,
            subtitle: `${b.time_slot} • ${formatDate(b.viewing_date)}`,
            href: "/admin",
            unread: true,
          }))
        );
      } else {
        const { data } = await supabase
          .from("bookings")
          .select("id, viewing_date, time_slot, status")
          .eq("user_id", profile.id)
          .order("created_at", { ascending: false })
          .limit(5);

        if (!active) return;
        const rows = (data ?? []) as {
          id: string;
          viewing_date: string;
          time_slot: string;
          status: BookingStatus;
        }[];
        setNotifications(
          rows.map((b) => ({
            id: b.id,
            title: `Lịch hẹn: ${BOOKING_STATUS_META[b.status]?.label ?? b.status}`,
            subtitle: `${b.time_slot} • ${formatDate(b.viewing_date)}`,
            href: "/my-bookings",
            unread: b.status === "pending" || b.status === "confirmed",
          }))
        );
      }
    };

    void loadRealNotifications();
    return () => {
      active = false;
    };
  }, [profile, isAdmin, isConfigured]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (rightActionsRef.current && !rightActionsRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    setOpenPopover(null);
    setDrawerOpen(false);
    showToast("Đã đăng xuất khỏi tài khoản.", "info");
    router.push("/");
  };

  const initials = profile?.full_name
    ? profile.full_name
        .trim()
        .split(/\s+/)
        .slice(-2)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("")
    : "U";

  const navItems = [
    { href: "/", label: "Tìm phòng trọ", icon: Home },
    { href: "/my-bookings", label: "Lịch hẹn của tôi", icon: CalendarClock },
    ...(isAdmin
      ? [{ href: "/admin", label: "Quản trị hệ thống", icon: ShieldCheck }]
      : []),
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#26262E] bg-[#0A0A0C]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-6">
          {/* Left: Menu button + Brand */}
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#26262E] bg-[#141418] text-zinc-200 transition hover:border-zinc-500 hover:bg-[#1C1C22] hover:text-white"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link
              href="/"
              className="flex min-w-0 items-center gap-2 transition hover:opacity-90"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-ehome.jpg"
                alt="E-Home"
                className="h-9 w-9 shrink-0 rounded-lg border border-zinc-700/80 bg-white object-contain p-0.5 shadow-sm"
              />
              <div className="min-w-0">
                <span className="block truncate text-sm font-bold tracking-[0.14em] text-zinc-100 sm:text-base">
                  {BRAND_NAME}
                </span>
                <span className="hidden text-[10px] tracking-[0.16em] text-zinc-500 sm:block">
                  {BRAND_TAGLINE}
                </span>
              </div>
            </Link>
          </div>

          {/* Right: Help, Notification (with green dot), Avatar/Auth */}
          <div ref={rightActionsRef} className="relative flex items-center gap-1.5 sm:gap-2">
            {/* Help */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setOpenPopover((prev) => (prev === "help" ? null : "help"))
                }
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#26262E] bg-[#141418] text-zinc-300 transition hover:border-zinc-500 hover:bg-[#1C1C22] hover:text-white"
                aria-label="Trợ giúp"
              >
                <HelpCircle className="h-[18px] w-[18px]" />
              </button>

              {openPopover === "help" && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[#2A2A33] bg-[#141418] p-4 shadow-2xl">
                  <h3 className="text-sm font-semibold text-zinc-100">
                    Hỗ trợ tìm phòng 24/7
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    Cần tư vấn nhanh hoặc hẹn xem phòng gấp? Liên hệ trực tiếp đội ngũ Sale.
                  </p>
                  <div className="mt-3 flex flex-col gap-2">
                    <a
                      href={`tel:${SUPPORT_HOTLINE.replace(/\s/g, "")}`}
                      className="flex items-center justify-between rounded-xl border border-zinc-700 bg-[#1C1C22] px-3 py-2 text-xs font-medium text-zinc-100 transition hover:border-zinc-500"
                    >
                      <span className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-zinc-300" />
                        Gọi {SALE_NAME}: {SUPPORT_HOTLINE}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-zinc-500" />
                    </a>
                    <a
                      href={`https://zalo.me/${SUPPORT_ZALO}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-xl border border-zinc-700 bg-[#1C1C22] px-3 py-2 text-xs font-medium text-zinc-100 transition hover:border-zinc-500"
                    >
                      <span className="flex items-center gap-2">
                        <MessageCircle className="h-3.5 w-3.5 text-zinc-300" />
                        Chat Zalo tư vấn ngay
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-zinc-500" />
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Notification Bell with green dot */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setOpenPopover((prev) => (prev === "bell" ? null : "bell"))
                }
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#26262E] bg-[#141418] text-zinc-300 transition hover:border-zinc-500 hover:bg-[#1C1C22] hover:text-white"
                aria-label="Thông báo"
              >
                <Bell className="h-[18px] w-[18px]" />
                {notifications.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#141418]" />
                )}
              </button>

              {openPopover === "bell" && (
                <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl border border-[#2A2A33] bg-[#141418] p-3 shadow-2xl">
                  <div className="flex items-center justify-between px-1 pb-2 border-b border-[#26262E]">
                    <span className="text-sm font-semibold text-zinc-100">
                      Thông báo
                    </span>
                    {notifications.length > 0 && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300 border border-emerald-500/30">
                        {notifications.length} mới
                      </span>
                    )}
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {notifications.length === 0 ? (
                      <p className="rounded-xl bg-[#1C1C22]/50 px-3 py-5 text-center text-xs text-zinc-400">
                        Chưa có thông báo mới.
                      </p>
                    ) : (
                      notifications.map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          onClick={() => setOpenPopover(null)}
                          className="block rounded-xl border border-transparent bg-[#1C1C22]/70 px-3 py-2.5 transition hover:border-zinc-700"
                        >
                          <div className="flex items-start gap-2">
                            <span
                              className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                                item.unread ? "bg-emerald-400" : "bg-zinc-600"
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-medium text-zinc-100 leading-snug">
                                {item.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-zinc-500">
                                {item.subtitle}
                              </p>
                            </div>
                          </div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Account Avatar / Login */}
            {loading ? (
              <div className="h-9 w-9 animate-pulse rounded-xl bg-[#1C1C22]" />
            ) : profile ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenPopover((prev) =>
                      prev === "account" ? null : "account"
                    )
                  }
                  className="flex h-9 items-center gap-2 rounded-xl border border-zinc-600/80 bg-[#1C1C22] pl-1 pr-2 text-zinc-100 transition hover:border-zinc-400"
                  aria-label="Tài khoản"
                >
                  {profile.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.avatar_url}
                      alt={profile.full_name}
                      className="h-7 w-7 rounded-lg object-cover"
                    />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-200 text-xs font-bold text-zinc-950">
                      {initials}
                    </span>
                  )}
                  <span className="hidden max-w-[100px] truncate text-xs font-medium sm:inline">
                    {profile.full_name}
                  </span>
                </button>

                {openPopover === "account" && (
                  <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#2A2A33] bg-[#141418] p-2 shadow-2xl">
                    <div className="border-b border-[#26262E] px-3 py-2.5">
                      <p className="truncate text-sm font-semibold text-zinc-100">
                        {profile.full_name}
                      </p>
                      <p className="truncate text-xs text-zinc-400">
                        {profile.email || profile.phone}
                      </p>
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-zinc-600 bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-200">
                        {isAdmin ? "Quản trị viên (Admin)" : "Khách hàng"}
                        {!isConfigured && " • Demo"}
                      </span>
                    </div>
                    <div className="mt-1.5 space-y-1">
                      <Link
                        href="/my-bookings"
                        onClick={() => setOpenPopover(null)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-[#1C1C22] hover:text-white"
                      >
                        <CalendarClock className="h-4 w-4 text-zinc-400" />
                        Lịch hẹn của tôi
                      </Link>
                      {isAdmin && (
                        <Link
                          href="/admin"
                          onClick={() => setOpenPopover(null)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-[#1C1C22] hover:text-white"
                        >
                          <ShieldCheck className="h-4 w-4 text-zinc-400" />
                          Trang quản trị
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-red-300 transition hover:bg-red-500/10"
                      >
                        <LogOut className="h-4 w-4" />
                        Đăng xuất
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/auth"
                className="flex h-9 items-center gap-1.5 rounded-xl bg-zinc-100 px-3 text-xs font-semibold text-zinc-950 transition hover:bg-white sm:px-3.5"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Đăng nhập</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Slide-over Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col border-r border-[#26262E] bg-[#0F0F13] shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-[#26262E] px-4 sm:h-16">
              <Link
                href="/"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo-ehome.jpg"
                  alt="E-Home"
                  className="h-9 w-9 shrink-0 rounded-lg border border-zinc-700/80 bg-white object-contain p-0.5 shadow-sm"
                />
                <span className="text-sm font-bold tracking-[0.14em] text-zinc-100">
                  {BRAND_NAME}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-[#1C1C22] hover:text-white"
                aria-label="Đóng menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-zinc-100 text-zinc-950"
                        : "text-zinc-300 hover:bg-[#1C1C22] hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}

              {!isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setDrawerOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    pathname.startsWith("/admin")
                      ? "bg-zinc-100 text-zinc-950"
                      : "text-zinc-400 hover:bg-[#1C1C22] hover:text-white"
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Khu vực Admin
                </Link>
              )}

              <div className="my-3 border-t border-[#26262E]" />

              {profile ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-red-300 transition hover:bg-red-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  Đăng xuất
                </button>
              ) : (
                <Link
                  href="/auth"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-[#1C1C22] hover:text-white"
                >
                  <User className="h-4 w-4" />
                  Đăng nhập / Đăng ký
                </Link>
              )}
            </nav>

            <div className="border-t border-[#26262E] p-4 text-xs text-zinc-500">
              <p className="font-medium text-zinc-300">
                Hotline {SALE_NAME} (24/7)
              </p>
              <p className="mt-0.5 text-zinc-400">{SUPPORT_HOTLINE}</p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
