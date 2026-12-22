import type {
  AmenityKey,
  BookingStatus,
  RoomStatus,
  ServiceFees,
  TimeSlot,
} from "@/types/database";

export const TIME_SLOTS: TimeSlot[] = [
  "09:00",
  "11:00",
  "14:00",
  "16:00",
  "18:30",
  "20:00",
];

export const PAGE_SIZE = 8;

export interface AmenityMeta {
  key: AmenityKey;
  label: string;
  shortLabel: string;
}

export const AMENITY_LIST: AmenityMeta[] = [
  { key: "ac", label: "Máy lạnh Inverter", shortLabel: "Máy lạnh" },
  { key: "washer", label: "Máy giặt riêng", shortLabel: "Máy giặt" },
  { key: "fridge", label: "Tủ lạnh 2 cửa", shortLabel: "Tủ lạnh" },
  { key: "bed", label: "Giường & nệm cao su", shortLabel: "Giường nệm" },
  { key: "wardrobe", label: "Tủ quần áo lớn", shortLabel: "Tủ đồ" },
  { key: "kitchen", label: "Kệ bếp nấu ăn", shortLabel: "Bếp" },
  { key: "balcony", label: "Ban công thoáng", shortLabel: "Ban công" },
  { key: "elevator", label: "Thang máy tốc độ cao", shortLabel: "Thang máy" },
  { key: "parking", label: "Hầm để xe rộng", shortLabel: "Bãi xe" },
  { key: "security", label: "Khóa vân tay & Camera 24/7", shortLabel: "An ninh" },
  { key: "wifi", label: "Wifi cáp quang", shortLabel: "Wifi" },
  { key: "pet", label: "Cho phép thú cưng", shortLabel: "Thú cưng" },
];

export const AMENITY_MAP: Record<AmenityKey, AmenityMeta> = AMENITY_LIST.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<AmenityKey, AmenityMeta>
);

export const ROOM_TYPES = [
  "Phòng",
  "Studio",
  "Duplex",
  "1 Phòng ngủ",
  "Gác lửng",
] as const;

export const DEFAULT_SERVICE_FEES: ServiceFees = {
  electricity: "3.800 đ/kWh",
  water: "100.000 đ/người/tháng",
  parking: "120.000 đ/xe/tháng",
  trash: "30.000 đ/phòng/tháng",
  wifi: "Miễn phí",
};

export interface PriceRangeOption {
  value: string;
  label: string;
  min: number;
  max: number;
}

export const PRICE_RANGES: PriceRangeOption[] = [
  { value: "all", label: "Tất cả mức giá", min: 0, max: Number.POSITIVE_INFINITY },
  { value: "under-3.5", label: "Dưới 3.5 triệu", min: 0, max: 3_500_000 },
  { value: "3.5-5", label: "3.5 – 5 triệu", min: 3_500_000, max: 5_000_000 },
  { value: "5-7", label: "5 – 7 triệu", min: 5_000_000, max: 7_000_000 },
  { value: "over-7", label: "Trên 7 triệu", min: 7_000_000, max: Number.POSITIVE_INFINITY },
];

export const DISTRICTS_WARDS: Record<string, string[]> = {
  "Quận Tân Bình": [
    "Phường Tân Bình",
    "Phường Tân Sơn",
    "Phường Tân Sơn Hòa",
    "Phường Tân Sơn Nhất",
    "Phường Bảy Hiền",
    "Phường 2",
    "Phường 6",
    "Phường 8",
    "Phường 11",
    "Phường 12",
    "Phường 13",
    "Phường 14",
    "Phường 15",
  ],
  "Quận Phú Nhuận": [
    "Phường Đức Nhuận",
    "Phường 2",
    "Phường 3",
    "Phường 7",
    "Phường 9",
    "Phường 11",
    "Phường 15",
  ],
  "Quận Tân Phú": [
    "Phường Tân Thành",
    "Phường Tân Quý",
    "Phường Sơn Kỳ",
    "Phường Hòa Thạnh",
    "Phường Phú Thọ Hòa",
  ],
  "Quận Bình Thạnh": ["Phường 1", "Phường 12", "Phường 19", "Phường 25", "Phường 26"],
  "Quận 1": ["Phường Bến Nghé", "Phường Đa Kao", "Phường Tân Định", "Phường Cô Giang"],
  "Quận 3": ["Phường Võ Thị Sáu", "Phường 4", "Phường 9", "Phường 12"],
  "Quận 7": ["Phường Tân Phong", "Phường Tân Hưng", "Phường Phú Mỹ", "Phường Bình Thuận"],
  "Quận 10": ["Phường 10", "Phường 12", "Phường 14", "Phường 15"],
  "TP. Thủ Đức": ["Phường Thảo Điền", "Phường An Phú", "Phường Hiệp Bình Chánh", "Phường Linh Trung"],
  "Quận Gò Vấp": ["Phường 5", "Phường 7", "Phường 10", "Phường 17"],
};

export const ROOM_STATUS_META: Record<
  RoomStatus,
  { label: string; className: string; dotClassName: string }
> = {
  available: {
    label: "Trống",
    className: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30",
    dotClassName: "bg-emerald-400",
  },
  deposited: {
    label: "Đã cọc",
    className: "bg-zinc-800/90 text-zinc-400 border border-zinc-700",
    dotClassName: "bg-zinc-500",
  },
};

export const BOOKING_STATUS_META: Record<
  BookingStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Chờ xác nhận",
    className: "bg-zinc-800 text-zinc-200 border border-zinc-600",
  },
  confirmed: {
    label: "Đã chốt lịch",
    className: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30",
  },
  cancelled: {
    label: "Đã hủy",
    className: "bg-red-500/10 text-red-300 border border-red-500/25",
  },
};

export const BRAND_NAME = "eHome";
export const BRAND_TAGLINE = "EHOME.ID.VN";
export const SALE_NAME = "Đức Huy";
export const SUPPORT_HOTLINE = "038.498.7989";
export const SUPPORT_ZALO = "0384987989";
export const SUPPORT_EMAIL = "contact@ehome.id.vn";
export const COMPANY_ADDRESS = "109 Cộng Hòa, Quận Tân Bình, TP. Hồ Chí Minh";
export const COMPANY_MAP_EMBED_URL =
  "https://maps.google.com/maps?q=109%20C%E1%BB%99ng%20H%C3%B2a,%20T%C3%A2n%20B%C3%ACnh,%20TP.%20H%E1%BB%93%20Ch%C3%AD%20Minh&t=&z=16&ie=UTF8&iwloc=&output=embed";
export const COMPANY_MAP_LINK_URL =
  "https://www.google.com/maps/search/?api=1&query=109+C%E1%BB%99ng+H%C3%B2a,+T%C3%A2n+B%C3%ACnh,+TP.+H%E1%BB%93+Ch%C3%AD+Minh";
export const STORAGE_BUCKET = "room-images";
