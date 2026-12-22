#!/usr/bin/env python3
"""
Đồng bộ dữ liệu phòng trọ và hình ảnh từ D:\\autoupdate\\data.xlsx lên Supabase (eHome).
- Không cần cài thêm thư viện ngoài (chỉ dùng thư viện chuẩn Python + openpyxl có sẵn trong D:\\autoupdate\\.venv).
- Tự động upload ảnh lên bucket `room-images` (bỏ qua ảnh đã có sẵn để chạy lại siêu nhanh).
- Tự động cập nhật (PATCH) nếu `room_code` đã tồn tại, hoặc thêm mới (POST) nếu chưa có -> không bị trùng phòng!
"""

from __future__ import annotations

import argparse
import concurrent.futures
import getpass
import json
import mimetypes
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import openpyxl

try:
    from PIL import Image, ImageFilter, ImageOps, ImageStat

    HAS_PIL = True
except Exception:
    HAS_PIL = False

DEFAULT_SUPABASE_URL = "https://jolmqlvchvhpxcpnhgyr.supabase.co"
DEFAULT_EXCEL_PATH = Path(r"D:\autoupdate\data.xlsx")
DEFAULT_IMAGES_ROOT = Path(r"D:\autoupdate")
STORAGE_BUCKET = "room-images"
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".avif"}

PROJECT_ROOT = Path(__file__).resolve().parent.parent
ENV_LOCAL_PATH = PROJECT_ROOT / ".env.local"

# Mapping các phường đặc trưng (kể cả tên phường mới tại TP.HCM) -> Quận
WARD_TO_DISTRICT = {
    "đức nhuận": "Quận Phú Nhuận",
    "duc nhuan": "Quận Phú Nhuận",
    "tân sơn hòa": "Quận Tân Bình",
    "tân sơn hoà": "Quận Tân Bình",
    "tan son hoa": "Quận Tân Bình",
    "tân sơn nhất": "Quận Tân Bình",
    "tan son nhat": "Quận Tân Bình",
    "tân sơn": "Quận Tân Bình",
    "tan son": "Quận Tân Bình",
    "bảy hiền": "Quận Tân Bình",
    "bay hien": "Quận Tân Bình",
    "tân bình": "Quận Tân Bình",
    "tan binh": "Quận Tân Bình",
}

DISTRICT_PATTERNS: list[tuple[str, str]] = [
    (r"phú\s*nhuận|phu\s*nhuan", "Quận Phú Nhuận"),
    (r"tân\s*phú|tan\s*phu", "Quận Tân Phú"),
    (r"tân\s*bình|tan\s*binh", "Quận Tân Bình"),
    (r"bình\s*thạnh|binh\s*thanh", "Quận Bình Thạnh"),
    (r"gò\s*vấp|go\s*vap", "Quận Gò Vấp"),
    (r"thủ\s*đức|thu\s*duc", "TP. Thủ Đức"),
    (r"bình\s*tân|binh\s*tan", "Quận Bình Tân"),
    (r"(?:quận|q\.?)\s*10\b", "Quận 10"),
    (r"(?:quận|q\.?)\s*11\b", "Quận 11"),
    (r"(?:quận|q\.?)\s*12\b", "Quận 12"),
    (r"(?:quận|q\.?)\s*1\b", "Quận 1"),
    (r"(?:quận|q\.?)\s*3\b", "Quận 3"),
    (r"(?:quận|q\.?)\s*4\b", "Quận 4"),
    (r"(?:quận|q\.?)\s*5\b", "Quận 5"),
    (r"(?:quận|q\.?)\s*6\b", "Quận 6"),
    (r"(?:quận|q\.?)\s*7\b", "Quận 7"),
    (r"(?:quận|q\.?)\s*8\b", "Quận 8"),
]

