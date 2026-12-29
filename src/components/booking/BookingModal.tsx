"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { TIME_SLOTS } from "@/lib/constants";
import { addDemoBooking } from "@/lib/demo-store";
import {
  formatDate,
  formatPricePerMonth,
  getTodayDateInputValue,
} from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Room, TimeSlot } from "@/types/database";

interface BookingModalProps {
  room: Room | null;
  onClose: () => void;
}

export function BookingModal({ room, onClose }: BookingModalProps) {
  useEffect(() => {
    if (!room) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [room, onClose]);

  if (!room) return null;

  return <BookingModalContent key={room.id} room={room} onClose={onClose} />;
}

function BookingModalContent({
  room,
  onClose,
}: {
  room: Room;
  onClose: () => void;
}) {
  const { profile, user, isConfigured } = useAuth();
  const { showToast } = useToast();

  const [customerName, setCustomerName] = useState(profile?.full_name || "");
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || "");
  const [viewingDate, setViewingDate] = useState(getTodayDateInputValue());
  const [timeSlot, setTimeSlot] = useState<TimeSlot>("18:30");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    if (!cleanName) {
      setError("Vui lòng nhập họ tên của bạn.");
      return;
    }
    if (!/^[0-9+\s.-]{8,15}$/.test(cleanPhone)) {
      setError("Số điện thoại chưa hợp lệ.");
      return;
    }
    if (!viewingDate) {
      setError("Vui lòng chọn ngày xem phòng.");
      return;
    }

    setSubmitting(true);
    try {
      if (isConfigured) {
        const supabase = createClient();
        if (!supabase) throw new Error("Chưa kết nối được Supabase.");
        const { error: insertError } = await supabase.from("bookings").insert({
          room_id: room.id,
          user_id: user?.id ?? null,
          customer_name: cleanName,
          customer_phone: cleanPhone,
          customer_email: profile?.email || user?.email || "",
          viewing_date: viewingDate,
          time_slot: timeSlot,
          note: note.trim(),
          status: "pending",
        });
        if (insertError) throw insertError;
      } else {
        addDemoBooking({
          room_id: room.id,
          user_id: profile?.id ?? null,
          customer_name: cleanName,
          customer_phone: cleanPhone,
          customer_email: profile?.email || "",
          viewing_date: viewingDate,
          time_slot: timeSlot,
          note: note.trim(),
          status: "pending",
        });
      }

      // Gửi thông báo đẩy về điện thoại qua ntfy (không chặn luồng đặt lịch nếu lỗi mạng)
      void fetch("/api/bookings/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room_code: room.room_code,
          room_address: room.address,
          room_ward: room.ward,
          room_district: room.district,
          room_price: room.price,
          customer_name: cleanName,
          customer_phone: cleanPhone,
          viewing_date: viewingDate,
          time_slot: timeSlot,
          note: note.trim(),
        }),
      }).catch(() => {});

      setSubmitted(true);
      showToast(`Đã đặt lịch xem phòng ${room.room_code} thành công!`, "success");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Không thể lưu lịch hẹn. Vui lòng thử lại.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#2A2A33] bg-[#141418] shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#26262E] bg-[#141418]/95 px-5 py-4 backdrop-blur-md">
          <div>
            <h2
              id="booking-modal-title"
              className="text-base font-bold text-zinc-100"
            >
              Đặt lịch xem phòng
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Miễn phí xem phòng • Hỗ trợ 24/7
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-[#1C1C22] hover:text-white"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Selected Room Preview */}
        <div className="mx-5 mt-4 flex items-center gap-3 rounded-xl border border-[#26262E] bg-[#1C1C22] p-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={room.images[0]}
            alt={room.title}
            className="h-14 w-16 shrink-0 rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="rounded border border-zinc-600 bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold text-zinc-100">
                {room.room_code}
              </span>
              <span className="truncate text-sm font-bold text-zinc-50">
                {formatPricePerMonth(room.price)}
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1 truncate text-xs text-zinc-400">
              <MapPin className="h-3 w-3 shrink-0" />
              {room.address}, {room.district}
            </p>
          </div>
        </div>

        {submitted ? (
          <div className="px-5 py-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/15 text-emerald-300">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-zinc-100">
              Đặt lịch thành công!
            </h3>
            <p className="mt-2 text-sm text-zinc-400">
              Lịch xem phòng <strong className="text-zinc-100">{room.room_code}</strong>{" "}
              vào lúc <strong className="text-zinc-100">{timeSlot}</strong> ngày{" "}
              <strong className="text-zinc-100">{formatDate(viewingDate)}</strong> đã được
              ghi nhận. Sale sẽ liên hệ xác nhận sớm nhất qua SĐT{" "}
              <strong className="text-zinc-100">{customerPhone}</strong>.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Link
                href="/my-bookings"
                onClick={onClose}
                className="flex h-10 flex-1 items-center justify-center rounded-xl bg-zinc-100 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-white"
              >
                Xem lịch hẹn của tôi
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="flex h-10 flex-1 items-center justify-center rounded-xl border border-zinc-700 bg-[#1C1C22] px-4 text-sm font-medium text-zinc-200 transition hover:border-zinc-500"
              >
                Đóng
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Họ và tên <span className="text-zinc-500">*</span>
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="VD: Nguyễn Minh Anh"
                  required
                  className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-zinc-400"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Số điện thoại / Zalo <span className="text-zinc-500">*</span>
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="VD: 0912 345 678"
                  required
                  className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-zinc-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                <CalendarDays className="h-3.5 w-3.5 text-zinc-400" />
                Chọn ngày xem <span className="text-zinc-500">*</span>
              </label>
              <input
                type="date"
                min={getTodayDateInputValue()}
                value={viewingDate}
                onChange={(e) => setViewingDate(e.target.value)}
                required
                className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-3 text-sm text-zinc-100 outline-none transition focus:border-zinc-400"
              />
            </div>

            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                Chọn khung giờ
              </label>
              <div className="grid grid-cols-3 gap-2">
                {TIME_SLOTS.map((slot) => {
                  const active = timeSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`h-10 rounded-xl border text-sm font-semibold transition ${
                        active
                          ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                          : "border-[#2A2A33] bg-[#1C1C22] text-zinc-300 hover:border-zinc-500 hover:text-white"
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Ghi chú cho Sale
              </label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Mình muốn hỏi thêm về chỗ gửi xe, nuôi thú cưng hoặc giờ giấc..."
                className="w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] p-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-zinc-400"
              />
            </div>

            {!isConfigured && (
              <p className="rounded-lg border border-zinc-700/80 bg-zinc-800/50 px-3 py-2 text-[11px] text-zinc-400">
                Đang chạy chế độ xem trước (Demo): lịch hẹn được lưu tạm trên trình duyệt để bạn trải nghiệm ngay.
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 text-sm font-bold text-zinc-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? "Đang gửi lịch hẹn..." : "Xác nhận đặt lịch xem phòng"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
