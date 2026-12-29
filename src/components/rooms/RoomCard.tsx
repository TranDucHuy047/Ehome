"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CalendarPlus, Check, Copy, Eye, Images } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { AmenityIcon } from "@/components/rooms/AmenityIcon";
import { AMENITY_MAP, ROOM_STATUS_META } from "@/lib/constants";
import {
  formatArea,
  formatFullAddress,
  formatPricePerMonth,
  formatRoomCopyText,
  formatShortDateTime,
} from "@/lib/format";
import type { Room } from "@/types/database";

interface RoomCardProps {
  room: Room;
  onBook: (room: Room) => void;
}

const MAX_VISIBLE_ICONS = 4;

export function RoomCard({ room, onBook }: RoomCardProps) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const statusMeta = ROOM_STATUS_META[room.status];
  const areaLabel = formatArea(room.area);
  const visibleAmenities = room.amenities.slice(0, MAX_VISIBLE_ICONS);
  const extraCount = Math.max(0, room.amenities.length - MAX_VISIBLE_ICONS);
  const coverImage =
    room.images[0] ||
    "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80";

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

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#26262E] bg-[#141418] transition duration-200 hover:border-[#3F3F4A] hover:shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
      {/* Cover Image 4:3 */}
      <Link
        href={`/rooms/${room.id}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-[#1C1C22]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverImage}
          alt={`Phòng ${room.room_code} - ${room.title}`}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
        {room.images.length > 1 && (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md border border-white/15 bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-zinc-100 backdrop-blur-sm">
            <Images className="h-3 w-3" />
            {room.images.length}
          </span>
        )}
      </Link>

      {/* Content */}
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-2.5 sm:gap-2.5 sm:p-3.5">
        {/* Line 1: Room code badge + Bold platinum price */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="inline-flex shrink-0 items-center rounded-md border border-zinc-600/80 bg-zinc-800 px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-zinc-100 sm:text-xs">
            {room.room_code}
          </span>
          <span className="min-w-0 truncate text-xs font-bold text-zinc-50 sm:text-[15px]">
            {formatPricePerMonth(room.price)}
          </span>
        </div>

        {/* Line 2: Detailed address (clamped 2 lines) */}
        <p className="line-clamp-2 min-h-[2.25rem] text-[11px] leading-snug text-zinc-300 sm:min-h-[2.5rem] sm:text-xs">
          {formatFullAddress(room.address, room.ward, room.district)}
        </p>

        {/* Line 3: Type, Area, Status badges */}
        <div className="flex flex-wrap items-center gap-1">
          <span className="rounded-md border border-zinc-700/80 bg-[#1C1C22] px-1.5 py-0.5 text-[10px] font-medium text-zinc-300 sm:text-[11px]">
            {room.room_type}
          </span>
          {areaLabel && (
            <span className="rounded-md border border-zinc-700/80 bg-[#1C1C22] px-1.5 py-0.5 text-[10px] font-medium text-zinc-300 sm:text-[11px]">
              {areaLabel}
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium sm:text-[11px] ${statusMeta.className}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClassName}`} />
            {statusMeta.label}
          </span>
        </div>

        {/* Line 4: Amenity icons + '+N tiện ích' */}
        <div className="flex items-center gap-1.5 text-zinc-400">
          <div className="flex items-center gap-1">
            {visibleAmenities.map((key) => (
              <span
                key={key}
                title={AMENITY_MAP[key]?.label ?? key}
                className="flex h-6 w-6 items-center justify-center rounded-md border border-zinc-800 bg-[#1C1C22] text-zinc-300"
              >
                <AmenityIcon amenity={key} className="h-3 w-3" />
              </span>
            ))}
          </div>
          {extraCount > 0 && (
            <span className="truncate text-[10px] font-medium text-zinc-400 sm:text-[11px]">
              +{extraCount} tiện ích
            </span>
          )}
        </div>

        {/* Line 5: Created & Updated timestamps */}
        <div className="flex flex-col gap-0.5 text-[10px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:text-[11px]">
          <span className="truncate">Đăng: {formatShortDateTime(room.created_at)}</span>
          <span className="truncate">Cập nhật: {formatShortDateTime(room.updated_at)}</span>
        </div>

        {/* Line 6: Copy icon button + primary platinum 'Đặt lịch' button */}
        <div className="mt-auto flex items-center gap-1.5 pt-1 sm:gap-2">
          <button
            type="button"
            onClick={handleCopy}
            title="Copy nhanh thông tin phòng"
            aria-label={`Copy thông tin phòng ${room.room_code}`}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
              copied
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "border-zinc-700 bg-[#1C1C22] text-zinc-200 hover:border-zinc-500 hover:text-white"
            }`}
          >
            {copied ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onBook(room)}
            className="flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-100 px-2 text-xs font-semibold text-zinc-950 transition hover:bg-white active:scale-[0.99] sm:text-sm"
          >
            <CalendarPlus className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            <span className="truncate">Đặt lịch</span>
          </button>
        </div>
      </div>

      {/* Bottom link: Xem chi tiết */}
      <Link
        href={`/rooms/${room.id}`}
        className="flex items-center justify-center gap-1.5 border-t border-[#22222A] bg-[#111115] py-2 text-[11px] font-medium text-zinc-300 transition hover:bg-[#1C1C22] hover:text-white sm:py-2.5 sm:text-xs"
      >
        <Eye className="h-3.5 w-3.5" />
        Xem chi tiết
      </Link>
    </article>
  );
}