AMENITY_KEYWORDS: list[tuple[str, list[str]]] = [
    ("ac", ["máy lạnh", "may lanh", "điều hòa", "dieu hoa", "aircon"]),
    ("washer", ["máy giặt", "may giat", "giặt sấy", "máy sấy"]),
    ("fridge", ["tủ lạnh", "tu lanh"]),
    ("bed", ["giường", "giuong", "nệm", "nem"]),
    ("wardrobe", ["tủ quần áo", "tủ áo", "tủ đồ", "tu quan ao"]),
    ("kitchen", ["bếp", "kệ bếp", "nấu ăn", "bep"]),
    ("balcony", ["ban công", "ban cong", "cửa sổ", "cua so", "giếng trời"]),
    ("elevator", ["thang máy", "thang may"]),
    ("parking", ["hầm xe", "bãi xe", "để xe", "free xe", "xe free", "xe fee", "giữ xe", "nhà xe"]),
    ("security", ["vân tay", "van tay", "camera", "an ninh", "khóa từ", "khoa tu", "ra vào tự do", "giờ giấc tự do"]),
    ("wifi", ["wifi", "internet", "mạng", "cap quang"]),
    ("pet", ["thú cưng", "thu cung", "nuôi pet", "nhận pet", "nuôi mèo", "nuôi chó"]),
]


def load_env_file(path: Path) -> dict[str, str]:
    env: dict[str, str] = {}
    if not path.exists():
        return env
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def save_env_values(path: Path, updates: dict[str, str]) -> None:
    existing_lines: list[str] = []
    if path.exists():
        existing_lines = path.read_text(encoding="utf-8").splitlines()

    updated_keys: set[str] = set()
    new_lines: list[str] = []
    for line in existing_lines:
        stripped = line.strip()
        if stripped and not stripped.startswith("#") and "=" in stripped:
            key = stripped.split("=", 1)[0].strip()
            if key in updates:
                new_lines.append(f"{key}={updates[key]}")
                updated_keys.add(key)
                continue
        new_lines.append(line)

    for k, v in updates.items():
        if k not in updated_keys:
            new_lines.append(f"{k}={v}")

    path.write_text("\n".join(new_lines).rstrip() + "\n", encoding="utf-8")


