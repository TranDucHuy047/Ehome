"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Loader2,
  MessageCircle,
  Send,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { SALE_NAME, SUPPORT_ZALO } from "@/lib/constants";
import { formatShortDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { ChatConversation, ChatMessage } from "@/types/database";

const SESSION_KEY = "ehome_chat_session_v1";
const DEMO_MSGS_KEY = "ehome_chat_demo_msgs_v1";

interface ChatSession {
  token: string;
  conversationId: string | null;
  name: string;
  phone: string;
  lastSeenAdminId?: string;
}

const QUICK_PROMPTS = [
  "Tìm phòng dưới 4 triệu",
  "Cần phòng gác lửng Tân Bình",
  "Mình muốn hẹn xem phòng hôm nay",
];

function generateToken(): string {
  const random =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  return `eh_${random.replace(/-/g, "")}`;
}

function readSession(): ChatSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ChatSession>;
    if (!parsed.token || parsed.token.length < 12) return null;
    return {
      token: parsed.token,
      conversationId: parsed.conversationId ?? null,
      name: parsed.name ?? "",
      phone: parsed.phone ?? "",
      lastSeenAdminId: parsed.lastSeenAdminId,
    };
  } catch {
    return null;
  }
}

function writeSession(session: ChatSession): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
}

function readDemoMessages(): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DEMO_MSGS_KEY);
    return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

function writeDemoMessages(msgs: ChatMessage[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_MSGS_KEY, JSON.stringify(msgs));
  } catch {
    // ignore storage errors
  }
}

