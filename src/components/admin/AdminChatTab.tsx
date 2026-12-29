"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Loader2,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
} from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { SALE_NAME } from "@/lib/constants";
import { formatShortDateTime, normalizePhoneForZalo } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { ChatConversation, ChatMessage } from "@/types/database";

interface AdminChatTabProps {
  isConfigured: boolean;
  onUnreadChange?: (count: number) => void;
}

export function AdminChatTab({
  isConfigured,
  onUnreadChange,
}: AdminChatTabProps) {
  const { showToast } = useToast();

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }
    const supabase = createClient();
    if (!supabase) return;

    const { data, error } = await supabase
      .from("chat_conversations")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(100);

    if (error) {
      if (
        error.code === "42P01" ||
        error.message.includes("chat_conversations")
      ) {
        setSchemaMissing(true);
      }
      setLoading(false);
      return;
    }

    const rows = (data as ChatConversation[]) ?? [];
    setSchemaMissing(false);
    setConversations(rows);
    setLoading(false);

    const totalUnread = rows.reduce((sum, c) => sum + (c.unread_by_admin || 0), 0);
    onUnreadChange?.(totalUnread);
  }, [isConfigured, onUnreadChange]);

  const loadMessages = useCallback(
    async (convId: string) => {
      if (!isConfigured) return;
      const supabase = createClient();
      if (!supabase) return;

      const { data } = await supabase
        .from("chat_messages")
        .select("*")
        .eq("conversation_id", convId)
        .order("created_at", { ascending: true })
        .limit(200);

      if (data) {
        setMessages(data as ChatMessage[]);
      }
    },
    [isConfigured]
  );

  // Initial fetch + polling + realtime
  useEffect(() => {
    if (!isConfigured) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }

    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadConversations();
    });

    const timer = window.setInterval(() => {
      void loadConversations();
      if (selectedId) void loadMessages(selectedId);
    }, 4000);

    const supabase = createClient();
    const channel = supabase
      ?.channel("admin-chat-inbox")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chat_conversations" },
        () => {
          void loadConversations();
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chat_messages" },
        (payload) => {
          const inserted = payload.new as ChatMessage;
          if (inserted?.conversation_id === selectedId) {
            void loadMessages(selectedId);
          }
          void loadConversations();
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
  }, [isConfigured, selectedId, loadConversations, loadMessages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSelectConversation = async (conv: ChatConversation) => {
    setSelectedId(conv.id);
    await loadMessages(conv.id);

    if (conv.unread_by_admin > 0 && isConfigured) {
      const supabase = createClient();
      if (supabase) {
        await supabase
          .from("chat_conversations")
          .update({ unread_by_admin: 0 })
          .eq("id", conv.id);
        setConversations((prev) =>
          prev.map((c) => (c.id === conv.id ? { ...c, unread_by_admin: 0 } : c))
        );
        const remaining = conversations.reduce(
          (sum, c) => sum + (c.id === conv.id ? 0 : c.unread_by_admin || 0),
          0
        );
        onUnreadChange?.(remaining);
      }
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = reply.trim();
    if (!content || !selectedId || sending || !isConfigured) return;

    setSending(true);
    try {
      const supabase = createClient();
      if (!supabase) return;

      const { data: msgData, error: insertErr } = await supabase
        .from("chat_messages")
        .insert({
          conversation_id: selectedId,
          sender_role: "admin",
          sender_name: SALE_NAME,
          content,
        })
        .select("*")
        .single();

      if (insertErr) throw insertErr;

      await supabase
        .from("chat_conversations")
        .update({
          last_message: content.slice(0, 160),
          last_sender: "admin",
          unread_by_admin: 0,
        })
        .eq("id", selectedId);

      setMessages((prev) => [...prev, msgData as ChatMessage]);
      setReply("");
      void loadConversations();
    } catch {
      showToast("Không thể gửi tin nhắn phản hồi.", "error");
    } finally {
      setSending(false);
    }
  };

  const selectedConv =
    conversations.find((c) => c.id === selectedId) ?? null;

  if (!isConfigured) {
    return (
      <div className="rounded-2xl border border-[#26262E] bg-[#141418] p-8 text-center text-sm text-zinc-400">
        Kết nối Supabase để sử dụng hộp thư Live Chat khách hàng.
      </div>
    );
  }

  if (schemaMissing) {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-[#141418] p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <div className="space-y-2 text-xs text-zinc-300 sm:text-sm">
            <h3 className="font-bold text-zinc-100">
              Cần khởi tạo bảng Live Chat trên Supabase (chỉ 1 lần)
            </h3>
            <p className="text-zinc-400">
              Hãy mở file{" "}
              <code className="rounded bg-[#1C1C22] px-1.5 py-0.5 text-zinc-100">
                supabase/chat_schema.sql
              </code>{" "}
              trong dự án, dán toàn bộ vào{" "}
              <strong>Supabase → SQL Editor → New query</strong> và bấm{" "}
              <strong>Run</strong>. Sau đó tải lại trang này!
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-[520px] animate-pulse rounded-2xl border border-[#26262E] bg-[#141418]" />
    );
  }

  return (
    <div className="grid h-[560px] grid-cols-1 overflow-hidden rounded-2xl border border-[#26262E] bg-[#141418] md:grid-cols-12">
      {/* Left: Conversations List */}
      <div className="flex flex-col border-b border-[#26262E] md:col-span-4 md:border-b-0 md:border-r">
        <div className="border-b border-[#26262E] px-4 py-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
            Cuộc trò chuyện ({conversations.length})
          </h3>
        </div>

        <div className="flex-1 divide-y divide-[#1E1E26] overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-12 text-center text-xs text-zinc-500">
              <MessageSquare className="mb-2 h-8 w-8 text-zinc-600" />
              Chưa có khách nào nhắn tin trực tiếp.
            </div>
          ) : (
            conversations.map((conv) => {
              const active = conv.id === selectedId;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => void handleSelectConversation(conv)}
                  className={`flex w-full flex-col gap-1 px-4 py-3 text-left transition ${
                    active ? "bg-[#1E1E26]" : "hover:bg-[#191920]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-zinc-100">
                      {conv.visitor_name || "Khách truy cập"}
                    </span>
                    {conv.unread_by_admin > 0 && (
                      <span className="shrink-0 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-zinc-950">
                        {conv.unread_by_admin}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-zinc-400">
                    {conv.last_sender === "admin" ? "Bạn: " : ""}
                    {conv.last_message || "(Chưa có nội dung)"}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-zinc-500">
                    <span>{conv.visitor_phone || conv.room_code || "Khách mới"}</span>
                    <span>{formatShortDateTime(conv.updated_at)}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Message Thread */}
      <div className="flex flex-col md:col-span-8">
        {!selectedConv ? (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-sm text-zinc-500">
            <MessageCircle className="mb-2 h-10 w-10 text-zinc-600" />
            Chọn một cuộc trò chuyện bên trái để xem và trả lời khách.
          </div>
        ) : (
          <>
            {/* Thread Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#26262E] bg-[#17171D] px-4 py-3">
              <div className="min-w-0">
                <h4 className="truncate text-sm font-bold text-zinc-100">
                  {selectedConv.visitor_name || "Khách truy cập"}
                </h4>
                <p className="text-xs text-zinc-400">
                  {selectedConv.visitor_phone || "Khách chưa để lại SĐT"}
                  {selectedConv.room_code ? ` • Đang xem: ${selectedConv.room_code}` : ""}
                </p>
              </div>

              {selectedConv.visitor_phone && (
                <div className="flex items-center gap-1.5">
                  <a
                    href={`tel:${selectedConv.visitor_phone.replace(/[^\d+]/g, "")}`}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-700 bg-[#1C1C22] px-2.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-400"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Gọi
                  </a>
                  <a
                    href={`https://zalo.me/${normalizePhoneForZalo(selectedConv.visitor_phone)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-700 bg-[#1C1C22] px-2.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-400"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Zalo
                  </a>
                </div>
              )}
            </div>

            {/* Thread Messages */}
            <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
              {messages.map((msg) => {
                const isAdminMsg = msg.sender_role === "admin";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isAdminMsg ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-xs leading-relaxed sm:text-sm ${
                        isAdminMsg
                          ? "rounded-tr-sm bg-zinc-100 text-zinc-950 font-medium"
                          : "rounded-tl-sm border border-[#2A2A33] bg-[#1C1C22] text-zinc-100"
                      }`}
                    >
                      {msg.content}
                    </div>
                    <span className="mt-0.5 px-1 text-[10px] text-zinc-500">
                      {isAdminMsg ? "Bạn" : msg.sender_name || "Khách"} •{" "}
                      {formatShortDateTime(msg.created_at)}
                    </span>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            {/* Reply Form */}
            <form
              onSubmit={handleSendReply}
              className="flex items-center gap-2 border-t border-[#26262E] bg-[#15151A] p-3"
            >
              <input
                type="text"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder={`Trả lời ${selectedConv.visitor_name || "khách"}...`}
                maxLength={2000}
                className="h-10 flex-1 rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-zinc-400"
              />
              <button
                type="submit"
                disabled={sending || !reply.trim()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-zinc-100 px-4 text-xs font-bold text-zinc-950 transition hover:bg-white disabled:opacity-40"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Gửi
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
