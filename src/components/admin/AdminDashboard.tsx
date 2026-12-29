"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CalendarClock,
  Check,
  Clock,
  Lock,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { AdminChatTab } from "@/components/admin/AdminChatTab";
import { RoomFormModal } from "@/components/admin/RoomFormModal";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { BOOKING_STATUS_META, ROOM_STATUS_META } from "@/lib/constants";
import {
  attachRoomsToBookings,
  deleteDemoRoom,
  getDemoBookings,
  getDemoRooms,
  toggleDemoRoomStatus,
  updateDemoBookingStatus,
  upsertDemoRoom,
} from "@/lib/demo-store";
import {
  formatArea,
  formatDate,
  formatFullAddress,
  formatPricePerMonth,
  normalizePhoneForZalo,
} from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type {
  BookingStatus,
  BookingWithRoom,
  Room,
  RoomStatus,
} from "@/types/database";

type AdminTab = "rooms" | "bookings" | "chat";

export function AdminDashboard() {
  const { profile, loading: authLoading, isAdmin, isConfigured, signInDemo } =
    useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>("rooms");
  const [unreadChat, setUnreadChat] = useState(0);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<BookingWithRoom[]>([]);
  const [loading, setLoading] = useState(true);

  const [roomSearch, setRoomSearch] = useState("");
  const [bookingFilter, setBookingFilter] = useState<"all" | BookingStatus>("all");

  const [formOpen, setFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const param = new URLSearchParams(window.location.search).get("tab");
    if (param === "chat" || param === "bookings" || param === "rooms") {
      Promise.resolve().then(() => setTab(param));
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (isConfigured) {
        const supabase = createClient();
        if (!supabase) return;

        const [roomsRes, bookingsRes] = await Promise.all([
          supabase
            .from("rooms")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase
            .from("bookings")
            .select(
              "*, room:rooms(id, room_code, title, price, address, district, images, status)"
            )
            .order("created_at", { ascending: false }),
        ]);

        if (roomsRes.error) throw roomsRes.error;
        if (bookingsRes.error) throw bookingsRes.error;

        setRooms((roomsRes.data as Room[]) ?? []);
        setBookings((bookingsRes.data as BookingWithRoom[]) ?? []);
      } else {
        const demoRooms = getDemoRooms();
        setRooms(demoRooms);
        setBookings(attachRoomsToBookings(getDemoBookings(), demoRooms));
      }
    } catch {
      showToast("Không thể tải dữ liệu quản trị.", "error");
    } finally {
      setLoading(false);
    }
  }, [isConfigured, showToast]);

  useEffect(() => {
    if (authLoading || !isAdmin) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        void loadData();
      }
    });
    return () => {
      active = false;
    };
  }, [authLoading, isAdmin, loadData]);

  const filteredRooms = useMemo(() => {
    const q = roomSearch.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter((r) =>
      `${r.room_code} ${r.title} ${r.address} ${r.district}`
        .toLowerCase()
        .includes(q)
    );
  }, [rooms, roomSearch]);

  const filteredBookings = useMemo(() => {
    if (bookingFilter === "all") return bookings;
    return bookings.filter((b) => b.status === bookingFilter);
  }, [bookings, bookingFilter]);

  const handleToggleStatus = async (room: Room) => {
    const nextStatus: RoomStatus =
      room.status === "available" ? "deposited" : "available";
    try {
      if (isConfigured) {
        const supabase = createClient();
        if (!supabase) return;
        const { error } = await supabase
          .from("rooms")
          .update({ status: nextStatus })
          .eq("id", room.id);
        if (error) throw error;
        setRooms((prev) =>
          prev.map((r) => (r.id === room.id ? { ...r, status: nextStatus } : r))
        );
      } else {
        setRooms(toggleDemoRoomStatus(room.id, nextStatus));
      }
      showToast(
        `Phòng ${room.room_code} đã chuyển sang "${ROOM_STATUS_META[nextStatus].label}".`,
        "success"
      );
    } catch {
      showToast("Không thể đổi trạng thái phòng.", "error");
    }
  };

  const handleDeleteRoom = async (room: Room) => {
    const ok = window.confirm(
      `Bạn chắc chắn muốn xóa phòng ${room.room_code} – ${room.title}?`
    );
    if (!ok) return;

    try {
      if (isConfigured) {
        const supabase = createClient();
        if (!supabase) return;
        const { error } = await supabase.from("rooms").delete().eq("id", room.id);
        if (error) throw error;
        setRooms((prev) => prev.filter((r) => r.id !== room.id));
      } else {
        setRooms(deleteDemoRoom(room.id));
      }
      showToast(`Đã xóa phòng ${room.room_code}.`, "info");
    } catch {
      showToast("Không thể xóa phòng.", "error");
    }
  };

  const handleRoomSaved = (saved: Room, isNew: boolean) => {
    if (isConfigured) {
      setRooms((prev) =>
        isNew
          ? [saved, ...prev]
          : prev.map((r) => (r.id === saved.id ? saved : r))
      );
    } else {
      setRooms(upsertDemoRoom(saved));
    }
    showToast(
      isNew
        ? `Đã thêm phòng ${saved.room_code}!`
        : `Đã cập nhật phòng ${saved.room_code}!`,
      "success"
    );
  };

  const handleBookingStatus = async (
    bookingId: string,
    nextStatus: BookingStatus
  ) => {
    try {
      if (isConfigured) {
        const supabase = createClient();
        if (!supabase) return;
        const { error } = await supabase
          .from("bookings")
          .update({ status: nextStatus })
          .eq("id", bookingId);
        if (error) throw error;
        setBookings((prev) =>
          prev.map((b) =>
            b.id === bookingId ? { ...b, status: nextStatus } : b
          )
        );
      } else {
        updateDemoBookingStatus(bookingId, nextStatus);
        setBookings((prev) =>
          prev.map((b) =>
            b.id === bookingId ? { ...b, status: nextStatus } : b
          )
        );
      }
      showToast(
        `Đã cập nhật lịch hẹn sang "${BOOKING_STATUS_META[nextStatus].label}".`,
        "success"
      );
    } catch {
      showToast("Không thể cập nhật trạng thái lịch hẹn.", "error");
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-8">
        <div className="h-24 animate-pulse rounded-2xl border border-[#26262E] bg-[#141418]" />
        <div className="h-64 animate-pulse rounded-2xl border border-[#26262E] bg-[#141418]" />
      </div>
    );
  }

  if (!profile || !isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-zinc-700 bg-[#141418] text-zinc-300">
          {profile ? (
            <ShieldAlert className="h-7 w-7 text-red-300" />
          ) : (
            <Lock className="h-7 w-7" />
          )}
        </div>
        <h1 className="mt-4 text-xl font-bold text-zinc-100">
          Khu vực dành cho Quản trị viên
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          {profile
            ? `Tài khoản hiện tại (${profile.email}) chưa có quyền admin. Vui lòng cập nhật role = 'admin' trong bảng profiles trên Supabase.`
            : "Vui lòng đăng nhập bằng tài khoản Admin để quản lý phòng và lịch hẹn."}
        </p>
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/auth"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-zinc-100 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-white"
          >
            Đăng nhập
          </Link>
          {!isConfigured && (
            <button
              type="button"
              onClick={() => {
                signInDemo("admin");
                showToast("Đã bật quyền Admin Demo!", "success");
              }}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-zinc-600 bg-[#1C1C22] px-5 text-sm font-medium text-zinc-100 transition hover:border-zinc-400"
            >
              <ShieldCheck className="h-4 w-4" />
              Vào Admin Demo
            </button>
          )}
        </div>
      </div>
    );
  }

  const availableRoomsCount = rooms.filter((r) => r.status === "available").length;
  const depositedRoomsCount = rooms.filter((r) => r.status === "deposited").length;
  const pendingBookingsCount = bookings.filter((b) => b.status === "pending").length;

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-3 py-5 sm:px-6 sm:py-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-[#141418] px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
            <ShieldCheck className="h-3 w-3 text-emerald-400" />
            Admin Dashboard {!isConfigured && "• Demo"}
          </span>
          <h1 className="mt-1.5 text-xl font-bold text-zinc-50 sm:text-2xl">
            Quản trị phòng &amp; lịch hẹn
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#26262E] bg-[#141418] px-3.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-500"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Làm mới
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingRoom(null);
              setFormOpen(true);
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-zinc-100 px-4 text-xs font-bold text-zinc-950 transition hover:bg-white"
          >
            <Plus className="h-4 w-4" />
            Thêm phòng
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {[
          { label: "Tổng số phòng", value: rooms.length },
          { label: "Phòng trống", value: availableRoomsCount },
          { label: "Đã cọc", value: depositedRoomsCount },
          { label: "Lịch chờ xác nhận", value: pendingBookingsCount },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[#26262E] bg-[#141418] p-3.5 sm:p-4"
          >
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">
              {stat.label}
            </p>
            <p className="mt-1 text-2xl font-bold text-zinc-50">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#26262E] pb-2">
        <button
          type="button"
          onClick={() => setTab("rooms")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
            tab === "rooms"
              ? "bg-zinc-100 text-zinc-950"
              : "bg-[#141418] text-zinc-300 hover:bg-[#1C1C22] hover:text-white"
          }`}
        >
          <Building2 className="h-4 w-4" />
          Quản lý phòng ({rooms.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("bookings")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
            tab === "bookings"
              ? "bg-zinc-100 text-zinc-950"
              : "bg-[#141418] text-zinc-300 hover:bg-[#1C1C22] hover:text-white"
          }`}
        >
          <CalendarClock className="h-4 w-4" />
          Quản lý lịch hẹn ({bookings.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("chat")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
            tab === "chat"
              ? "bg-zinc-100 text-zinc-950"
              : "bg-[#141418] text-zinc-300 hover:bg-[#1C1C22] hover:text-white"
          }`}
        >
          <MessageCircle className="h-4 w-4" />
          Tin nhắn trực tiếp
          {unreadChat > 0 && (
            <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-zinc-950">
              {unreadChat}
            </span>
          )}
        </button>
      </div>

      {tab === "chat" ? (
        <AdminChatTab
          isConfigured={isConfigured}
          onUnreadChange={setUnreadChat}
        />
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-[#26262E] bg-[#141418]"
            />
          ))}
        </div>
      ) : tab === "rooms" ? (
        <div className="space-y-3">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={roomSearch}
              onChange={(e) => setRoomSearch(e.target.value)}
              placeholder="Tìm mã phòng, địa chỉ, quận..."
              className="h-10 w-full rounded-xl border border-[#26262E] bg-[#141418] pl-9 pr-3 text-sm text-zinc-100 outline-none focus:border-zinc-400"
            />
          </div>

          <div className="space-y-2.5">
            {filteredRooms.map((room) => {
              const statusMeta = ROOM_STATUS_META[room.status];
              return (
                <article
                  key={room.id}
                  className="flex flex-col gap-3 rounded-2xl border border-[#26262E] bg-[#141418] p-3 sm:flex-row sm:items-center sm:p-3.5"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={room.images[0]}
                    alt={room.title}
                    className="h-28 w-full shrink-0 rounded-xl object-cover sm:h-20 sm:w-28"
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-zinc-600/80 bg-zinc-800 px-1.5 py-0.5 text-[11px] font-bold text-zinc-100">
                        {room.room_code}
                      </span>
                      <span className="text-sm font-bold text-zinc-50">
                        {formatPricePerMonth(room.price)}
                      </span>
                      <span className="text-xs text-zinc-500">
                        • {room.room_type}
                        {formatArea(room.area) ? ` • ${formatArea(room.area)}` : ""}
                      </span>
                    </div>
                    <p className="truncate text-xs font-medium text-zinc-200 sm:text-sm">
                      {room.title}
                    </p>
                    <p className="truncate text-xs text-zinc-400">
                      {formatFullAddress(room.address, room.ward, room.district)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(room)}
                      title="Bấm để đổi nhanh trạng thái Trống ↔ Đã cọc"
                      className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition hover:brightness-110 ${statusMeta.className}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClassName}`}
                      />
                      {statusMeta.label}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingRoom(room);
                        setFormOpen(true);
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-700 bg-[#1C1C22] text-zinc-200 transition hover:border-zinc-400"
                      aria-label={`Sửa phòng ${room.room_code}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteRoom(room)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-500/25 bg-red-500/10 text-red-300 transition hover:bg-red-500/20"
                      aria-label={`Xóa phòng ${room.room_code}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Status Filter */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { value: "all", label: "Tất cả" },
                { value: "pending", label: "Chờ xác nhận" },
                { value: "confirmed", label: "Đã chốt lịch" },
                { value: "cancelled", label: "Đã hủy" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setBookingFilter(opt.value)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  bookingFilter === opt.value
                    ? "border-zinc-200 bg-zinc-100 text-zinc-950"
                    : "border-[#26262E] bg-[#141418] text-zinc-300 hover:border-zinc-500"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {filteredBookings.length === 0 ? (
            <div className="rounded-2xl border border-[#26262E] bg-[#141418] px-6 py-12 text-center text-sm text-zinc-400">
              Không có lịch hẹn nào trong mục này.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBookings.map((booking) => {
                const statusMeta = BOOKING_STATUS_META[booking.status];
                const cleanPhone = booking.customer_phone.replace(/\s/g, "");
                const zaloPhone = normalizePhoneForZalo(booking.customer_phone);

                return (
                  <article
                    key={booking.id}
                    className="rounded-2xl border border-[#26262E] bg-[#141418] p-4"
                  >
                    <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-zinc-50">
                            {booking.customer_name}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${statusMeta.className}`}
                          >
                            {statusMeta.label}
                          </span>
                          {booking.room && (
                            <span className="rounded-md border border-zinc-600/80 bg-zinc-800 px-1.5 py-0.5 text-[11px] font-bold text-zinc-100">
                              Phòng {booking.room.room_code}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-zinc-300">
                          SĐT: <strong>{booking.customer_phone}</strong>
                          {booking.room && ` • ${booking.room.district}`}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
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

                      {/* Quick Contact & Status Actions */}
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`tel:${cleanPhone}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-700 bg-[#1C1C22] px-3 text-xs font-medium text-zinc-100 transition hover:border-zinc-400"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          Gọi
                        </a>
                        <a
                          href={`https://zalo.me/${zaloPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-700 bg-[#1C1C22] px-3 text-xs font-medium text-zinc-100 transition hover:border-zinc-400"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Zalo
                        </a>

                        {booking.status !== "confirmed" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleBookingStatus(booking.id, "confirmed")
                            }
                            className="inline-flex h-9 items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Chốt lịch
                          </button>
                        )}
                        {booking.status !== "cancelled" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleBookingStatus(booking.id, "cancelled")
                            }
                            className="inline-flex h-9 items-center gap-1 rounded-xl border border-red-500/25 bg-red-500/10 px-3 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
                          >
                            <X className="h-3.5 w-3.5" />
                            Hủy
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      <RoomFormModal
        open={formOpen}
        editingRoom={editingRoom}
        isConfigured={isConfigured}
        onClose={() => setFormOpen(false)}
        onSaved={handleRoomSaved}
      />
    </div>
  );
}
