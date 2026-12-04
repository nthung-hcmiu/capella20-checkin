"use client";

import { useState, useTransition } from "react";
import { CHUA_PHAT_HANH } from "@/lib/constants";
import { suaKhach } from "@/lib/actions";
import {
  DANH_XUNG, LINH_VUC, NHAN_TRUONG, PHAN_LOAI_KHACH, TRUONG_CHU, docDiCung,
  type NguoiDiCung, type ThongTinThem, type TruongChu,
} from "@/lib/khach";

// O chon tu danh sach co dinh; gia tri cu ngoai danh sach van giu duoc
function OChon({ ten, nhan, ds, gt, batBuoc, sao }: { ten: string; nhan: string; ds: string[]; gt?: string | null; batBuoc?: boolean; sao?: boolean }) {
  const tuyChon = gt && !ds.includes(gt) ? [gt, ...ds] : ds;
  return (
    <div>
      <label className="label">
        {nhan} {sao && <span className="text-wine">*</span>}
      </label>
      <select name={ten} className="input" defaultValue={gt || ""} required={batBuoc}>
        <option value="">Chọn</option>
        {tuyChon.map((x) => (
          <option key={x} value={x}>
            {x}
          </option>
        ))}
      </select>
    </div>
  );
}

// Cac o thong tin doanh nghiep dung chung cho them va sua
// mienBatBuoc: Quan tri duoc luu khi con thieu truong bat buoc, nen form khong chan
export function OThongTin({
  them, coDanhXung = true, coChucVu = true, mienBatBuoc = false,
}: { them?: ThongTinThem; coDanhXung?: boolean; coChucVu?: boolean; mienBatBuoc?: boolean }) {
  const o = (k: TruongChu, placeholder = "", batBuoc = false) => (
    <div key={k}>
      <label className="label">
        {NHAN_TRUONG[k]} {batBuoc && !mienBatBuoc && <span className="text-wine">*</span>}
      </label>
      <input name={k} className="input" defaultValue={them?.[k] || ""} placeholder={placeholder} required={batBuoc && !mienBatBuoc} />
    </div>
  );
  return (
    <>
      {coDanhXung && (
        <div>
          <label className="label">Danh xưng</label>
          <select name="danhXung" className="input" defaultValue={them?.danhXung || ""}>
            <option value="">Không ghi</option>
            {DANH_XUNG.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      )}
      {coChucVu && o("chucVu", "Giám đốc", true)}
      {o("congTy", "CÔNG TY TNHH ...")}
      <div className="sm:col-span-2">
        <label className="label">
          {NHAN_TRUONG.diaChi} {!mienBatBuoc && <span className="text-wine">*</span>}
        </label>
        <input name="diaChi" className="input" defaultValue={them?.diaChi || ""} placeholder="Số nhà, đường, phường, quận, thành phố" required={!mienBatBuoc} />
      </div>
      {o("maCorp", "COR0001234")}
      {o("doanhThuDuKien", "95.000.000 đ")}
      <OChon ten="linhVuc" nhan={NHAN_TRUONG.linhVuc} ds={LINH_VUC} gt={them?.linhVuc} sao={!mienBatBuoc} />
      <OChon ten="nguonKhach" nhan={NHAN_TRUONG.nguonKhach} ds={PHAN_LOAI_KHACH} gt={them?.nguonKhach} />
    </>
  );
}

export function docThem(fd: FormData): ThongTinThem {
  // Chi lay o co tren form, o vang mat khong ghi de du lieu cu
  return Object.fromEntries(TRUONG_CHU.filter((k) => fd.has(k)).map((k) => [k, String(fd.get(k) ?? "")])) as ThongTinThem;
}

// So nguoi moi va thong tin nguoi thu 2 tro di (ten, chuc vu bat buoc)
export function SoNguoiDiCung({
  soDau = 1,
  diCungDau = [],
  khoaSoNguoi = false,
  nhoGon = false,
  mienBatBuoc = false,
}: {
  soDau?: number;
  diCungDau?: NguoiDiCung[];
  khoaSoNguoi?: boolean;
  nhoGon?: boolean;
  mienBatBuoc?: boolean;
}) {
  const [so, setSo] = useState(soDau);
  const soDiCung = Math.max(0, Math.min(9, (so || 1) - 1));
  return (
    <>
      <div>
        <label className="label">Số người mời</label>
        <input
          name="soNguoiMoi"
          type="number"
          min={1}
          max={10}
          className="input"
          value={so}
          disabled={khoaSoNguoi}
          onChange={(e) => setSo(Math.min(10, Math.max(1, parseInt(e.target.value, 10) || 1)))}
        />
      </div>
      {soDiCung > 0 && (
        <div className="col-span-full space-y-2 rounded-xl border border-brand/20 bg-ivory/50 p-3">
          <div className="text-xs text-ink-soft">
            Mời {so} người: điền danh xưng, tên và chức vụ của từng khách đi cùng. Mỗi người nhận một thiệp riêng ghi đúng tên mình.
          </div>
          {Array.from({ length: soDiCung }, (_, i) => (
            <div key={i} className={nhoGon ? "space-y-2" : "grid gap-2 sm:grid-cols-[120px_1fr_1fr]"}>
              <select name={`dcDanhXung_${i}`} className="input" defaultValue={diCungDau[i]?.danhXung || ""} required={!mienBatBuoc} aria-label={`Danh xưng khách thứ ${i + 2}`}>
                <option value="">Danh xưng *</option>
                {DANH_XUNG.map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </select>
              <input
                name={`dcTen_${i}`}
                className="input"
                placeholder={`Tên khách thứ ${i + 2} *`}
                defaultValue={diCungDau[i]?.hoTen || ""}
                required={!mienBatBuoc}
              />
              <input
                name={`dcChucVu_${i}`}
                className="input"
                placeholder={`Chức vụ khách thứ ${i + 2} *`}
                defaultValue={diCungDau[i]?.chucVu || ""}
                required={!mienBatBuoc}
              />
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export function docDiCungForm(fd: FormData): NguoiDiCung[] {
  const ds: NguoiDiCung[] = [];
  for (let i = 0; i < 9; i++) {
    if (!fd.has(`dcTen_${i}`)) break;
    ds.push({
      danhXung: String(fd.get(`dcDanhXung_${i}`) || ""),
      hoTen: String(fd.get(`dcTen_${i}`) || ""),
      chucVu: String(fd.get(`dcChucVu_${i}`) || ""),
    });
  }
  return ds;
}

export interface KhachSua {
  id: string;
  hoTen: string;
  sdt: string | null;
  soNguoiMoi: number;
  isVip: boolean;
  ghiChu: string | null;
  salesOwner: string;
  venueId: string;
  trangThai: string;
  khachDiCung: string | null;
  them: ThongTinThem;
}

// Form sua thong tin khach. Ve da phat hanh: so thu tu, ma QR, venue giu nguyen;
// sales con khong doi duoc so nguoi moi va VIP (BTC da duyet).
export function FormKhach({
  g,
  venues,
  salesTeam,
  laSales = false,
  mienBatBuoc = false,
  duocDoiVenue = false,
  onXong,
}: {
  g: KhachSua;
  venues: { id: string; ten: string }[];
  salesTeam?: string[];
  laSales?: boolean;
  mienBatBuoc?: boolean;
  duocDoiVenue?: boolean; // Quan tri: doi venue ca khi thiep da phat hanh hoac da check in
  onXong: () => void;
}) {
  const [pending, start] = useTransition();
  const [kq, setKq] = useState<{ ok: boolean; msg: string } | null>(null);
  const daPhatHanh = !CHUA_PHAT_HANH.includes(g.trangThai);
  const khoaDuyet = laSales && daPhatHanh;
  const gui = (fd: FormData) =>
    start(async () => {
      const r = await suaKhach(g.id, {
        hoTen: String(fd.get("hoTen") || ""),
        sdt: String(fd.get("sdt") || ""),
        soNguoiMoi: parseInt(String(fd.get("soNguoiMoi") || String(g.soNguoiMoi)), 10),
        diCung: docDiCungForm(fd),
        isVip: khoaDuyet ? g.isVip : fd.get("isVip") === "on",
        ghiChu: String(fd.get("ghiChu") || ""),
        venueId: String(fd.get("venueId") || g.venueId),
        ...(laSales ? {} : { salesOwner: String(fd.get("salesOwner") || "") }),
        them: docThem(fd),
      });
      setKq({ ok: r.ok, msg: r.thongBao });
      if (r.ok && !r.thongBao.includes("Lưu ý")) onXong();
    });
  return (
    <form action={gui} className="mt-3 space-y-4 rounded-xl border border-ivory-deep bg-white p-4" onClick={(e) => e.stopPropagation()}>
      {daPhatHanh && (
        <p className="rounded-lg bg-ivory/70 px-3 py-2 text-xs text-ink-soft">
          {duocDoiVenue
            ? "Thiệp đã phát hành: số thứ tự và mã QR giữ nguyên, thiệp đã gửi vẫn dùng được. Quản trị đổi được venue, kể cả khi khách đã check in; số thứ tự vẫn là số cũ."
            : "Thiệp đã phát hành: số thứ tự, mã QR và venue giữ nguyên, thiệp đã gửi vẫn dùng được."}
          {laSales ? " Số người mời và VIP do BTC duyệt, muốn đổi thì liên hệ BTC." : ""}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="label">Tên khách mời</label>
          <input name="hoTen" className="input" defaultValue={g.hoTen} required />
        </div>
        <div>
          <label className="label">
            Số điện thoại {!mienBatBuoc && <span className="text-wine">*</span>}
          </label>
          <input name="sdt" className="input" defaultValue={g.sdt || ""} inputMode="tel" placeholder="0901234567" required={!mienBatBuoc} />
        </div>
        <div>
          <label className="label">Venue</label>
          <select name="venueId" className="input" defaultValue={g.venueId} disabled={daPhatHanh && !duocDoiVenue}>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.ten}
              </option>
            ))}
          </select>
        </div>
        {!laSales && salesTeam && (
          <div>
            <label className="label">Người phụ trách</label>
            <select name="salesOwner" className="input" defaultValue={g.salesOwner}>
              {[...new Set(["BTC", g.salesOwner, ...salesTeam])].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        )}
        <OThongTin them={g.them} mienBatBuoc={mienBatBuoc} />
        <SoNguoiDiCung soDau={g.soNguoiMoi} diCungDau={docDiCung(g.khachDiCung)} khoaSoNguoi={khoaDuyet} mienBatBuoc={mienBatBuoc} />
        <div className="sm:col-span-2">
          <label className="label">Ghi chú</label>
          <input name="ghiChu" className="input" defaultValue={g.ghiChu || ""} />
        </div>
        <label className="flex items-end gap-2 pb-2.5 text-sm text-ink-soft">
          <input name="isVip" type="checkbox" defaultChecked={g.isVip} disabled={khoaDuyet} className="h-4 w-4 accent-brand" />
          Khách VIP
        </label>
      </div>
      {mienBatBuoc && <p className="text-xs text-ink-muted">Quản trị lưu được cả khi còn thiếu SĐT, địa chỉ, chức vụ hoặc thông tin khách đi cùng.</p>}
      {kq && <div className={`rounded-xl px-4 py-2 text-sm ${kq.ok ? "bg-sage/10 text-sage" : "bg-wine/10 text-wine"}`}>{kq.msg}</div>}
      <div className="flex gap-2">
        <button type="submit" className="btn-brand btn-sm" disabled={pending}>
          {pending ? "Đang lưu..." : "Lưu thay đổi"}
        </button>
        <button type="button" className="btn-ghost btn-sm" onClick={onXong}>
          Đóng
        </button>
      </div>
    </form>
  );
}
