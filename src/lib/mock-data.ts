import type { AmenityKey, Booking, Room, RoomStatus } from "@/types/database";

const PHOTO_POOL: string[] = [
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1536376072261-38c75010e6c9?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1000&q=80",
];

interface RoomSeed {
  code: string;
  title: string;
  address: string;
  district: string;
  ward: string;
  type: string;
  price: number;
  area: number;
  status: RoomStatus;
  amenities: AmenityKey[];
}

const ROOM_SEEDS: RoomSeed[] = [
  { code: "203", title: "Phòng cửa sổ trời tối giản gần Hàng Xanh", address: "148/12 Nguyễn Gia Trí", district: "Quận Bình Thạnh", ward: "Phường 25", type: "Phòng", price: 3600000, area: 20, status: "available", amenities: ["ac", "washer", "bed", "wardrobe", "wifi", "security", "parking"] },
  { code: "305", title: "Studio ban công thoáng view thành phố", address: "45/8 Điện Biên Phủ", district: "Quận Bình Thạnh", ward: "Phường 19", type: "Studio", price: 5200000, area: 28, status: "available", amenities: ["ac", "washer", "fridge", "bed", "wardrobe", "kitchen", "balcony", "elevator", "wifi", "security"] },
  { code: "102", title: "Phòng full nội thất tone xám hiện đại", address: "212/4 Lê Văn Sỹ", district: "Quận 3", ward: "Phường 12", type: "Phòng", price: 4400000, area: 24, status: "deposited", amenities: ["ac", "fridge", "bed", "wardrobe", "kitchen", "wifi", "security"] },
  { code: "408", title: "Duplex trần cao gần cầu Ánh Sao", address: "78 Nguyễn Thị Thập", district: "Quận 7", ward: "Phường Tân Phong", type: "Duplex", price: 6800000, area: 38, status: "available", amenities: ["ac", "washer", "fridge", "bed", "wardrobe", "kitchen", "balcony", "elevator", "parking", "security", "wifi", "pet"] },
  { code: "201", title: "Gác lửng cao cấp khu Thảo Điền yên tĩnh", address: "19 Xuân Thủy", district: "TP. Thủ Đức", ward: "Phường Thảo Điền", type: "Gác lửng", price: 5900000, area: 32, status: "available", amenities: ["ac", "washer", "fridge", "bed", "wardrobe", "kitchen", "balcony", "parking", "security", "wifi"] },
  { code: "502", title: "Căn hộ 1PN trung tâm Quận 1 sang trọng", address: "64/3 Nguyễn Đình Chiểu", district: "Quận 1", ward: "Phường Đa Kao", type: "1 Phòng ngủ", price: 8500000, area: 42, status: "available", amenities: ["ac", "washer", "fridge", "bed", "wardrobe", "kitchen", "balcony", "elevator", "parking", "security", "wifi"] },
  { code: "108", title: "Phòng tiết kiệm sạch đẹp hẻm xe hơi", address: "330/15 Phan Văn Trị", district: "Quận Gò Vấp", ward: "Phường 5", type: "Phòng", price: 2900000, area: 18, status: "available", amenities: ["ac", "bed", "wardrobe", "parking", "security", "wifi"] },
  { code: "304", title: "Studio ánh sáng tự nhiên gần Phan Xích Long", address: "92/6 Hoa Sứ", district: "Quận Phú Nhuận", ward: "Phường 7", type: "Studio", price: 4800000, area: 26, status: "deposited", amenities: ["ac", "washer", "fridge", "bed", "wardrobe", "kitchen", "elevator", "wifi", "security"] },
  { code: "209", title: "Phòng mới 100% gần Đại học Bách Khoa", address: "268/9 Lý Thường Kiệt", district: "Quận 10", ward: "Phường 14", type: "Phòng", price: 3900000, area: 22, status: "available", amenities: ["ac", "washer", "bed", "wardrobe", "kitchen", "parking", "security", "wifi"] },
  { code: "401", title: "Studio ban công rộng hướng gió mát", address: "15B Nguyễn Hữu Cảnh", district: "Quận Bình Thạnh", ward: "Phường 19", type: "Studio", price: 5600000, area: 30, status: "available", amenities: ["ac", "washer", "fridge", "bed", "wardrobe", "kitchen", "balcony", "elevator", "security", "wifi"] },
  { code: "105", title: "Gác lửng gỗ sang trọng giờ giấc tự do", address: "102/7 Hoàng Sa", district: "Quận 1", ward: "Phường Tân Định", type: "Gác lửng", price: 6200000, area: 34, status: "available", amenities: ["ac", "washer", "fridge", "bed", "wardrobe", "kitchen", "elevator", "security", "wifi", "pet"] },
  { code: "603", title: "Duplex kính lớn view Landmark 81", address: "88/2 Ung Văn Khiêm", district: "Quận Bình Thạnh", ward: "Phường 25", type: "Duplex", price: 7400000, area: 40, status: "deposited", amenities: ["ac", "washer", "fridge", "bed", "wardrobe", "kitchen", "balcony", "elevator", "parking", "security", "wifi"] },
];

