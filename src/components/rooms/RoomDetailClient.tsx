"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Clock,
  Copy,
  Droplets,
  MapPin,
  MessageCircle,
  Phone,
  Trash2,
  Wifi,
  Zap,
  Bike,
  SearchX,
} from "lucide-react";
import { BookingModal } from "@/components/booking/BookingModal";
import { useToast } from "@/components/providers/ToastProvider";
import { AmenityIcon } from "@/components/rooms/AmenityIcon";
import { ImageSlider } from "@/components/rooms/ImageSlider";
import {
  AMENITY_MAP,
  ROOM_STATUS_META,
  SUPPORT_HOTLINE,
  SUPPORT_ZALO,
} from "@/lib/constants";
import { getDemoRooms } from "@/lib/demo-store";
import {
  formatArea,
  formatFullAddress,
  formatPrice,
  formatPricePerMonth,
  formatRoomCopyText,
  formatShortDateTime,
} from "@/lib/format";
import type { Room } from "@/types/database";

interface RoomDetailClientProps {
  roomId: string;
  initialRoom: Room | null;
  isConfigured: boolean;
}

export function RoomDetailClient({
  roomId,
  initialRoom,
  isConfigured,
}: RoomDetailClientProps) {
  const { showToast } = useToast();
  const [room, setRoom] = useState<Room | null>(initialRoom);
  const [checkedDemo, setCheckedDemo] = useState(isConfigured || Boolean(initialRoom));
  const [copied, setCopied] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);

  useEffect(() => {
    if (isConfigured) return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const found = getDemoRooms().find((r) => r.id === roomId) ?? initialRoom;
      setRoom(found);
      setCheckedDemo(true);
    });
    return () => {
      active = false;
    };
  }, [isConfigured, roomId, initialRoom]);

  if (!room && !checkedDemo) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-2xl border border-[#26262E] bg-[#141418]" />
      </div>
    );
  }

  if (!room) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-zinc-700 bg-[#141418] text-zinc-400">
          <SearchX className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-zinc-100">
          Không tìm thấy phòng này
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          Phòng có thể đã bị gỡ hoặc đường dẫn không còn hợp lệ.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-zinc-100 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay về danh sách phòng
        </Link>
      </div>
    );
  }

  const statusMeta = ROOM_STATUS_META[room.status];
  const areaLabel = formatArea(room.area);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatRoomCopyText(room));
      setCopied(true);
      showToast(`Đã sao chép thông tin phòng ${room.room_code}!`, "success");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast("Không thể sao chép. Vui lòng thử lại.", "error");
    }
  };

  const feeRows = [
    { icon: Zap, label: "Tiền điện", value: room.service_fees.electricity },
    { icon: Droplets, label: "Tiền nước", value: room.service_fees.water },
    { icon: Bike, label: "Phí giữ xe", value: room.service_fees.parking },
    { icon: Trash2, label: "Rác & Vệ sinh", value: room.service_fees.trash },
    { icon: Wifi, label: "Internet Wifi", value: room.service_fees.wifi },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-3 py-4 sm:px-6 sm:py-6">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#26262E] bg-[#141418] px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-500 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại danh sách
        </Link>

        <button
          type="button"
          onClick={handleCopy}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
            copied
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              : "border-[#26262E] bg-[#141418] text-zinc-200 hover:border-zinc-500 hover:text-white"
          }`}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Đã copy" : "Copy thông tin"}
        </button>
      </div>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Slider + Description + Amenities */}
        <div className="space-y-5 lg:col-span-7">
          <ImageSlider
            images={room.images}
            alt={`Phòng ${room.room_code} - ${room.title}`}
          />

          <section className="rounded-2xl border border-[#26262E] bg-[#141418] p-4 sm:p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-200">
              Mô tả chi tiết
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300 whitespace-pre-line">
              {room.description || "Phòng sạch đẹp, vị trí thuận tiện, giờ giấc tự do."}
            </p>
          </section>

          <section className="rounded-2xl border border-[#26262E] bg-[#141418] p-4 sm:p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-200">
              Tiện ích đầy đủ ({room.amenities.length})
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {room.amenities.map((key) => (
                <div
                  key={key}
                  className="flex items-center gap-2.5 rounded-xl border border-[#26262E] bg-[#1C1C22] px-3 py-2.5 text-xs font-medium text-zinc-200"
                >
                  <AmenityIcon amenity={key} className="h-4 w-4 shrink-0 text-zinc-300" />
                  <span className="truncate">{AMENITY_MAP[key]?.label ?? key}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Sticky Summary + Fees + CTA */}
        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-4 rounded-2xl border border-[#26262E] bg-[#141418] p-4 sm:p-5 lg:sticky lg:top-20">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg border border-zinc-600/80 bg-zinc-800 px-2.5 py-1 text-xs font-bold text-zinc-100">
                Mã: {room.room_code}
              </span>
              <span className="rounded-lg border border-zinc-700 bg-[#1C1C22] px-2.5 py-1 text-xs font-medium text-zinc-300">
                {room.room_type}
              </span>
              {areaLabel && (
                <span className="rounded-lg border border-zinc-700 bg-[#1C1C22] px-2.5 py-1 text-xs font-medium text-zinc-300">
                  {areaLabel}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium ${statusMeta.className}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClassName}`} />
                {statusMeta.label}
              </span>
            </div>

            <div>
              <h1 className="text-lg font-bold leading-snug text-zinc-50 sm:text-xl">
                {room.title}
              </h1>
              <p className="mt-2 flex items-start gap-1.5 text-sm text-zinc-400">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <span>
                  {formatFullAddress(room.address, room.ward, room.district)}
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-[#26262E] bg-[#1C1C22] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                Giá thuê hàng tháng
              </p>
              <p className="mt-1 text-2xl font-bold text-zinc-50">
                {formatPricePerMonth(room.price)}
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Tiền cọc: <strong className="text-zinc-200">{formatPrice(room.deposit)}</strong>
              </p>
            </div>

            <button
              type="button"
              onClick={() => setBookingOpen(true)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 text-sm font-bold text-zinc-950 transition hover:bg-white active:scale-[0.99]"
            >
              <CalendarPlus className="h-4 w-4" />
              Đặt lịch xem phòng
            </button>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={`tel:${SUPPORT_HOTLINE.replace(/\s/g, "")}`}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-[#1C1C22] text-xs font-medium text-zinc-200 transition hover:border-zinc-500 hover:text-white"
              >
                <Phone className="h-3.5 w-3.5" />
                Gọi ngay
              </a>
              <a
                href={`https://zalo.me/${SUPPORT_ZALO}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-[#1C1C22] text-xs font-medium text-zinc-200 transition hover:border-zinc-500 hover:text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Nhắn Zalo
              </a>
            </div>

            {/* Service Fees Table */}
            <div className="border-t border-[#26262E] pt-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                Bảng phí dịch vụ
              </h2>
              <div className="mt-2.5 overflow-hidden rounded-xl border border-[#26262E]">
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-[#22222A]">
                    {feeRows.map((row) => {
                      const Icon = row.icon;
                      return (
                        <tr key={row.label} className="bg-[#18181D]">
                          <td className="flex items-center gap-2 px-3 py-2.5 text-zinc-400">
                            <Icon className="h-3.5 w-3.5 text-zinc-500" />
                            {row.label}
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-zinc-100">
                            {row.value}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-zinc-500">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Đăng: {formatShortDateTime(room.created_at)}
              </span>
              <span>Cập nhật: {formatShortDateTime(room.updated_at)}</span>
            </div>
          </div>
        </div>
      </div>

      <BookingModal
        room={bookingOpen ? room : null}
        onClose={() => setBookingOpen(false)}
      />
    </div>
  );
}