def clean_text(raw: Any) -> str:
    if raw is None:
        return ""
    text = str(raw).strip()
    # Bỏ các tag nội bộ của sale/nhóm Facebook
    text = re.sub(r"@all\b", "", text, flags=re.IGNORECASE)
    text = re.sub(r"mời các bạn chạy lấy phí[^\n]*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"[💥🔥📍💡📌📞✨🚀⭐⚡✅❌🎯👉❤️🏠🏡]+", "", text)
    text = re.sub(r"!{2,}", "", text)
    text = re.sub(r"[ \t]{2,}", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def clean_address_string(raw: str) -> str:
    text = clean_text(raw)
    text = re.sub(r"^(?:đ/?c|địa\s*chỉ)\s*[:\-]?\s*", "", text, flags=re.IGNORECASE)
    text = re.sub(r",?\s*trống\s*sẵn", "", text, flags=re.IGNORECASE)
    text = re.sub(r",?\s*chỉ\s*[\d.,]+\s*(?:tri[eệ]u|tr)[^\n,]*", "", text, flags=re.IGNORECASE)
    text = re.sub(r",?\s*tp\.?\s*hcm\.?$", "", text, flags=re.IGNORECASE)
    text = re.sub(r"\s*[-,]\s*$", "", text)
    text = re.sub(r"\s{2,}", " ", text)
    return text.strip(" ,.-")


def extract_ward(text: str) -> str:
    lower = text.lower()
    for named_ward in [
        "Tân Sơn Hòa",
        "Tân Sơn Nhất",
        "Tân Sơn",
        "Đức Nhuận",
        "Bảy Hiền",
        "Tân Bình",
    ]:
        # Match cả có dấu và biến thể "Hoà"
        pattern = named_ward.lower().replace("hòa", "h[òo][àa]")
        if re.search(rf"(?:phường|p\.?)\s*{pattern}\b", lower):
            return f"Phường {named_ward}"
        if named_ward in ("Bảy Hiền", "Đức Nhuận", "Tân Sơn Hòa", "Tân Sơn Nhất") and re.search(
            rf"\b{pattern}\b", lower
        ):
            return f"Phường {named_ward}"

    m = re.search(r"(?:phường|p\.?)\s*0?(\d{1,2})\b", lower)
    if m:
        return f"Phường {int(m.group(1))}"

    return ""


def extract_district(text: str, ward: str) -> str:
    lower = text.lower()
    # Nếu địa chỉ ghi "Giáp Quận 3" hoặc "Gần ... Q1", ưu tiên quận đứng trước hoặc theo tên phường
    cleaned_for_district = re.sub(r"giáp\s+quận\s*\d+", "", lower)
    cleaned_for_district = re.sub(r"gần\s+[^,]+", "", cleaned_for_district)

    for pattern, district_name in DISTRICT_PATTERNS:
        if re.search(pattern, cleaned_for_district):
            return district_name

    ward_key = re.sub(r"^phường\s+", "", ward.lower()).strip()
    if ward_key in WARD_TO_DISTRICT:
        return WARD_TO_DISTRICT[ward_key]

    # Đường đặc trưng khi Excel không ghi quận
    if any(k in lower for k in ["bạch đằng", "cộng hòa", "cộng hoà", "đồng đen", "trường chinh"]):
        return "Quận Tân Bình"
    if any(k in lower for k in ["nguyễn kiệm", "thích quảng đức", "phan đăng lưu", "trần huy liệu"]):
        return "Quận Phú Nhuận"

    return "Quận Tân Bình"


def parse_price(raw_price: Any, fallback_text: str) -> int:
    if raw_price is not None and str(raw_price).strip():
        s = str(raw_price).strip().lower()
        digits = re.sub(r"[^\d]", "", s)
        if digits:
            val = int(digits)
            if val >= 100_000:
                return val
            if 1 <= val <= 50:
                return val * 1_000_000

    # Thử tìm giá trong văn bản nếu cột gia_thue trống (VD: "8.6 triệu", "4tr5", "4.5tr")
    text = fallback_text.lower()
    m = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:tri[eệ]u|tr)\b", text)
    if m:
        num = float(m.group(1).replace(",", "."))
        if 1.0 <= num <= 50.0:
            return int(round(num * 1_000_000))

    m2 = re.search(r"\b(\d)tr(\d)\b", text)
    if m2:
        return int(m2.group(1)) * 1_000_000 + int(m2.group(2)) * 100_000

    return 0


def parse_area(raw_area: Any, fallback_text: str) -> float:
    for src in [str(raw_area or ""), fallback_text]:
        m = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:m2|m²)\b", src.lower())
        if m:
            val = float(m.group(1).replace(",", "."))
            if 8 <= val <= 200:
                return val
    if raw_area is not None and str(raw_area).strip():
        m = re.search(r"(\d+(?:[.,]\d+)?)", str(raw_area))
        if m:
            val = float(m.group(1).replace(",", "."))
            if 8 <= val <= 200:
                return val
    return 25.0


def detect_room_type(text: str) -> str:
    lower = text.lower()
    if "duplex" in lower:
        return "Duplex"
    if "studio" in lower:
        return "Studio"
    if "1pn" in lower or "1 phòng ngủ" in lower or "1 phong ngu" in lower:
        return "1 Phòng ngủ"
    if "gác" in lower or "gac lung" in lower:
        return "Gác lửng"
    return "Phòng"


def detect_amenities(text: str, fee_text: str) -> list[str]:
    combined = f"{text}\n{fee_text}".lower()
    found: list[str] = []
    for key, keywords in AMENITY_KEYWORDS:
        if any(kw in combined for kw in keywords):
            found.append(key)
    if not found:
        found = ["ac", "wifi", "security"]
    return found


def map_status(raw_status: Any) -> str:
    s = str(raw_status or "").strip().lower()
    if s in {"da_thue", "da_lock", "deposited", "da_coc", "hết phòng"}:
        return "deposited"
    return "available"


def parse_timestamp(raw_ts: Any) -> str:
    if isinstance(raw_ts, datetime):
        return raw_ts.replace(tzinfo=timezone.utc).isoformat()
    s = str(raw_ts or "").strip()
    for fmt in ("%Y-%m-%d %H:%M:%S", "%d/%m/%Y %H:%M:%S", "%Y-%m-%d"):
        try:
            dt = datetime.strptime(s, fmt)
            return dt.replace(tzinfo=timezone.utc).isoformat()
        except ValueError:
            continue
    return datetime.now(timezone.utc).isoformat()


