import React, { Suspense } from "react";
import { connection } from "next/server";
import { HomeClient } from "@/components/rooms/HomeClient";
import { MOCK_ROOMS } from "@/lib/mock-data";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Room } from "@/types/database";

async function fetchInitialRooms(): Promise<{
  rooms: Room[];
  usingFallback: boolean;
  isConfigured: boolean;
}> {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return { rooms: MOCK_ROOMS, usingFallback: true, isConfigured: false };
  }

  // Ensure every request loads fresh rooms from Supabase (never stale prerendered mock HTML)
  await connection();

  const supabase = await createClient();
  if (!supabase) {
    return { rooms: MOCK_ROOMS, usingFallback: true, isConfigured: false };
  }

  const { data, error } = await supabase
    .from("rooms")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !data || data.length === 0) {
    return { rooms: MOCK_ROOMS, usingFallback: true, isConfigured: true };
  }

  return { rooms: data as Room[], usingFallback: false, isConfigured: true };
}

async function RoomsLoader() {
  const { rooms, usingFallback, isConfigured } = await fetchInitialRooms();
  return (
    <HomeClient
      initialRooms={rooms}
      usingFallback={usingFallback}
      isConfigured={isConfigured}
    />
  );
}

function HomeSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-5 px-3 py-4 sm:px-6 sm:py-6">
      <div className="h-28 animate-pulse rounded-2xl border border-[#26262E] bg-[#141418]" />
      <div className="h-24 animate-pulse rounded-2xl border border-[#26262E] bg-[#141418]" />
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="h-80 animate-pulse rounded-2xl border border-[#26262E] bg-[#141418]"
          />
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <RoomsLoader />
    </Suspense>
  );
}
