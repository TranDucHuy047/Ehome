import { NextResponse } from "next/server";
import { normalizePhoneForZalo } from "@/lib/format";

interface ChatNotifyPayload {
  visitor_name?: string;
  visitor_phone?: string;
  room_code?: string;
  content?: string;
}

export async function POST(request: Request) {
  const topic = (process.env.NTFY_TOPIC ?? "").trim();
  if (!topic) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  let body: ChatNotifyPayload;
  try {
    body = (await request.json()) as ChatNotifyPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const content = (body.content ?? "").trim();
  if (!content) {
    return NextResponse.json({ ok: false, error: "Missing content" }, { status: 400 });
  }

  const visitorName = (body.visitor_name ?? "").trim() || "Khách truy cập";
  const visitorPhone = (body.visitor_phone ?? "").trim();
  const roomCode = (body.room_code ?? "").trim();
  const serverUrl = (process.env.NTFY_SERVER_URL ?? "https://ntfy.sh").replace(/\/+$/, "");
  const token = (process.env.NTFY_TOKEN ?? "").trim();

  const lines = [
    content,
    ...(visitorPhone ? [`SĐT/Zalo: ${visitorPhone}`] : []),
    ...(roomCode ? [`Đang xem phòng: ${roomCode}`] : []),
  ];

  const actions: { action: string; label: string; url: string }[] = [
    {
      action: "view",
      label: "Trả lời ngay",
      url: "https://www.ehome.id.vn/admin?tab=chat",
    },
  ];

  if (visitorPhone) {
    const telPhone = visitorPhone.replace(/[^\d+]/g, "");
    const zaloPhone = normalizePhoneForZalo(visitorPhone);
    if (telPhone.length >= 8) {
      actions.push({
        action: "view",
        label: "Gọi khách",
        url: `tel:${telPhone}`,
      });
    }
    if (zaloPhone.length >= 9) {
      actions.push({
        action: "view",
        label: "Mở Zalo",
        url: `https://zalo.me/${zaloPhone}`,
      });
    }
  }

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
        title: `Tin nhắn mới: ${visitorName}`,
        message: lines.join("\n"),
        priority: 4,
        tags: ["speech_balloon"],
        click: "https://www.ehome.id.vn/admin?tab=chat",
        actions,
      }),
    });

    if (!res.ok) {
      return NextResponse.json({ ok: false, status: res.status }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Notify failed" }, { status: 502 });
  }
}
