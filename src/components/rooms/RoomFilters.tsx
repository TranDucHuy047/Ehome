"use client";

import React from "react";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { DISTRICTS_WARDS, PRICE_RANGES } from "@/lib/constants";
import type { RoomFilterState, RoomStatus } from "@/types/database";

interface RoomFiltersProps {
  filters: RoomFilterState;
  totalCount: number;
  districtWardsMap: Record<string, string[]>;
  onChange: (next: RoomFilterState) => void;
  onReset: () => void;
}

export function RoomFilters({
  filters,
  totalCount,
  districtWardsMap,
  onChange,
  onReset,
}: RoomFiltersProps) {
  const districtList = Object.keys(districtWardsMap).length > 0
    ? Object.keys(districtWardsMap)
    : Object.keys(DISTRICTS_WARDS);
  const wards = filters.district ? districtWardsMap[filters.district] ?? [] : [];
  const hasActiveFilter =
    Boolean(filters.search.trim()) ||
    Boolean(filters.district) ||
    Boolean(filters.ward) ||
    filters.priceRange !== "all" ||
    filters.status !== "all";

  const statusTabs: { value: "all" | RoomStatus; label: string }[] = [
    { value: "all", label: "Tất cả" },
    { value: "available", label: "Trống" },
    { value: "deposited", label: "Đã cọc" },
  ];

  return (
    <section className="rounded-2xl border border-[#26262E] bg-[#141418] p-3 sm:p-4">
      <div className="flex flex-col gap-3">
        {/* Search & Quick Row */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
              placeholder="Tìm mã phòng, đường, tiêu đề..."
              className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-zinc-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 md:col-span-5 md:grid-cols-2">
            <select
              value={filters.district}
              onChange={(e) =>
                onChange({ ...filters, district: e.target.value, ward: "" })
              }
              aria-label="Lọc theo quận"
              className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-3 text-xs text-zinc-100 outline-none transition focus:border-zinc-400 sm:text-sm"
            >
              <option value="">Tất cả quận/huyện</option>
              {districtList.map((district) => (
                <option key={district} value={district}>
                  {district}
                </option>
              ))}
            </select>

            <select
              value={filters.ward}
              disabled={!filters.district}
              onChange={(e) => onChange({ ...filters, ward: e.target.value })}
              aria-label="Lọc theo phường"
              className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-3 text-xs text-zinc-100 outline-none transition focus:border-zinc-400 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              <option value="">Tất cả phường/xã</option>
              {wards.map((ward) => (
                <option key={ward} value={ward}>
                  {ward}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={filters.priceRange}
              onChange={(e) =>
                onChange({ ...filters, priceRange: e.target.value })
              }
              aria-label="Lọc theo khoảng giá"
              className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-3 text-xs text-zinc-100 outline-none transition focus:border-zinc-400 sm:text-sm"
            >
              {PRICE_RANGES.map((range) => (
                <option key={range.value} value={range.value}>
                  {range.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status pills + Count + Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <SlidersHorizontal className="mr-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
            {statusTabs.map((tab) => {
              const active = filters.status === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => onChange({ ...filters, status: tab.value })}
                  className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-zinc-200 bg-zinc-100 text-zinc-950"
                      : "border-[#2A2A33] bg-[#1C1C22] text-zinc-300 hover:border-zinc-500 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5 text-xs text-zinc-400">
            <span>
              Tìm thấy{" "}
              <strong className="font-semibold text-zinc-100">{totalCount}</strong>{" "}
              phòng
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-[#1C1C22] px-2.5 py-1 text-xs font-medium text-zinc-200 transition hover:border-zinc-500 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                Đặt lại
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