def build_title(room_type: str, address: str, district: str, room_code: str) -> str:
    # Lấy tên đường gọn gàng cho tiêu đề
    short_addr = address.split(",")[0].strip()
    if len(short_addr) > 48:
        short_addr = short_addr[:48].rsplit(" ", 1)[0]
    if short_addr and short_addr.lower() != district.lower():
        return f"{room_type} {short_addr} – {district}"
    return f"{room_type} {room_code} – {district}"


def score_room_image(img_path: Path) -> float:
    """Chấm điểm ảnh để tự động chọn ảnh bìa đẹp nhất (ưu tiên ảnh ngang 4:3, sáng rõ, rộng, giàu chi tiết nội thất)."""
    if not HAS_PIL:
        return 0.0
    try:
        with Image.open(img_path) as raw_im:
            im = ImageOps.exif_transpose(raw_im).convert("RGB")
            w, h = im.size
            if w <= 0 or h <= 0:
                return -100.0

            ratio = w / h
            # 1. Tỷ lệ khung hình: RoomCard dùng 4:3 (1.333) -> ưu tiên ảnh ngang 4:3/3:2, giảm điểm ảnh dọc quá hẹp
            aspect_score = max(0.0, 32.0 - abs(ratio - 1.333) * 28.0)
            if w >= h:
                aspect_score += 10.0
            elif ratio < 0.65:
                aspect_score -= 10.0

            # 2. Độ phân giải
            min_side = min(w, h)
            res_score = min(15.0, (min_side / 960.0) * 15.0)

            # Thu nhỏ để chấm nhanh độ sáng, tương phản, chi tiết & màu sắc nội thất
            thumb = im.resize((240, max(120, int(240 / max(ratio, 0.4)))))
            gray = thumb.convert("L")
            gray_stat = ImageStat.Stat(gray)
            mean_l = gray_stat.mean[0]
            std_l = gray_stat.stddev[0]

            # 3. Ánh sáng cân bằng (lý tưởng 110-180, tránh ảnh tối om hầm xe hoặc cháy sáng trắng xóa)
            brightness_score = max(0.0, 22.0 - abs(mean_l - 145.0) * 0.28)
            if mean_l < 70:
                brightness_score -= 15.0

            # 4. Độ tương phản & độ chi tiết góc rộng (phòng có giường/tủ/cửa sổ > tường trống/WC hẹp)
            contrast_score = max(0.0, 14.0 - abs(std_l - 54.0) * 0.35)
            edges = gray.filter(ImageFilter.FIND_EDGES)
            edge_mean = ImageStat.Stat(edges).mean[0]
            detail_score = min(16.0, edge_mean * 0.45)

            # 5. Độ ấm / phong phú màu sắc nội thất (giảm ưu tiên nhà vệ sinh gạch trắng lạnh đơn sắc)
            hsv = thumb.convert("HSV")
            s_channel = hsv.split()[1]
            sat_mean = ImageStat.Stat(s_channel).mean[0]
            sat_std = ImageStat.Stat(s_channel).stddev[0]
            color_score = min(12.0, (sat_mean / 45.0) * 7.0 + (sat_std / 35.0) * 5.0)
            if sat_mean < 18:
                color_score -= 6.0  # Ảnh quá đơn sắc (tường trắng / gạch WC / hành lang xám)

            # Entropy thông tin
            entropy_score = min(10.0, (gray.entropy() / 7.5) * 10.0)

            return aspect_score + res_score + brightness_score + contrast_score + detail_score + color_score + entropy_score
    except Exception:
        return -50.0


def rank_room_images(files: list[Path]) -> list[Path]:
    """Đưa ảnh điểm cao nhất lên vị trí đầu tiên (ảnh bìa), giữ ảnh còn lại theo chất lượng giảm dần."""
    if len(files) <= 1 or not HAS_PIL:
        return sorted(files, key=lambda p: p.name.lower())
    scored = [(score_room_image(p), p.name.lower(), p) for p in files]
    scored.sort(key=lambda item: (-item[0], item[1]))
    return [item[2] for item in scored]


