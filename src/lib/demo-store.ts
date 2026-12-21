"use client";

import { MOCK_BOOKINGS, MOCK_ROOMS } from "@/lib/mock-data";
import type { Booking, BookingStatus, BookingWithRoom, Profile, Room, RoomStatus } from "@/types/database";

const ROOMS_KEY = "roomstored_demo_rooms_v1";
const BOOKINGS_KEY = "roomstored_demo_bookings_v1";
const USER_KEY = "roomstored_demo_user_v1";

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export function getDemoRooms(): Room[] {
  const stored = safeRead<Room[] | null>(ROOMS_KEY, null);
  if (!stored || stored.length === 0) {
    return MOCK_ROOMS;
  }
  return stored;
}

export function saveDemoRooms(rooms: Room[]): void {
  safeWrite(ROOMS_KEY, rooms);
}

export function upsertDemoRoom(room: Room): Room[] {
  const rooms = getDemoRooms();
  const exists = rooms.some((r) => r.id === room.id);
  const next = exists
    ? rooms.map((r) => (r.id === room.id ? { ...room, updated_at: new Date().toISOString() } : r))
    : [{ ...room, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }, ...rooms];
  saveDemoRooms(next);
  return next;
}

export function deleteDemoRoom(id: string): Room[] {
  const next = getDemoRooms().filter((r) => r.id !== id);
  saveDemoRooms(next);
  return next;
}

export function toggleDemoRoomStatus(id: string, status: RoomStatus): Room[] {
  const next = getDemoRooms().map((r) =>
    r.id === id ? { ...r, status, updated_at: new Date().toISOString() } : r
  );
  saveDemoRooms(next);
  return next;
}

export function getDemoBookings(): Booking[] {
  const stored = safeRead<Booking[] | null>(BOOKINGS_KEY, null);
  if (!stored) {
    return MOCK_BOOKINGS;
  }
  return stored;
}

export function saveDemoBookings(bookings: Booking[]): void {
  safeWrite(BOOKINGS_KEY, bookings);
}

export function addDemoBooking(booking: Omit<Booking, "id" | "created_at" | "updated_at">): Booking {
  const now = new Date().toISOString();
  const created: Booking = {
    ...booking,
    id: `booking-${Date.now()}`,
    created_at: now,
    updated_at: now,
  };
  const next = [created, ...getDemoBookings()];
  saveDemoBookings(next);
  return created;
}

export function updateDemoBookingStatus(id: string, status: BookingStatus): Booking[] {
  const next = getDemoBookings().map((b) =>
    b.id === id ? { ...b, status, updated_at: new Date().toISOString() } : b
  );
  saveDemoBookings(next);
  return next;
}

export function attachRoomsToBookings(bookings: Booking[], rooms: Room[]): BookingWithRoom[] {
  const map = new Map(rooms.map((r) => [r.id, r]));
  return bookings.map((b) => {
    const room = map.get(b.room_id);
    return {
      ...b,
      room: room
        ? {
            id: room.id,
            room_code: room.room_code,
            title: room.title,
            price: room.price,
            address: room.address,
            district: room.district,
            images: room.images,
            status: room.status,
          }
        : null,
    };
  });
}

export function getDemoProfile(): Profile | null {
  return safeRead<Profile | null>(USER_KEY, null);
}

export function setDemoProfile(profile: Profile | null): void {
  if (typeof window === "undefined") return;
  if (!profile) {
    window.localStorage.removeItem(USER_KEY);
    return;
  }
  safeWrite(USER_KEY, profile);
}
