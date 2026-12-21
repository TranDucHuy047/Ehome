import React, { Suspense } from "react";
import { connection } from "next/server";
import { RoomDetailClient } from "@/components/rooms/RoomDetailClient";
import { MOCK_ROOMS } from "@/lib/mock-data";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Room } from "@/types/database";

async function RoomDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const configured = isSupabaseConfigured();

  let room: Room | null = null;
  if (configured) {
    await connection();
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("rooms")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      room = (data as Room) ?? null;
    }
  } else {
    room = MOCK_ROOMS.find((r) => r.id === id) ?? null;
  }

  return (
    <RoomDetailClient
      roomId={id}
      initialRoom={room}
      isConfigured={configured}
    />
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-96 animate-pulse rounded-2xl border border-[#26262E] bg-[#141418] lg:col-span-7" />
        <div className="h-96 animate-pulse rounded-2xl border border-[#26262E] bg-[#141418] lg:col-span-5" />
      </div>
    </div>
  );
}

export default function RoomDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <RoomDetailLoader params={params} />
    </Suspense>
  );
}