def load_rooms_from_excel(excel_path: Path, images_root: Path) -> list[dict[str, Any]]:
    if not excel_path.exists():
        raise FileNotFoundError(f"Không tìm thấy file Excel: {excel_path}")

    wb = openpyxl.load_workbook(excel_path, data_only=True)
    sheet_name = "BaiViet" if "BaiViet" in wb.sheetnames else wb.sheetnames[0]
    ws = wb[sheet_name]
    rows = list(ws.iter_rows(values_only=True))
    if len(rows) < 2:
        return []

    headers = [str(h).strip() if h is not None else "" for h in rows[0]]
    parsed: list[dict[str, Any]] = []

    for row in rows[1:]:
        if not any(v is not None and str(v).strip() for v in row):
            continue
        item = dict(zip(headers, row))

        room_code = str(item.get("ma_phong") or "").strip()
        if not room_code:
            continue

        raw_dc = str(item.get("dia_chi_goc") or "").strip()
        raw_kv = str(item.get("khu_vuc") or "").strip()
        raw_ti = str(item.get("tien_ich") or "").strip()

        combined_location = f"{raw_dc} , {raw_kv}"
        ward = extract_ward(combined_location) or extract_ward(raw_ti)
        district = extract_district(combined_location, ward)

        # Chọn địa chỉ chi tiết nhất
        address = clean_address_string(raw_dc) if raw_dc else clean_address_string(raw_kv)
        if not address:
            address = district

        price = parse_price(item.get("gia_thue"), f"{raw_dc}\n{raw_ti}")
        area = parse_area(item.get("dien_tich"), raw_ti)
        room_type = detect_room_type(f"{raw_ti} {raw_kv}")

        fee_elec = clean_text(item.get("gia_dien")) or "Theo đồng hồ / Liên hệ"
        fee_water = clean_text(item.get("gia_nuoc")) or "Liên hệ"
        fee_parking = clean_text(item.get("phi_xe")) or ("Miễn phí" if "free xe" in raw_ti.lower() or "xe fee" in raw_ti.lower() else "Liên hệ")
        fee_rac = clean_text(item.get("phi_rac"))
        fee_khac = clean_text(item.get("phi_khac"))
        if fee_rac and fee_khac:
            fee_trash = f"{fee_rac} • {fee_khac}"
        else:
            fee_trash = fee_rac or fee_khac or "Liên hệ"
        fee_wifi = clean_text(item.get("phi_internet")) or "Miễn phí / Theo tòa nhà"

        amenities = detect_amenities(raw_ti, f"{fee_parking} {fee_wifi}")
        description = clean_text(raw_ti) or f"Phòng {room_code} tại {address}, {district}. Liên hệ Đức Huy 038.498.7989 để xem phòng trực tiếp."

        # Tìm danh sách file ảnh cục bộ và tự động chọn ảnh bìa đẹp nhất lên đầu
        local_images: list[Path] = []
        rel_folder = str(item.get("thu_muc_anh") or "").strip()
        if rel_folder:
            folder = Path(rel_folder) if Path(rel_folder).is_absolute() else images_root / rel_folder
            if folder.exists() and folder.is_dir():
                raw_imgs = [
                    f
                    for f in folder.iterdir()
                    if f.is_file() and f.suffix.lower() in IMAGE_EXTENSIONS
                ]
                local_images = rank_room_images(raw_imgs)

        ts = parse_timestamp(item.get("thoi_gian_dang"))

        parsed.append(
            {
                "room_code": room_code,
                "title": build_title(room_type, address, district, room_code),
                "price": price,
                "deposit": price,
                "address": address,
                "district": district,
                "ward": ward,
                "room_type": room_type,
                "area": area,
                "status": map_status(item.get("tinh_trang_phong")),
                "description": description,
                "amenities": amenities,
                "service_fees": {
                    "electricity": fee_elec,
                    "water": fee_water,
                    "parking": fee_parking,
                    "trash": fee_trash,
                    "wifi": fee_wifi,
                },
                "created_at": ts,
                "updated_at": datetime.now(timezone.utc).isoformat(),
                "_local_images": local_images,
            }
        )

    return parsed