export function ChatWidget() {
  const pathname = usePathname();
  const { profile, isConfigured } = useAuth();

  const [open, setOpen] = useState(false);
  const [showInfoForm, setShowInfoForm] = useState(false);
  const [session, setSession] = useState<ChatSession | null>(null);
  const [visitorName, setVisitorName] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [hasUnreadReply, setHasUnreadReply] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(open);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  // Initialize visitor session lazily from localStorage + Auth profile
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      let existing = readSession();
      if (!existing) {
        existing = {
          token: generateToken(),
          conversationId: null,
          name: profile?.full_name || "",
          phone: profile?.phone || "",
        };
        writeSession(existing);
      }
      setSession(existing);
      setVisitorName(existing.name || profile?.full_name || "");
      setVisitorPhone(existing.phone || profile?.phone || "");
      if (!isConfigured) {
        setMessages(readDemoMessages());
      }
    });
    return () => {
      active = false;
    };
  }, [profile, isConfigured]);

  const fetchMessages = useCallback(
    async (convId: string, token: string) => {
      if (!isConfigured) {
        setMessages(readDemoMessages());
        return;
      }
      const supabase = createClient();
      if (!supabase) return;

      const { data, error: rpcErr } = await supabase.rpc("chat_get_messages", {
        p_conversation_id: convId,
        p_visitor_token: token,
      });
      if (rpcErr || !data) return;

      const rows = data as ChatMessage[];
      setMessages(rows);

      const lastAdmin = [...rows].reverse().find((m) => m.sender_role === "admin");
      if (lastAdmin) {
        const current = readSession();
        if (openRef.current) {
          if (current && current.lastSeenAdminId !== lastAdmin.id) {
            const next = { ...current, lastSeenAdminId: lastAdmin.id };
            writeSession(next);
            setSession(next);
          }
          setHasUnreadReply(false);
        } else if (current && current.lastSeenAdminId !== lastAdmin.id) {
          setHasUnreadReply(true);
        }
      }
    },
    [isConfigured]
  );

  // Poll messages & subscribe to Realtime when conversation exists
  useEffect(() => {
    if (!session?.conversationId || !isConfigured) return;
    const convId = session.conversationId;
    const token = session.token;
    let active = true;

    Promise.resolve().then(() => {
      if (active) void fetchMessages(convId, token);
    });

    const intervalMs = open ? 4000 : 15000;
    const timer = window.setInterval(() => {
      if (active) void fetchMessages(convId, token);
    }, intervalMs);

    const supabase = createClient();
    const channel = supabase
      ?.channel(`chat-visitor-${convId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: `conversation_id=eq.${convId}`,
        },
        () => {
          if (active) void fetchMessages(convId, token);
        }
      )
      .subscribe();

    return () => {
      active = false;
      window.clearInterval(timer);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, [session?.conversationId, session?.token, open, isConfigured, fetchMessages]);

  // Auto-scroll to latest message when opened or updated
  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const handleOpenToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    setError(null);
    if (nextOpen) {
      setHasUnreadReply(false);
      const lastAdmin = [...messages].reverse().find((m) => m.sender_role === "admin");
      if (session && lastAdmin) {
        const next = { ...session, lastSeenAdminId: lastAdmin.id };
        writeSession(next);
        setSession(next);
      }
    }
  };

  const handleSaveInfo = () => {
    if (!session) return;
    const next: ChatSession = {
      ...session,
      name: visitorName.trim(),
      phone: visitorPhone.trim(),
    };
    writeSession(next);
    setSession(next);
    setShowInfoForm(false);
  };

  const sendMessage = async (rawContent: string) => {
    const content = rawContent.trim();
    if (!content || sending || !session) return;

    setSending(true);
    setError(null);

    const cleanName = visitorName.trim() || profile?.full_name || "Khách truy cập";
    const cleanPhone = visitorPhone.trim() || profile?.phone || "";
    const nextSessionBase: ChatSession = {
      ...session,
      name: cleanName === "Khách truy cập" ? "" : cleanName,
      phone: cleanPhone,
    };

    try {
      if (!isConfigured) {
        const demoMsg: ChatMessage = {
          id: `demo_${generateToken()}`,
          conversation_id: "demo-conv",
          sender_role: "visitor",
          sender_name: cleanName,
          content,
          created_at: new Date().toISOString(),
        };
        const updated = [...messages, demoMsg];
        setMessages(updated);
        writeDemoMessages(updated);
        writeSession({ ...nextSessionBase, conversationId: "demo-conv" });
        setSession({ ...nextSessionBase, conversationId: "demo-conv" });
        setDraft("");
        return;
      }

      const supabase = createClient();
      if (!supabase) throw new Error("Chưa kết nối được máy chủ chat.");

      let convId = session.conversationId;
      if (!convId) {
        const { data: convData, error: convErr } = await supabase.rpc(
          "chat_start_or_get",
          {
            p_visitor_token: session.token,
            p_visitor_name: cleanName === "Khách truy cập" ? "" : cleanName,
            p_visitor_phone: cleanPhone,
            p_room_code: pathname?.startsWith("/rooms/")
              ? pathname.split("/")[2] || ""
              : "",
          }
        );
        if (convErr || !convData) {
          throw new Error(
            convErr?.message ||
              "Chưa khởi tạo bảng chat trên Supabase. Vui lòng chạy file supabase/chat_schema.sql."
          );
        }
        const conv = convData as ChatConversation;
        convId = conv.id;
      }

      const { data: msgData, error: sendErr } = await supabase.rpc(
        "chat_send_visitor_message",
        {
          p_conversation_id: convId,
          p_visitor_token: session.token,
          p_content: content,
          p_visitor_name: cleanName === "Khách truy cập" ? "" : cleanName,
          p_visitor_phone: cleanPhone,
        }
      );

      if (sendErr || !msgData) {
        throw new Error(sendErr?.message || "Không thể gửi tin nhắn.");
      }

      const updatedSession: ChatSession = {
        ...nextSessionBase,
        conversationId: convId,
      };
      writeSession(updatedSession);
      setSession(updatedSession);
      setMessages((prev) => [...prev, msgData as ChatMessage]);
      setDraft("");

      // Gửi thông báo đẩy về iPhone qua ntfy (không chặn luồng chat nếu lỗi)
      void fetch("/api/chat/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitor_name: cleanName,
          visitor_phone: cleanPhone,
          room_code: pathname?.startsWith("/rooms/")
            ? pathname.split("/")[2] || ""
            : "",
          content,
        }),
      }).catch(() => {});
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể gửi tin nhắn. Bạn có thể nhắn trực tiếp qua Zalo."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2.5 sm:bottom-5 sm:right-5">
      {/* Chat Window */}
      {open && (
        <section
          aria-label="Hộp thoại chat trực tiếp eHome"
          className="flex h-[500px] max-h-[76vh] w-[calc(100vw-2rem)] max-w-[370px] flex-col overflow-hidden rounded-2xl border border-[#2E2E38] bg-[#121216] shadow-[0_20px_60px_rgba(0,0,0,0.75)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#26262E] bg-[#17171D] px-3.5 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo-ehome.jpg"
                  alt="E-Home"
                  className="h-9 w-9 rounded-xl border border-zinc-700 bg-white object-contain p-0.5"
                />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#17171D]" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-zinc-100">
                  {SALE_NAME} • eHome
                </p>
                <p className="truncate text-[11px] text-emerald-400">
                  Trực tuyến • Hỗ trợ tư vấn 24/7
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowInfoForm((v) => !v)}
                title="Để lại tên / SĐT để dễ liên hệ"
                aria-label="Thông tin liên hệ"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-[#22222A] hover:text-zinc-100"
              >
                <UserRound className="h-4 w-4" />
              </button>
              <a
                href={`https://zalo.me/${SUPPORT_ZALO}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-zinc-700 bg-[#1F1F26] px-2 py-1 text-[10px] font-semibold text-zinc-200 transition hover:border-zinc-500 hover:text-white"
              >
                Zalo
              </a>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Thu gọn chat"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-[#22222A] hover:text-zinc-100"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Optional Visitor Contact Info */}
          {showInfoForm && (
            <div className="space-y-2 border-b border-[#26262E] bg-[#16161B] px-3.5 py-2.5">
              <p className="text-[11px] text-zinc-400">
                Để lại tên &amp; SĐT/Zalo để mình tư vấn nhanh hơn (không bắt buộc):
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  placeholder="Tên của bạn"
                  className="h-8 rounded-lg border border-[#2A2A33] bg-[#1C1C22] px-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-zinc-400"
                />
                <input
                  type="tel"
                  value={visitorPhone}
                  onChange={(e) => setVisitorPhone(e.target.value)}
                  placeholder="SĐT / Zalo"
                  className="h-8 rounded-lg border border-[#2A2A33] bg-[#1C1C22] px-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-zinc-400"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveInfo}
                  className="rounded-lg bg-zinc-100 px-3 py-1 text-[11px] font-semibold text-zinc-950 transition hover:bg-white"
                >
                  Lưu thông tin
                </button>
              </div>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3">
            {/* Welcome bubble */}
            <div className="flex flex-col items-start gap-1">
              <div className="max-w-[85%] rounded-2xl rounded-tl-sm border border-[#2A2A33] bg-[#1C1C22] px-3 py-2 text-xs leading-relaxed text-zinc-100">
                Xin chào! Mình là <strong>{SALE_NAME}</strong> bên{" "}
                <strong>eHome</strong>. Bạn đang tìm phòng khu vực nào hay tầm giá bao nhiêu? Nhắn ngay để mình gửi phòng trống đẹp nhất nhé!
              </div>
            </div>

            {/* Quick prompts when no messages yet */}
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    disabled={sending}
                    className="rounded-xl border border-zinc-700 bg-[#18181F] px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 transition hover:border-zinc-400 hover:bg-[#22222A] disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {messages.map((msg) => {
              const isVisitor = msg.sender_role === "visitor";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isVisitor ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[84%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                      isVisitor
                        ? "rounded-tr-sm bg-zinc-100 text-zinc-950 font-medium"
                        : "rounded-tl-sm border border-[#2A2A33] bg-[#1C1C22] text-zinc-100"
                    }`}
                  >
                    {msg.content}
                  </div>
                  <span className="mt-0.5 px-1 text-[10px] text-zinc-500">
                    {isVisitor ? "Bạn" : msg.sender_name || SALE_NAME} •{" "}
                    {formatShortDateTime(msg.created_at)}
                  </span>
                </div>
              );
            })}

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-200">
                {error}
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(draft);
            }}
            className="flex items-center gap-2 border-t border-[#26262E] bg-[#15151A] p-2.5"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Nhập tin nhắn..."
              maxLength={2000}
              className="h-10 flex-1 rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-3 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-zinc-400 sm:text-sm"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              aria-label="Gửi tin nhắn"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        </section>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={handleOpenToggle}
        aria-label={open ? "Đóng chat trực tiếp" : "Mở chat trực tiếp"}
        className="relative flex h-12 items-center gap-2 rounded-full border border-zinc-400/40 bg-zinc-100 px-4 text-sm font-bold text-zinc-950 shadow-[0_10px_30px_rgba(0,0,0,0.65)] transition hover:scale-[1.03] hover:bg-white active:scale-[0.98]"
      >
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <MessageCircle className="h-5 w-5" />
        )}
        <span className="hidden sm:inline">
          {open ? "Đóng chat" : "Chat trực tiếp"}
        </span>
        {!open && (
          <span
            className={`absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full ring-2 ring-[#0A0A0C] ${
              hasUnreadReply ? "animate-ping bg-emerald-400" : "bg-emerald-500"
            }`}
          />
        )}
      </button>
    </div>
  );
}
