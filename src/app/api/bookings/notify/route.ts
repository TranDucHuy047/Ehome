import { NextResponse } from "next/server";
import { formatDate, formatFullAddress, formatPricePerMonth, normalizePhoneForZalo } from "@/lib/format";

interface NotifyPayload {
  room_code?: string;
  room_address?: string;
  room_ward?: string;
  room_district?: string;
  room_price?: number;
  customer_name?: string;
  customer_phone?: string;
  viewing_date?: string;
  time_slot?: string;
  note?: string;
}

export async function POST(request: Request) {
  const topic = (process.env.NTFY_TOPIC ?? "").trim();
  if (!topic) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  let body: NotifyPayload;
  try {
    body = (await request.json()) as NotifyPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const roomCode = (body.room_code ?? "").trim();
  const customerName = (body.customer_name ?? "").trim();
  const customerPhone = (body.customer_phone ?? "").trim();
  const viewingDate = (body.viewing_date ?? "").trim();
  const timeSlot = (body.time_slot ?? "").trim();

  if (!roomCode || !customerName || !customerPhone || !viewingDate || !timeSlot) {
    return NextResponse.json({ ok: false, error: "Missing fields" }, { status: 400 });
  }

  const serverUrl = (process.env.NTFY_SERVER_URL ?? "https://ntfy.sh").replace(/\/+$/, "");
  const token = (process.env.NTFY_TOKEN ?? "").trim();
  const telPhone = customerPhone.replace(/[^\d+]/g, "");
  const zaloPhone = normalizePhoneForZalo(customerPhone);
  const addressText = formatFullAddress(
    body.room_address ?? "",
    body.room_ward ?? "",
    body.room_district ?? ""
  );
  const priceText =
    typeof body.room_price === "number" ? formatPricePerMonth(body.room_price) : "";

  const messageLines = [
    `Khách hàng: ${customerName}`,
    `SĐT/Zalo: ${customerPhone}`,
    `Thời gian xem: ${timeSlot} ngày ${formatDate(viewingDate)}`,
    ...(addressText ? [`Khu vực: ${addressText}`] : []),
    ...(priceText ? [`Giá thuê: ${priceText}`] : []),
    ...(body.note?.trim() ? [`Ghi chú: ${body.note.trim()}`] : []),
  ];

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  try {
    const res = await fetch(serverUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({
        topic,
        title: `Lịch xem phòng ${roomCode} (${timeSlot})`,
        message: messageLines.join("\n"),
        priority: 4,
        tags: ["house", "calendar"],
        click: "https://www.ehome.id.vn/admin",
        actions: [
          {
            action: "view",
            label: "Gọi khách",
            url: `tel:${telPhone}`,
          },
          {
            action: "view",
            label: "Mở Zalo",
            url: `https://zalo.me/${zaloPhone}`,
          },
          {
            action: "view",
            label: "Quản trị",
            url: "https://www.ehome.id.vn/admin",
          },
        ],
      }),
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, status: res.status },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Notification request failed" },
      { status: 502 }
    );
  }
}