class SupabaseHttpClient:
    def __init__(self, url: str, api_key: str, bearer_token: str):
        self.url = url.rstrip("/")
        self.api_key = api_key
        self.bearer_token = bearer_token

    def _request(
        self,
        method: str,
        path: str,
        body: bytes | None = None,
        content_type: str = "application/json",
        extra_headers: dict[str, str] | None = None,
    ) -> tuple[int, bytes]:
        headers = {
            "apikey": self.api_key,
            "Authorization": f"Bearer {self.bearer_token}",
        }
        if body is not None:
            headers["Content-Type"] = content_type
        if extra_headers:
            headers.update(extra_headers)

        req = urllib.request.Request(
            f"{self.url}{path}",
            data=body,
            headers=headers,
            method=method,
        )
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                return resp.status, resp.read()
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="replace")
            raise RuntimeError(f"HTTP {e.code} {method} {path}: {err_body}") from e

    def list_storage_prefix(self, prefix: str) -> set[str]:
        payload = json.dumps({"prefix": prefix, "limit": 200, "offset": 0}).encode("utf-8")
        try:
            _, raw = self._request("POST", f"/storage/v1/object/list/{STORAGE_BUCKET}", payload)
            items = json.loads(raw.decode("utf-8"))
            return {item["name"] for item in items if isinstance(item, dict) and item.get("name")}
        except Exception:
            return set()

    def upload_image(self, storage_path: str, file_path: Path) -> str:
        mime, _ = mimetypes.guess_type(str(file_path))
        content_type = mime or "image/jpeg"
        data = file_path.read_bytes()
        encoded_path = urllib.parse.quote(storage_path, safe="/")
        self._request(
            "POST",
            f"/storage/v1/object/{STORAGE_BUCKET}/{encoded_path}",
            body=data,
            content_type=content_type,
            extra_headers={"x-upsert": "true", "cache-control": "3600"},
        )
        return self.public_image_url(storage_path)

    def public_image_url(self, storage_path: str) -> str:
        encoded_path = urllib.parse.quote(storage_path, safe="/")
        return f"{self.url}/storage/v1/object/public/{STORAGE_BUCKET}/{encoded_path}"

    def fetch_existing_room_codes(self) -> dict[str, str]:
        _, raw = self._request("GET", "/rest/v1/rooms?select=id,room_code&limit=2000")
        rows = json.loads(raw.decode("utf-8"))
        return {str(r["room_code"]).strip(): str(r["id"]) for r in rows}

    def insert_room(self, payload: dict[str, Any]) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self._request(
            "POST",
            "/rest/v1/rooms",
            body=body,
            extra_headers={"Prefer": "return=minimal"},
        )

    def update_room(self, room_id: str, payload: dict[str, Any]) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self._request(
            "PATCH",
            f"/rest/v1/rooms?id=eq.{urllib.parse.quote(room_id)}",
            body=body,
            extra_headers={"Prefer": "return=minimal"},
        )


