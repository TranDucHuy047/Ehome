"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Building2, Info, SearchX, Sparkles } from "lucide-react";
import { BookingModal } from "@/components/booking/BookingModal";
import { Pagination } from "@/components/rooms/Pagination";
import { RoomCard } from "@/components/rooms/RoomCard";
import { RoomFilters } from "@/components/rooms/RoomFilters";
import { DISTRICTS_WARDS, PAGE_SIZE, PRICE_RANGES } from "@/lib/constants";
import { getDemoRooms } from "@/lib/demo-store";
import { createClient } from "@/lib/supabase/client";
import type { Room, RoomFilterState } from "@/types/database";

const HeroRoom3D = dynamic(
  () => import("@/components/HeroRoom3D").then((m) => m.HeroRoom3D),
  { ssr: false }
);

interface HomeClientProps {
  initialRooms: Room[];
  usingFallback: boolean;
  isConfigured: boolean;
}

const DEFAULT_FILTERS: RoomFilterState = {
  search: "",
  district: "",
  priceRange: "all",
  status: "all",
};

export function HomeClient({
  initialRooms,
  usingFallback,
  isConfigured,
}: HomeClientProps) {
  const [rooms, setRooms] = useState<Room[]>(initialRooms);
  const [isFallback, setIsFallback] = useState<boolean>(usingFallback);
  const [filters, setFilters] = useState<RoomFilterState>(DEFAULT_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;
    if (!isConfigured) {
      Promise.resolve().then(() => {
        if (active) setRooms(getDemoRooms());
      });
      return () => {
        active = false;
      };
    }

    if (usingFallback) {
      const supabase = createClient();
      if (supabase) {
        supabase
          .from("rooms")
          .select("*")
          .order("created_at", { ascending: false })
          .then(({ data, error }) => {
            if (active && !error && data && data.length > 0) {
              setRooms(data as Room[]);
              setIsFallback(false);
            }
          });
      }
    }

    return () => {
      active = false;
    };
  }, [isConfigured, usingFallback]);

  const districts = useMemo(() => {
    const set = new Set<string>();
    for (const room of rooms) {
      const d = (room.district || "").trim();
      if (d) set.add(d);
    }
    if (set.size === 0) {
      for (const d of Object.keys(DISTRICTS_WARDS)) {
        set.add(d);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "vi"));
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const priceOption =
      PRICE_RANGES.find((p) => p.value === filters.priceRange) ?? PRICE_RANGES[0];

    return rooms.filter((room) => {
      if (filters.status !== "all" && room.status !== filters.status) {
        return false;
      }
      if (filters.district && room.district !== filters.district) {
        return false;
      }
      if (filters.priceRange !== "all") {
        if (room.price <= 0 || room.price < priceOption.min || room.price > priceOption.max) {
          return false;
        }
      }
      if (q) {
        const haystack =
          `${room.room_code} ${room.title} ${room.address} ${room.ward} ${room.district} ${room.room_type}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [rooms, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredRooms.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedRooms = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRooms.slice(start, start + PAGE_SIZE);
  }, [filteredRooms, safePage]);

  const availableCount = useMemo(
    () => rooms.filter((r) => r.status === "available").length,
    [rooms]
  );

  const handleFilterChange = (next: RoomFilterState) => {
    setFilters(next);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6">
      {/* Hero Banner with 3D Isometric Mini-Room on desktop */}
      <section
        ref={heroRef}
        className="relative overflow-hidden rounded-2xl border border-[#26262E] bg-[#0F1115]"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-amber-300/5 blur-3xl" />

        <div className="relative md:grid md:grid-cols-5 md:items-center">
          {/* Left (~60%): Text + Stats */}
          <div className="relative z-10 flex flex-col justify-center p-4 sm:p-6 md:col-span-3 md:pr-2 lg:p-7">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800/80 px-2.5 py-1 text-[11px] font-medium text-zinc-200">
              <Sparkles className="h-3 w-3 text-zinc-300" />
              Hệ thống đặt lịch xem phòng 24/7
            </span>
            <h1 className="mt-2.5 text-xl font-bold tracking-tight text-zinc-50 sm:text-2xl lg:text-3xl">
              Tìm phòng trọ tối giản &amp; đặt lịch xem ngay
            </h1>
            <p className="mt-1.5 max-w-xl text-xs text-zinc-400 sm:text-sm">
              Hình ảnh thực tế, bảng phí dịch vụ minh bạch, xác nhận lịch hẹn nhanh chóng qua Zalo &amp; Hotline.
            </p>

            <div className="mt-4 flex shrink-0 items-center gap-3">
              <div className="rounded-xl border border-[#2A2A33] bg-[#0A0B0E]/85 px-3.5 py-2 text-center backdrop-blur-sm">
                <p className="text-lg font-bold text-zinc-100 sm:text-xl">
                  {availableCount}
                </p>
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Phòng trống
                </p>
              </div>
              <div className="rounded-xl border border-[#2A2A33] bg-[#0A0B0E]/85 px-3.5 py-2 text-center backdrop-blur-sm">
                <p className="text-lg font-bold text-zinc-100 sm:text-xl">
                  {rooms.length}
                </p>
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  Tổng nguồn
                </p>
              </div>
            </div>
          </div>

          {/* Right (~40%): Isometric 3D Loft Mini-Room (hidden on mobile < md) */}
          <div className="relative hidden md:col-span-2 md:block md:h-[245px] lg:h-[275px]">
            <HeroRoom3D pointerTargetRef={heroRef} />
            {/* Soft gradient blend between left copy and 3D canvas */}
            <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#0F1115] via-[#0F1115]/45 to-transparent" />
          </div>
        </div>
      </section>

      {!isConfigured && isFallback && (
        <div className="flex items-start gap-2.5 rounded-xl border border-zinc-700/80 bg-[#141418] px-3.5 py-2.5 text-xs text-zinc-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
          <p>
            Đang hiển thị <strong className="text-zinc-100">dữ liệu mẫu</strong> vì
            chưa cấu hình biến môi trường Supabase (
            <code className="rounded bg-[#1C1C22] px-1 py-0.5 text-[11px] text-zinc-200">
              NEXT_PUBLIC_SUPABASE_URL
            </code>
            ). Mọi thao tác đặt lịch và quản trị demo vẫn hoạt động bình thường trên trình duyệt.
          </p>
        </div>
      )}

      {/* Search & Filters */}
      <RoomFilters
        filters={filters}
        totalCount={filteredRooms.length}
        districts={districts}
        onChange={handleFilterChange}
        onReset={() => handleFilterChange(DEFAULT_FILTERS)}
      />

      {/* Room Grid: 2 cols mobile, 3 cols md, 4 cols xl */}
      {paginatedRooms.length > 0 ? (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {paginatedRooms.map((room) => (
            <RoomCard key={room.id} room={room} onBook={setSelectedRoom} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#26262E] bg-[#141418] px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-700 bg-[#1C1C22] text-zinc-400">
            <SearchX className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-zinc-100">
            Không tìm thấy phòng phù hợp
          </h3>
          <p className="mt-1 max-w-sm text-xs text-zinc-400">
            Hãy thử thay đổi bộ lọc quận/phường, khoảng giá hoặc từ khóa tìm kiếm.
          </p>
          <button
            type="button"
            onClick={() => handleFilterChange(DEFAULT_FILTERS)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-white"
          >
            <Building2 className="h-3.5 w-3.5" />
            Xem tất cả phòng
          </button>
        </div>
      )}

      {/* Pagination */}
      <Pagination
        currentPage={safePage}
        totalPages={totalPages}
        onPageChange={handlePageChange}
      />

      {/* Booking Modal */}
      <BookingModal room={selectedRoom} onClose={() => setSelectedRoom(null)} />
    </div>
  );
}
