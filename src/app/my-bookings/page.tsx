"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  Clock,
  ExternalLink,
  LogIn,
  MapPin,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { BOOKING_STATUS_META } from "@/lib/constants";
import {
  attachRoomsToBookings,
  getDemoBookings,
  getDemoRooms,
  updateDemoBookingStatus,
} from "@/lib/demo-store";
import { formatDate, formatPricePerMonth } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { BookingWithRoom } from "@/types/database";

export default function MyBookingsPage() {
  const { profile, user, loading: authLoading, isConfigured } = useAuth();
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingWithRoom[]>([]);
  const [loading, setLoading] = useState(true);

  const loadBookings = useCallback(async () => {
    if (!profile) {
      setBookings([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      if (isConfigured && user) {
        const supabase = createClient();
        if (!supabase) return;
        const { data, error } = await supabase
          .from("bookings")
          .select(
            "*, room:rooms(id, room_code, title, price, address, district, images, status)"
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;
        setBookings((data as BookingWithRoom[]) ?? []);
      } else {
        const all = getDemoBookings();
        const mine = all.filter((b) => b.user_id === profile.id);
        setBookings(attachRoomsToBookings(mine, getDemoRooms()));
      }
    } catch {
      showToast("Không thể tải danh sách lịch hẹn.", "error");
    } finally {
      setLoading(false);
    }
  }, [profile, user, isConfigured, showToast]);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        void loadBookings();
      }
    });
    return () => {
      active = false;
    };
  }, [authLoading, loadBookings]);

  const handleCancel = async (id: string) => {
    try {
      if (isConfigured) {
        const supabase = createClient();
        if (!supabase) return;
        const { error } = await supabase
          .from("bookings")
          .update({ status: "cancelled" })
          .eq("id", id);
        if (error) throw error;
        setBookings((prev) =>
          prev.map((b) => (b.id === id ? { ...b, status: "cancelled" } : b))
        );
      } else {
        updateDemoBookingStatus(id, "cancelled");
        setBookings((prev) =>
          prev.map((b) => (b.id === id ? { ...b, status: "cancelled" } : b))
        );
      }
      showToast("Đã hủy lịch hẹn.", "info");
    } catch {
      showToast("Không thể hủy lịch hẹn. Vui lòng thử lại.", "error");
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8">
        <div className="h-28 animate-pulse rounded-2xl border border-[#26262E] bg-[#141418]" />
        <div className="h-28 animate-pulse rounded-2xl border border-[#26262E] bg-[#141418]" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-zinc-700 bg-[#141418] text-zinc-300">
          <CalendarClock className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-zinc-100">
          Lịch hẹn của tôi
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Vui lòng đăng nhập để theo dõi trạng thái các lịch hẹn xem phòng của bạn.
        </p>
        <Link
          href="/auth"
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-zinc-100 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-white"
        >
          <LogIn className="h-4 w-4" />
          Đăng nhập ngay
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-3 py-5 sm:px-6 sm:py-8">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-zinc-50 sm:text-2xl">
            Lịch hẹn của tôi
          </h1>
          <p className="mt-0.5 text-xs text-zinc-400 sm:text-sm">
            Theo dõi trạng thái xác nhận các phòng bạn đã đăng ký xem.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex h-9 w-fit items-center rounded-xl border border-zinc-700 bg-[#141418] px-3.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-500"
        >
          + Đặt thêm phòng khác
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-[#26262E] bg-[#141418]"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-[#26262E] bg-[#141418] px-6 py-14 text-center">
          <CalendarClock className="mx-auto h-10 w-10 text-zinc-600" />
          <h2 className="mt-3 text-base font-semibold text-zinc-200">
            Bạn chưa có lịch hẹn nào
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Chọn một phòng ưng ý và bấm &ldquo;Đặt lịch&rdquo; để hẹn giờ xem phòng miễn phí.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex h-9 items-center rounded-xl bg-zinc-100 px-4 text-xs font-semibold text-zinc-950 transition hover:bg-white"
          >
            Khám phá phòng ngay
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => {
            const statusMeta = BOOKING_STATUS_META[booking.status];
            return (
              <article
                key={booking.id}
                className="flex flex-col gap-3 rounded-2xl border border-[#26262E] bg-[#141418] p-3.5 sm:flex-row sm:items-center sm:p-4"
              >
                {booking.room?.images?.[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={booking.room.images[0]}
                    alt={booking.room.title}
                    className="h-28 w-full shrink-0 rounded-xl object-cover sm:h-24 sm:w-32"
                  />
                )}

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {booking.room && (
                      <span className="rounded-md border border-zinc-600/80 bg-zinc-800 px-1.5 py-0.5 text-[11px] font-bold text-zinc-100">
                        {booking.room.room_code}
                      </span>
                    )}
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${statusMeta.className}`}
                    >
                      {statusMeta.label}
                    </span>
                    {booking.room && (
                      <span className="text-xs font-bold text-zinc-100">
                        {formatPricePerMonth(booking.room.price)}
                      </span>
                    )}
                  </div>

                  <p className="truncate text-sm font-semibold text-zinc-100">
                    {booking.room?.title || "Phòng đã được cập nhật"}
                  </p>

                  {booking.room && (
                    <p className="flex items-center gap-1 truncate text-xs text-zinc-400">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      {booking.room.address}, {booking.room.district}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-300">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#2A2A33] bg-[#1C1C22] px-2 py-1 font-medium">
                      <Clock className="h-3.5 w-3.5 text-zinc-400" />
                      {booking.time_slot} • {formatDate(booking.viewing_date)}
                    </span>
                  </div>

                  {booking.note && (
                    <p className="text-xs italic text-zinc-400">
                      Ghi chú: &ldquo;{booking.note}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                  {booking.room && (
                    <Link
                      href={`/rooms/${booking.room.id}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-700 bg-[#1C1C22] px-3 text-xs font-medium text-zinc-200 transition hover:border-zinc-500"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Xem phòng
                    </Link>
                  )}
                  {booking.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => handleCancel(booking.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3 text-xs font-medium text-red-300 transition hover:bg-red-500/20"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Hủy lịch
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
