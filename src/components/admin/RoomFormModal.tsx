"use client";

import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import {
  AMENITY_LIST,
  DEFAULT_SERVICE_FEES,
  DISTRICTS_WARDS,
  ROOM_TYPES,
  STORAGE_BUCKET,
} from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import type {
  AmenityKey,
  Room,
  RoomStatus,
  ServiceFees,
} from "@/types/database";

interface RoomFormModalProps {
  open: boolean;
  editingRoom: Room | null;
  isConfigured: boolean;
  onClose: () => void;
  onSaved: (room: Room, isNew: boolean) => void;
}

const DISTRICT_LIST = Object.keys(DISTRICTS_WARDS);

export function RoomFormModal(props: RoomFormModalProps) {
  if (!props.open) return null;
  return (
    <RoomFormModalContent
      key={props.editingRoom?.id ?? "new"}
      editingRoom={props.editingRoom}
      isConfigured={props.isConfigured}
      onClose={props.onClose}
      onSaved={props.onSaved}
    />
  );
}

function RoomFormModalContent({
  editingRoom,
  isConfigured,
  onClose,
  onSaved,
}: Omit<RoomFormModalProps, "open">) {
  const { showToast } = useToast();

  const [roomCode, setRoomCode] = useState(editingRoom?.room_code ?? "");
  const [title, setTitle] = useState(editingRoom?.title ?? "");
  const [price, setPrice] = useState(String(editingRoom?.price ?? 4000000));
  const [deposit, setDeposit] = useState(String(editingRoom?.deposit ?? 4000000));
  const [district, setDistrict] = useState(editingRoom?.district ?? DISTRICT_LIST[0]);
  const [ward, setWard] = useState(
    editingRoom?.ward ||
      DISTRICTS_WARDS[editingRoom?.district ?? DISTRICT_LIST[0]]?.[0] ||
      ""
  );
  const [address, setAddress] = useState(editingRoom?.address ?? "");
  const [roomType, setRoomType] = useState<string>(
    editingRoom?.room_type ?? ROOM_TYPES[0]
  );
  const [area, setArea] = useState(
    editingRoom?.area != null && editingRoom.area >= 1
      ? String(editingRoom.area)
      : ""
  );
  const [status, setStatus] = useState<RoomStatus>(
    editingRoom?.status ?? "available"
  );
  const [description, setDescription] = useState(editingRoom?.description ?? "");
  const [amenities, setAmenities] = useState<AmenityKey[]>(
    editingRoom?.amenities ?? ["ac", "bed", "wardrobe", "wifi", "security"]
  );
  const [images, setImages] = useState<string[]>(editingRoom?.images ?? []);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [serviceFees, setServiceFees] = useState<ServiceFees>(
    editingRoom?.service_fees ?? DEFAULT_SERVICE_FEES
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wardsForDistrict = DISTRICTS_WARDS[district] ?? [];

  const toggleAmenity = (key: AmenityKey) => {
    setAmenities((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed)) {
      setError("URL ảnh cần bắt đầu bằng http:// hoặc https://");
      return;
    }
    setImages((prev) => [...prev, trimmed]);
    setImageUrlInput("");
    setError(null);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setUploading(true);
    setError(null);
    try {
      if (isConfigured) {
        const supabase = createClient();
        if (!supabase) throw new Error("Chưa kết nối được Supabase.");
        const uploadedUrls: string[] = [];

        for (const file of files) {
          const ext = file.name.split(".").pop() || "jpg";
          const filePath = `rooms/${Date.now()}-${Math.random()
            .toString(36)
            .slice(2, 8)}.${ext}`;
          const { error: uploadError } = await supabase.storage
            .from(STORAGE_BUCKET)
            .upload(filePath, file, { cacheControl: "3600", upsert: false });
          if (uploadError) throw uploadError;

          const { data } = supabase.storage
            .from(STORAGE_BUCKET)
            .getPublicUrl(filePath);
          uploadedUrls.push(data.publicUrl);
        }

        setImages((prev) => [...prev, ...uploadedUrls]);
        showToast(`Đã tải lên ${uploadedUrls.length} ảnh thành công!`, "success");
      } else {
        // Demo mode: convert selected images to data URLs for instant preview
        const dataUrls = await Promise.all(
          files.map(
            (file) =>
              new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result));
                reader.onerror = () => reject(new Error("Lỗi đọc file ảnh."));
                reader.readAsDataURL(file);
              })
          )
        );
        setImages((prev) => [...prev, ...dataUrls]);
        showToast(
          `Đã thêm ${dataUrls.length} ảnh (chế độ Demo cục bộ).`,
          "info"
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể tải ảnh lên Supabase Storage."
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedPrice = Number(price);
    const parsedDeposit = Number(deposit || 0);
    const trimmedArea = area.trim();
    const parsedArea = trimmedArea ? Number(trimmedArea) : null;

    if (!roomCode.trim() || !title.trim() || !address.trim()) {
      setError("Vui lòng nhập mã phòng, tiêu đề và địa chỉ.");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError("Giá thuê không hợp lệ (nhập 0 nếu hiển thị Liên hệ).");
      return;
    }
    if (
      parsedArea !== null &&
      (!Number.isFinite(parsedArea) || parsedArea < 1)
    ) {
      setError("Diện tích phải >= 1 m² hoặc để trống nếu chưa có thông tin.");
      return;
    }

    const finalImages =
      images.length > 0
        ? images
        : [
            "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80",
          ];

    const payload = {
      room_code: roomCode.trim(),
      title: title.trim(),
      price: Math.round(parsedPrice),
      deposit: Math.round(parsedDeposit),
      district,
      ward: ward.trim(),
      address: address.trim(),
      room_type: roomType,
      area: parsedArea,
      status,
      description: description.trim(),
      amenities,
      images: finalImages,
      service_fees: serviceFees,
    };

    setSaving(true);
    try {
      if (isConfigured) {
        const supabase = createClient();
        if (!supabase) throw new Error("Chưa kết nối được Supabase.");
        if (editingRoom) {
          const { data, error: updateErr } = await supabase
            .from("rooms")
            .update(payload)
            .eq("id", editingRoom.id)
            .select("*")
            .single();
          if (updateErr) throw updateErr;
          onSaved(data as Room, false);
        } else {
          const { data, error: insertErr } = await supabase
            .from("rooms")
            .insert(payload)
            .select("*")
            .single();
          if (insertErr) throw insertErr;
          onSaved(data as Room, true);
        }
      } else {
        const now = new Date().toISOString();
        const savedRoom: Room = {
          id: editingRoom?.id ?? `room-demo-${Date.now()}`,
          ...payload,
          created_at: editingRoom?.created_at ?? now,
          updated_at: now,
        };
        onSaved(savedRoom, !editingRoom);
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể lưu thông tin phòng."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#2A2A33] bg-[#141418] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#26262E] px-5 py-4">
          <h2 className="text-base font-bold text-zinc-100">
            {editingRoom
              ? `Chỉnh sửa phòng ${editingRoom.room_code}`
              : "Thêm phòng trọ mới"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-[#1C1C22] hover:text-white"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto px-5 py-4"
        >
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
              {error}
            </div>
          )}

          {/* Core info */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Mã phòng *
              </label>
              <input
                type="text"
                required
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value)}
                placeholder="VD: 203"
                className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-3 text-sm text-zinc-100 outline-none focus:border-zinc-400"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Tiêu đề hiển thị *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Studio ban công thoáng gần Hàng Xanh"
                className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-3 text-sm text-zinc-100 outline-none focus:border-zinc-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Giá thuê (VNĐ) *
              </label>
              <input
                type="number"
                required
                min={0}
                step={100000}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-3 text-sm text-zinc-100 outline-none focus:border-zinc-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Tiền cọc (VNĐ)
              </label>
              <input
                type="number"
                min={0}
                step={100000}
                value={deposit}
                onChange={(e) => setDeposit(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-3 text-sm text-zinc-100 outline-none focus:border-zinc-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Diện tích (m²)
              </label>
              <input
                type="number"
                min={1}
                step={0.5}
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="Để trống nếu chưa rõ"
                className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-zinc-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Loại phòng
              </label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-2.5 text-sm text-zinc-100 outline-none focus:border-zinc-400"
              >
                {ROOM_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Quận / Huyện
              </label>
              <select
                value={district}
                onChange={(e) => {
                  const nextDist = e.target.value;
                  setDistrict(nextDist);
                  setWard(DISTRICTS_WARDS[nextDist]?.[0] ?? "");
                }}
                className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-2.5 text-sm text-zinc-100 outline-none focus:border-zinc-400"
              >
                {DISTRICT_LIST.includes(district) ? null : (
                  <option value={district}>{district}</option>
                )}
                {DISTRICT_LIST.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Phường / Xã
              </label>
              <select
                value={ward}
                onChange={(e) => setWard(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-2.5 text-sm text-zinc-100 outline-none focus:border-zinc-400"
              >
                <option value="">Không chọn / Khác</option>
                {ward && !wardsForDistrict.includes(ward) ? (
                  <option value={ward}>{ward}</option>
                ) : null}
                {wardsForDistrict.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Trạng thái
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RoomStatus)}
                className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-2.5 text-sm text-zinc-100 outline-none focus:border-zinc-400"
              >
                <option value="available">Trống</option>
                <option value="deposited">Đã cọc</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              Địa chỉ chi tiết *
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="VD: 148/12 Nguyễn Gia Trí"
              className="h-10 w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] px-3 text-sm text-zinc-100 outline-none focus:border-zinc-400"
            />
          </div>

          {/* Images Upload */}
          <div className="space-y-2.5 rounded-xl border border-[#26262E] bg-[#0F0F13] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                <ImagePlus className="h-4 w-4 text-zinc-400" />
                Hình ảnh phòng ({images.length})
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-white">
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {uploading ? "Đang tải..." : "Tải nhiều ảnh"}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploading}
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Hoặc dán URL ảnh (https://...)"
                className="h-9 flex-1 rounded-lg border border-[#2A2A33] bg-[#1C1C22] px-3 text-xs text-zinc-100 outline-none focus:border-zinc-400"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-zinc-700 bg-[#1C1C22] px-3 text-xs font-medium text-zinc-200 transition hover:border-zinc-500"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm
              </button>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {images.map((url, idx) => (
                  <div
                    key={`${url.slice(0, 24)}-${idx}`}
                    className={`group relative aspect-[4/3] overflow-hidden rounded-lg border bg-[#1C1C22] ${
                      idx === 0
                        ? "border-zinc-200 ring-1 ring-zinc-200/70"
                        : "border-[#26262E]"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Ảnh phòng ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />

                    {/* Cover badge or Set Cover button */}
                    {idx === 0 ? (
                      <span className="absolute left-1 top-1 inline-flex items-center gap-1 rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold text-zinc-950 shadow">
                        <Star className="h-2.5 w-2.5 fill-zinc-950" />
                        Ảnh bìa
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => {
                            const next = [...prev];
                            const [picked] = next.splice(idx, 1);
                            return [picked, ...next];
                          })
                        }
                        title="Đặt làm ảnh bìa hiển thị ngoài trang chủ"
                        className="absolute left-1 top-1 inline-flex items-center gap-1 rounded-md border border-white/20 bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-zinc-100 backdrop-blur-sm transition hover:bg-zinc-100 hover:text-zinc-950"
                      >
                        <Star className="h-2.5 w-2.5" />
                        Đặt bìa
                      </button>
                    )}

                    {/* Delete button */}
                    <button
                      type="button"
                      onClick={() =>
                        setImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Xóa ảnh"
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-md bg-black/75 text-red-300 transition hover:bg-red-600 hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>

                    {/* Reorder left/right */}
                    {images.length > 1 && (
                      <div className="absolute bottom-1 right-1 flex items-center gap-1">
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setImages((prev) => {
                                const next = [...prev];
                                [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                return next;
                              })
                            }
                            aria-label="Chuyển sang trái"
                            className="flex h-6 w-6 items-center justify-center rounded-md bg-black/75 text-zinc-200 transition hover:bg-zinc-100 hover:text-zinc-950"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {idx < images.length - 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setImages((prev) => {
                                const next = [...prev];
                                [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                                return next;
                              })
                            }
                            aria-label="Chuyển sang phải"
                            className="flex h-6 w-6 items-center justify-center rounded-md bg-black/75 text-zinc-200 transition hover:bg-zinc-100 hover:text-zinc-950"
                          >
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Amenities */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-zinc-200">
              Tiện ích phòng
            </label>
            <div className="flex flex-wrap gap-1.5">
              {AMENITY_LIST.map((item) => {
                const selected = amenities.includes(item.key);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleAmenity(item.key)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      selected
                        ? "border-zinc-200 bg-zinc-100 text-zinc-950"
                        : "border-[#2A2A33] bg-[#1C1C22] text-zinc-300 hover:border-zinc-500"
                    }`}
                  >
                    {item.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Service Fees */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-zinc-200">
              Bảng phí dịch vụ
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                value={serviceFees.electricity}
                onChange={(e) =>
                  setServiceFees((p) => ({ ...p, electricity: e.target.value }))
                }
                placeholder="Điện"
                className="h-9 rounded-lg border border-[#2A2A33] bg-[#1C1C22] px-2.5 text-xs text-zinc-100 outline-none focus:border-zinc-400"
              />
              <input
                type="text"
                value={serviceFees.water}
                onChange={(e) =>
                  setServiceFees((p) => ({ ...p, water: e.target.value }))
                }
                placeholder="Nước"
                className="h-9 rounded-lg border border-[#2A2A33] bg-[#1C1C22] px-2.5 text-xs text-zinc-100 outline-none focus:border-zinc-400"
              />
              <input
                type="text"
                value={serviceFees.parking}
                onChange={(e) =>
                  setServiceFees((p) => ({ ...p, parking: e.target.value }))
                }
                placeholder="Giữ xe"
                className="h-9 rounded-lg border border-[#2A2A33] bg-[#1C1C22] px-2.5 text-xs text-zinc-100 outline-none focus:border-zinc-400"
              />
              <input
                type="text"
                value={serviceFees.trash}
                onChange={(e) =>
                  setServiceFees((p) => ({ ...p, trash: e.target.value }))
                }
                placeholder="Rác & vệ sinh"
                className="h-9 rounded-lg border border-[#2A2A33] bg-[#1C1C22] px-2.5 text-xs text-zinc-100 outline-none focus:border-zinc-400"
              />
              <input
                type="text"
                value={serviceFees.wifi}
                onChange={(e) =>
                  setServiceFees((p) => ({ ...p, wifi: e.target.value }))
                }
                placeholder="Wifi"
                className="h-9 rounded-lg border border-[#2A2A33] bg-[#1C1C22] px-2.5 text-xs text-zinc-100 outline-none focus:border-zinc-400 sm:col-span-2"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              Mô tả chi tiết
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả không gian, nội thất, quy định giờ giấc..."
              className="w-full rounded-xl border border-[#2A2A33] bg-[#1C1C22] p-3 text-sm text-zinc-100 outline-none focus:border-zinc-400"
            />
          </div>

          <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-[#26262E] bg-[#141418] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-zinc-700 bg-[#1C1C22] px-4 text-xs font-medium text-zinc-200 transition hover:border-zinc-500"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-zinc-100 px-5 text-xs font-bold text-zinc-950 transition hover:bg-white disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingRoom ? "Lưu cập nhật" : "Đăng phòng mới"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
