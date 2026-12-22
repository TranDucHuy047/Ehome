import { AMENITY_MAP, ROOM_STATUS_META } from "@/lib/constants";
import type { Room } from "@/types/database";

export function formatPrice(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "Thỏa thuận";
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(amount))} đ`;
}

export function formatPricePerMonth(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "Liên hệ";
  return `${formatPrice(amount)}/tháng`;
}

function stripAccents(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

export function formatFullAddress(
  address: string,
  ward?: string | null,
  district?: string | null
): string {
  const parts: string[] = [];
  const cleanAddr = (address || "").trim();
  const cleanWard = (ward || "").trim();
  const cleanDistrict = (district || "").trim();

  const addrNorm = stripAccents(cleanAddr);

  if (cleanAddr) parts.push(cleanAddr);

  if (cleanWard) {
    const wardCore = stripAccents(cleanWard).replace(/^phuong\s+/, "").trim();
    const wardPattern = /^\d+$/.test(wardCore)
      ? new RegExp(`(?:phuong|p\\.?)\\s*0?${wardCore}\\b`)
      : new RegExp(`\\b${wardCore.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
    if (!wardPattern.test(addrNorm)) {
      parts.push(cleanWard);
    }
  }

  if (cleanDistrict) {
    const distCore = stripAccents(cleanDistrict)
      .replace(/^(?:quan|tp\.?\s*)\s*/, "")
      .trim();
    if (distCore && !addrNorm.includes(distCore)) {
      parts.push(cleanDistrict);
    }
  }

  return parts.join(", ");
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function formatShortDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const mo = String(date.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mo} ${hh}:${mm}`;
}

export function formatRoomCopyText(room: Room): string {
  const statusLabel = ROOM_STATUS_META[room.status]?.label ?? room.status;
  const amenityLabels = room.amenities
    .map((key) => AMENITY_MAP[key]?.shortLabel ?? key)
    .join(", ");

  return [
    `[Phòng ${room.room_code}] ${room.title}`,
    `• Giá thuê: ${formatPricePerMonth(room.price)} (Cọc: ${formatPrice(room.deposit)})`,
    `• Địa chỉ: ${formatFullAddress(room.address, room.ward, room.district)}`,
    `• Loại: ${room.room_type} | Diện tích: ${room.area} m² | Trạng thái: ${statusLabel}`,
    `• Tiện ích: ${amenityLabels || "Cơ bản"}`,
    `• Phí dịch vụ: Điện ${room.service_fees.electricity} | Nước ${room.service_fees.water} | Xe ${room.service_fees.parking}`,
  ].join("\n");
}

export function normalizePhoneForZalo(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("84") && digits.length >= 11) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

export function getTodayDateInputValue(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
