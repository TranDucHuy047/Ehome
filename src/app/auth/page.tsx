"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "login" | "register" | "forgot";

export default function AuthPage() {
  const router = useRouter();
  const { isConfigured, refreshProfile, signInDemo } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const handleGoogleSignIn = async () => {
    setMessage(null);
    if (!isConfigured) {
      signInDemo("user");
      showToast("Đã đăng nhập nhanh tài khoản Demo khách hàng!", "success");
      router.push("/");
      return;
    }

    setGoogleLoading(true);
    try {
      const supabase = createClient();
      if (!supabase) throw new Error("Chưa cấu hình Supabase.");
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Đăng nhập Google thất bại.",
      });
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!isConfigured) {
      signInDemo("user", {
        full_name: fullName.trim() || "Nguyễn Minh Anh",
        phone: phone.trim() || "0912345678",
        email: email.trim() || "khach@demo.roomstored.vn",
      });
      showToast(
        mode === "register"
          ? "Đăng ký Demo thành công!"
          : mode === "forgot"
          ? "Chế độ Demo không gửi email thực tế."
          : "Đăng nhập Demo thành công!",
        "success"
      );
      if (mode !== "forgot") router.push("/");
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setLoading(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        await refreshProfile();
        showToast("Đăng nhập thành công!", "success");
        router.push("/");
      } else if (mode === "register") {
        const cleanName = fullName.trim();
        const cleanPhone = phone.trim();
        if (!cleanName || !cleanPhone) {
          throw new Error("Vui lòng nhập đầy đủ họ tên và số điện thoại.");
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: cleanName,
              phone: cleanPhone,
            },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw error;

        // Also ensure profile row is synced when session is immediately active
        if (data.user && data.session) {
          await supabase.from("profiles").upsert({
            id: data.user.id,
            full_name: cleanName,
            phone: cleanPhone,
            email: email.trim(),
          });
          await refreshProfile();
          showToast("Tạo tài khoản thành công!", "success");
          router.push("/");
        } else {
          setMessage({
            type: "success",
            text: "Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản trước khi đăng nhập.",
          });
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${window.location.origin}/auth/callback`,
          }
        );
        if (error) throw error;
        setMessage({
          type: "success",
          text: "Đã gửi liên kết đặt lại mật khẩu. Vui lòng kiểm tra hộp thư email của bạn.",
        });
      }
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Có lỗi xảy ra. Vui lòng thử lại.",
      });
    } finally {
      setLoading(false);
    }
  };

  const tabs: { id: AuthMode; label: string }[] = [
    { id: "login", label: "Đăng nhập" },
    { id: "register", label: "Đăng ký" },
    { id: "forgot", label: "Quên MK" },
  ];

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-8 sm:py-12">
      <Link
        href="/"
        className="mb-5 inline-flex w-fit items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-zinc-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Quay về trang chủ
      </Link>

      <div className="rounded-2xl border border-[#26262E] bg-[#141418] p-5 shadow-2xl sm:p-6">
        {/* Brand */}
        <div className="mb-5 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-ehome.jpg"
            alt="E-Home"
            className="mx-auto h-14 w-14 rounded-2xl border border-zinc-700/80 bg-white object-contain p-1 shadow-md"
          />
          <h1 className="mt-3 text-xl font-bold text-zinc-50">
            {mode === "login"
              ? "Đăng nhập tài khoản"
              : mode === "register"
              ? "Tạo tài khoản mới"
              : "Khôi phục mật khẩu"}
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Lưu lịch hẹn xem phòng và tự động điền thông tin nhanh chóng.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl border border-[#26262E] bg-[#0F0F13] p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id);
                setMessage(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === tab.id
                  ? "bg-zinc-100 text-zinc-950"
                  : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {message && (
          <div
            className={`mb-4 rounded-xl border px-3.5 py-2.5 text-xs ${
              message.type === "error"
                ? "border-red-500/30 bg-red-500/10 text-red-200"
                : "border-emerald-500/30 bg-emerald-500/15 text-emerald-200"
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Họ và tên
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn Minh Anh"
                    className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-zinc-400"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Số điện thoại / Zalo
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0912 345 678"
                    className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-zinc-400"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-zinc-400"
              />
            </div>
          </div>

          {mode !== "forgot" && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-zinc-400"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 text-sm font-bold text-zinc-950 transition hover:bg-white disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "login"
              ? "Đăng nhập"
              : mode === "register"
              ? "Tạo tài khoản"
              : "Gửi link đặt lại mật khẩu"}
          </button>
        </form>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-zinc-500">
          <div className="h-px flex-1 bg-[#26262E]" />
          <span>Hoặc</span>
          <div className="h-px flex-1 bg-[#26262E]" />
        </div>

        {/* Google Sign-In */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={googleLoading}
          className="flex h-10 w-full items-center justify-center gap-2.5 rounded-xl border border-zinc-700 bg-[#1C1C22] text-sm font-medium text-zinc-100 transition hover:border-zinc-400 hover:bg-[#24242C] disabled:opacity-60"
        >
          {googleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#E4E4E7"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
          )}
          Tiếp tục với Google
        </button>

        {/* Demo Mode Quick Login */}
        {!isConfigured && (
          <div className="mt-5 rounded-xl border border-zinc-700/80 bg-[#0F0F13] p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Đăng nhập nhanh (Chế độ Demo)
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  signInDemo("user");
                  showToast("Đã vào tài khoản Khách hàng Demo", "success");
                  router.push("/my-bookings");
                }}
                className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-[#1C1C22] text-xs font-medium text-zinc-200 transition hover:border-zinc-500"
              >
                <User className="h-3.5 w-3.5" />
                Khách Demo
              </button>
              <button
                type="button"
                onClick={() => {
                  signInDemo("admin");
                  showToast("Đã vào tài khoản Admin Demo", "success");
                  router.push("/admin");
                }}
                className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-zinc-600 bg-zinc-800 text-xs font-medium text-zinc-100 transition hover:border-zinc-400"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Demo
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