const EXTRA_PREFIXES = [
  "Suite Noir",
  "Phòng tối giản",
  "Studio hiện đại",
  "Căn hộ dịch vụ",
];

function generateRooms(): Room[] {
  const baseTime = new Date("2026-12-21T09:00:00Z").getTime();
  const rooms: Room[] = [];

  for (let i = 0; i < 48; i++) {
    const seed = ROOM_SEEDS[i % ROOM_SEEDS.length];
    const batch = Math.floor(i / ROOM_SEEDS.length);
    const numCode = batch === 0 ? seed.code : `${batch + 1}${seed.code.slice(-2)}`;
    const priceAdjust = batch === 0 ? 0 : (batch * 250000) - ((i % 3) * 150000);
    const price = Math.max(2600000, seed.price + priceAdjust);
    const area = batch === 0 ? seed.area : seed.area + (batch % 2 === 0 ? 2 : 4);
    const status: RoomStatus = batch === 0 ? seed.status : i % 5 === 2 ? "deposited" : "available";
    const imgStart = i % PHOTO_POOL.length;
    const images = [
      PHOTO_POOL[imgStart],
      PHOTO_POOL[(imgStart + 2) % PHOTO_POOL.length],
      PHOTO_POOL[(imgStart + 5) % PHOTO_POOL.length],
      PHOTO_POOL[(imgStart + 7) % PHOTO_POOL.length],
    ];
    const createdAt = new Date(baseTime - (i * 6 + 3) * 3600 * 1000).toISOString();
    const updatedAt = new Date(baseTime - (i * 2 + 1) * 3600 * 1000).toISOString();
    const prefix = batch === 0 ? "" : `${EXTRA_PREFIXES[batch % EXTRA_PREFIXES.length]} – `;

    rooms.push({
      id: `room-${String(i + 1).padStart(3, "0")}`,
      room_code: numCode,
      title: `${prefix}${seed.title}`,
      price,
      deposit: price,
      address: batch === 0 ? seed.address : `${Number(seed.address.split("/")[0].replace(/\D/g, "") || 100) + batch * 14}/${(i % 15) + 1} ${seed.address.split(" ").slice(1).join(" ")}`,
      district: seed.district,
      ward: seed.ward,
      room_type: seed.type,
      area,
      status,
      description: `Không gian sống chuẩn tối giản tông đen – bạc – xám tại ${seed.district}. Phòng được thiết kế tối ưu ánh sáng tự nhiên, cách âm tốt, cửa khóa vân tay 24/7 và không chung chủ. Vị trí thuận tiện di chuyển ra các trục đường lớn, siêu thị, quán cà phê và trường đại học trong bán kính 5 phút chạy xe.`,
      amenities: seed.amenities,
      images,
      service_fees: {
        electricity: i % 3 === 0 ? "3.800 đ/kWh" : "4.000 đ/kWh",
        water: i % 2 === 0 ? "100.000 đ/người/tháng" : "20.000 đ/m³",
        parking: price >= 6000000 ? "Miễn phí 1 xe" : "120.000 đ/xe/tháng",
        trash: "30.000 đ/phòng/tháng",
        wifi: "Miễn phí",
      },
      created_at: createdAt,
      updated_at: updatedAt,
    });
  }

  return rooms;
}

export const MOCK_ROOMS: Room[] = generateRooms();

export const MOCK_BOOKINGS: Booking[] = [
  {
    id: "booking-demo-001",
    room_id: "room-001",
    user_id: "demo-user-001",
    customer_name: "Nguyễn Minh Anh",
    customer_phone: "0912345678",
    customer_email: "khach@demo.roomstored.vn",
    viewing_date: "2026-12-23",
    time_slot: "18:30",
    note: "Mình đi làm về lúc 18h, nhờ sale gọi trước 15 phút ạ.",
    status: "confirmed",
    created_at: "2026-12-20T08:30:00Z",
    updated_at: "2026-12-20T09:15:00Z",
  },
  {
    id: "booking-demo-002",
    room_id: "room-002",
    user_id: "demo-user-001",
    customer_name: "Nguyễn Minh Anh",
    customer_phone: "0912345678",
    customer_email: "khach@demo.roomstored.vn",
    viewing_date: "2026-12-24",
    time_slot: "14:00",
    note: "Muốn xem thêm chỗ để xe hơi gần tòa nhà.",
    status: "pending",
    created_at: "2026-12-21T03:10:00Z",
    updated_at: "2026-12-21T03:10:00Z",
  },
  {
    id: "booking-demo-003",
    room_id: "room-004",
    user_id: "demo-guest-002",
    customer_name: "Trần Quốc Bảo",
    customer_phone: "0987654321",
    customer_email: "bao.tran@gmail.com",
    viewing_date: "2026-12-22",
    time_slot: "11:00",
    note: "Mình có nuôi 1 bé mèo nhỏ đã triệt sản.",
    status: "pending",
    created_at: "2026-12-21T02:00:00Z",
    updated_at: "2026-12-21T02:00:00Z",
  },
];