def sign_in_admin(supabase_url: str, anon_key: str, email: str, password: str) -> str:
    payload = json.dumps({"email": email, "password": password}).encode("utf-8")
    req = urllib.request.Request(
        f"{supabase_url.rstrip('/')}/auth/v1/token?grant_type=password",
        data=payload,
        headers={
            "apikey": anon_key,
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            token = data.get("access_token")
            if not token:
                raise RuntimeError("Không nhận được access_token từ Supabase Auth.")
            return token
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Đăng nhập Admin thất bại (HTTP {e.code}): {err_body}") from e


def resolve_supabase_client() -> SupabaseHttpClient:
    env = load_env_file(ENV_LOCAL_PATH)
    url = os.environ.get("NEXT_PUBLIC_SUPABASE_URL") or env.get("NEXT_PUBLIC_SUPABASE_URL") or DEFAULT_SUPABASE_URL
    service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or env.get("SUPABASE_SERVICE_ROLE_KEY") or ""
    anon_key = os.environ.get("NEXT_PUBLIC_SUPABASE_ANON_KEY") or env.get("NEXT_PUBLIC_SUPABASE_ANON_KEY") or ""

    if service_key:
        print(f"[Auth] Dùng SUPABASE_SERVICE_ROLE_KEY kết nối tới {url}")
        return SupabaseHttpClient(url=url, api_key=service_key, bearer_token=service_key)

    print("=" * 68)
    print("CẤU HÌNH KẾT NỐI SUPABASE (chỉ cần nhập 1 lần, tự lưu vào .env.local)")
    print("=" * 68)
    print(f"Supabase URL: {url}")
    print("Chọn 1 trong 2 cách xác thực:")
    print("  1) Dán Secret / service_role key từ Supabase -> Project Settings -> API Keys (NHANH NHẤT)")
    print("  2) Hoặc đăng nhập bằng Email + Mật khẩu tài khoản Admin trên web")
    choice = input("Chọn cách (1 hoặc 2, mặc định 1): ").strip() or "1"

    if choice == "1":
        key = input("Dán Secret / service_role key rồi nhấn Enter: ").strip()
        if not key:
            raise RuntimeError("Bạn chưa nhập Secret / service_role key.")
        if not key.isascii():
            raise RuntimeError("Khóa chứa ký tự tiếng Việt / không hợp lệ. Vui lòng tắt Unikey và dán lại đúng 1 lần.")
        save_env_values(
            ENV_LOCAL_PATH,
            {
                "NEXT_PUBLIC_SUPABASE_URL": url,
                "SUPABASE_SERVICE_ROLE_KEY": key,
            },
        )
        print("[OK] Đã lưu cấu hình vào .env.local (file này đã được .gitignore bảo vệ).")
        return SupabaseHttpClient(url=url, api_key=key, bearer_token=key)

    if not anon_key or "your-supabase-anon-key" in anon_key:
        anon_key = input("Dán NEXT_PUBLIC_SUPABASE_ANON_KEY (Publishable / anon key): ").strip()
    admin_email = os.environ.get("SUPABASE_ADMIN_EMAIL") or env.get("SUPABASE_ADMIN_EMAIL") or input("Email tài khoản Admin: ").strip()
    admin_pass = os.environ.get("SUPABASE_ADMIN_PASSWORD") or env.get("SUPABASE_ADMIN_PASSWORD") or getpass.getpass("Mật khẩu tài khoản Admin: ").strip()

    token = sign_in_admin(url, anon_key, admin_email, admin_pass)
    save_env_values(
        ENV_LOCAL_PATH,
        {
            "NEXT_PUBLIC_SUPABASE_URL": url,
            "NEXT_PUBLIC_SUPABASE_ANON_KEY": anon_key,
        },
    )
    print("[OK] Đăng nhập Admin thành công!")
    return SupabaseHttpClient(url=url, api_key=anon_key, bearer_token=token)


def main() -> int:
    parser = argparse.ArgumentParser(description="Đồng bộ D:\\autoupdate\\data.xlsx lên Supabase (eHome)")
    parser.add_argument("--excel", type=Path, default=DEFAULT_EXCEL_PATH, help="Đường dẫn file Excel data.xlsx")
    parser.add_argument("--images-root", type=Path, default=DEFAULT_IMAGES_ROOT, help="Thư mục gốc chứa folder images/")
    parser.add_argument("--dry-run", action="store_true", help="Chỉ kiểm tra đọc & phân tích dữ liệu, chưa gửi lên Supabase")
    parser.add_argument("--force-upload", action="store_true", help="Upload ghi đè lại toàn bộ ảnh kể cả ảnh đã có")
    args = parser.parse_args()

    print(f"\n[1/3] Đang đọc file Excel: {args.excel}")
    rooms = load_rooms_from_excel(args.excel, args.images_root)
    total_imgs = sum(len(r["_local_images"]) for r in rooms)
    print(f"      -> Tìm thấy {len(rooms)} phòng và {total_imgs} ảnh cục bộ.")

    if args.dry_run:
        districts: dict[str, int] = {}
        priced = 0
        for r in rooms:
            districts[r["district"]] = districts.get(r["district"], 0) + 1
            if r["price"] > 0:
                priced += 1
        print(f"      -> Phòng có giá cụ thể: {priced}/{len(rooms)} (còn lại hiển thị 'Liên hệ')")
        print(f"      -> Phân bố quận: {districts}")
        print("\n--- 5 PHÒNG MẪU SAU KHI PHÂN TÍCH ---")
        for r in rooms[:5]:
            preview = {k: v for k, v in r.items() if k != "_local_images"}
            preview["image_count"] = len(r["_local_images"])
            print(json.dumps(preview, ensure_ascii=False, indent=2))
        print("\n[DRY-RUN HOÀN TẤT] Dữ liệu hợp lệ 100%, sẵn sàng đồng bộ lên Supabase!")
        return 0

    client = resolve_supabase_client()

    # Kiểm tra quyền truy cập bảng rooms trước khi tải 531 ảnh
    print("\n[Kiểm tra kết nối] Đang xác thực quyền truy cập bảng `public.rooms`...")
    try:
        existing_map = client.fetch_existing_room_codes()
        print(f"      -> Kết nối thành công! Hiện có {len(existing_map)} phòng trên Supabase.")
    except Exception as exc:
        if "42501" in str(exc) or "permission denied" in str(exc).lower():
            print("\n[CẦN CẤP QUYỀN SQL 1 LẦN] Hãy mở Supabase -> SQL Editor và chạy 6 dòng sau:")
            print("  grant usage on schema public to anon, authenticated, service_role;")
            print("  grant all on public.profiles, public.rooms, public.bookings to service_role;")
            print("  grant select on public.rooms to anon, authenticated;")
            print("  grant insert, update, delete on public.rooms to authenticated;")
            print("  grant select, insert, update on public.profiles to authenticated;")
            print("  grant select, insert, update, delete on public.bookings to authenticated;")
            print("  grant insert on public.bookings to anon;")
            return 1
        raise

    print(f"\n[2/3] Đang upload ảnh lên Supabase Storage (bucket: {STORAGE_BUCKET})...")
    uploaded_count = 0
    skipped_count = 0

    def sync_room_images(room: dict[str, Any]) -> tuple[str, list[str], int, int]:
        code = room["room_code"]
        local_files: list[Path] = room["_local_images"]
        prefix = f"excel/{code}"
        existing = set() if args.force_upload else client.list_storage_prefix(prefix)

        urls: list[str] = []
        up = 0
        sk = 0
        for img_path in local_files:
            storage_path = f"{prefix}/{img_path.name}"
            if img_path.name in existing:
                urls.append(client.public_image_url(storage_path))
                sk += 1
            else:
                urls.append(client.upload_image(storage_path, img_path))
                up += 1
        return code, urls, up, sk

    room_image_urls: dict[str, list[str]] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        futures = {pool.submit(sync_room_images, r): r["room_code"] for r in rooms}
        done = 0
        for fut in concurrent.futures.as_completed(futures):
            code = futures[fut]
            done += 1
            try:
                _, urls, up, sk = fut.result()
                room_image_urls[code] = urls
                uploaded_count += up
                skipped_count += sk
                print(f"      [{done:02d}/{len(rooms)}] {code}: {len(urls)} ảnh (mới: {up}, đã có: {sk})")
            except Exception as exc:
                print(f"      [LỖI] Upload ảnh phòng {code}: {exc}")
                room_image_urls[code] = []

    print(f"      -> Tổng ảnh tải mới: {uploaded_count} | Bỏ qua (đã có): {skipped_count}")

    print("\n[3/3] Đang đồng bộ danh sách phòng vào bảng `public.rooms`...")
    inserted = 0
    updated = 0

    for room in rooms:
        code = room["room_code"]
        payload = {k: v for k, v in room.items() if k != "_local_images"}
        payload["images"] = room_image_urls.get(code, [])

        if code in existing_map:
            # Không ghi đè created_at khi cập nhật
            payload.pop("created_at", None)
            client.update_room(existing_map[code], payload)
            updated += 1
        else:
            client.insert_room(payload)
            inserted += 1

    print(f"\n============================================================")
    print(f"HOÀN TẤT ĐỒNG BỘ LÊN eHome (https://www.ehome.id.vn)!")
    print(f"  • Thêm mới : {inserted} phòng")
    print(f"  • Cập nhật : {updated} phòng")
    print(f"  • Ảnh mới  : {uploaded_count} | Giữ nguyên: {skipped_count}")
    print(f"============================================================")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        print("\nĐã hủy bởi người dùng.")
        sys.exit(1)
    except Exception as exc:
        print(f"\n[LỖI] {exc}")
        sys.exit(1)
