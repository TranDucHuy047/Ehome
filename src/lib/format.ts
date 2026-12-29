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

const KNOWN_DATE_STREETS = new Set([
  "3/2",
  "19/5",
  "30/4",
  "2/9",
  "1/5",
  "8/3",
  "20/10",
  "26/3",
  "23/9",
  "10/3",
  "22/12",
  "19/8",
  "2/4",
]);

function stripAccents(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

export function formatArea(area: number | null | undefined): string | null {
  if (typeof area !== "number" || !Number.isFinite(area) || area < 1) {
    return null;
  }
  const display = Number.isInteger(area) ? String(area) : String(area);
  return `${display} m²`;
}

export function sanitizePublicStreetAddress(raw: string): string {
  let s = (raw || "").trim();
  if (!s) return "";

  // Drop trailing district/city descriptors after comma if street is in first segment
  s = s.replace(/\s*\([^)]*\)/g, " ").trim();
  // Remove leading prefixes like "Địa chỉ:", "Đ/c:", "Nhà số", "Nhà", "Số", "Hẻm"
  s = s
    .replace(
      /^(?:địa\s*chỉ|đ\/c|dc|khu\s*vực|vị\s*trí)\s*[:\-–]?\s*/i,
      ""
    )
    .replace(/^(?:nhà\s*(?:số)?|số|hẻm|ngõ|ngách)\s+/i, "")
    .trim();

  // Strip house/alley number prefix (e.g., "28/4 ", "150/17A ", "180 ", "418/2B "),
  // while keeping date-named streets like "3/2", "30/4", "19/5"
  const numMatch = s.match(
    /^(\d+[A-Za-z]?(?:\s*[/\-–]\s*\d+[A-Za-z0-9]*)*)\s+(.+)$/
  );
  if (numMatch) {
    const tokenNorm = numMatch[1].replace(/\s+/g, "");
    if (!KNOWN_DATE_STREETS.has(tokenNorm)) {
      s = numMatch[2].trim();
    }
  }

  // Also strip leading duplicate "Đường Đường"
  s = s.replace(/^(?:đường|phố)\s+(?:đường|phố)\s+/i, "Đường ");
  // Remove internal separators like " - Tân Bình"
  s = s.replace(/\s*-\s*(?:tân\s*bình|phú\s*nhuận|tân\s*phú|bình\s*thạnh|gò\s*vấp|thủ\s*đức).*$/i, "");
  // Remove trailing ward markers inside the street segment (e.g., "Hoàng Hoa Thám Phường Tân Bình", "Lê Văn Sỹ, P.1")
  s = s.replace(
    /[,\s]+(?:phường|p\.?)\s*(?:tân\s*sơn\s*h[òo]a|tân\s*sơn\s*nhất|tân\s*sơn|tân\s*bình|đức\s*nhuận|bảy\s*hiền|\d{1,2})\b.*$/i,
    ""
  );
  s = s.replace(/,\s*(?:tp\.?\s*hcm|hồ\s*chí\s*minh).*$/i, "");
  s = s.replace(/^[,.\-–\s]+|[,.\-–\s]+$/g, "");
  s = s.replace(/\s{2,}/g, " ");

  if (!s) return "";

  const sNorm = stripAccents(s);
  if (/^(?:quan\s+|tp\.?\s*|tan\s+binh|phu\s+nhuan|tan\s+phu|binh\s+thanh|go\s+vap|thu\s+duc)/.test(sNorm)) {
    return "";
  }

  if (!/^(?:đường|phố)\s+/i.test(s)) {
    s = `Đường ${s}`;
  }
  return s;
}

export function formatFullAddress(
  address: string,
  _ward?: string | null,
  district?: string | null
): string {
  const street = sanitizePublicStreetAddress(address);
  const cleanDistrict = (district || "").trim();

  if (street && cleanDistrict) {
    const streetNorm = stripAccents(street);
    const distCore = stripAccents(cleanDistrict)
      .replace(/^(?:quan|tp\.?\s*)\s*/, "")
      .trim();
    if (distCore && streetNorm.includes(distCore)) {
      return street;
    }
    return `${street}, ${cleanDistrict}`;
  }
  return street || cleanDistrict;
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
  const areaLabel = formatArea(room.area);
  const specParts = [
    `Loại: ${room.room_type}`,
    ...(areaLabel ? [`Diện tích: ${areaLabel}`] : []),
    `Trạng thái: ${statusLabel}`,
  ];

  return [
    `[Phòng ${room.room_code}] ${room.title}`,
    `• Giá thuê: ${formatPricePerMonth(room.price)} (Cọc: ${formatPrice(room.deposit)})`,
    `• Khu vực: ${formatFullAddress(room.address, room.ward, room.district)}`,
    `• ${specParts.join(" | ")}`,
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
