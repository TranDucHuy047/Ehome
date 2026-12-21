export type UserRole = "user" | "admin";

export type RoomStatus = "available" | "deposited";

export type BookingStatus = "pending" | "confirmed" | "cancelled";

export type TimeSlot = "09:00" | "11:00" | "14:00" | "16:00" | "18:30" | "20:00";

export type AmenityKey =
  | "ac"
  | "washer"
  | "fridge"
  | "bed"
  | "wardrobe"
  | "kitchen"
  | "balcony"
  | "elevator"
  | "parking"
  | "security"
  | "wifi"
  | "pet";

export interface ServiceFees {
  electricity: string;
  water: string;
  parking: string;
  trash: string;
  wifi: string;
}

export interface Profile {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  updated_at?: string;
}

export interface Room {
  id: string;
  room_code: string;
  title: string;
  price: number;
  deposit: number;
  address: string;
  district: string;
  ward: string;
  room_type: string;
  area: number;
  status: RoomStatus;
  description: string;
  amenities: AmenityKey[];
  images: string[];
  service_fees: ServiceFees;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  room_id: string;
  user_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  viewing_date: string; // YYYY-MM-DD
  time_slot: TimeSlot;
  note: string;
  status: BookingStatus;
  created_at: string;
  updated_at: string;
}

export interface BookingWithRoom extends Booking {
  room: Pick<
    Room,
    "id" | "room_code" | "title" | "price" | "address" | "district" | "images" | "status"
  > | null;
}

export interface RoomFilterState {
  search: string;
  district: string;
  ward: string;
  priceRange: string;
  status: "all" | RoomStatus;
}
