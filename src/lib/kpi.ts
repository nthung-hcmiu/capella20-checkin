// Tong hop so lieu theo venue de so voi KPI: thiep, cong ty, khach, doanh thu du kien
import { CHIEM_QUOTA, TRANG_THAI } from "./constants";
import { boDau, docTien } from "./format";
import { canThiepGiay } from "./congTy";

export interface KhachKpi {
  venueId: string;
  trangThai: string;
  congTy: string | null;
  maCorp: string | null;
  isVip?: boolean | null;
  doanhThuDuKien: string | null;
  soNguoiMoi: number;
  soNguoiXacNhan: number | null;
  soNguoiDen: number | null;
  nguoiXacNhan?: string | null; // khach tu tra loi tren thiep, vd "1+,2-"; khong truyen thi tinh theo so nguoi xac nhan
}

export interface SoLieuVenue {
  thiep: number; // so dong khach con hieu luc (chiem quota)
  thiepGiay: number; // so thiep giay can in: moi nguoi mot thiep, tru khach noi bo Capella Holdings
  soCongTy: number;
  soKhach: number; // so nguoi duoc moi con hieu luc, dung de so voi quota
  doanhThu: number;
  xacNhan: number; // so nguoi tham du da xac nhan
  checkin: number; // so nguoi da den
  thiepVip: number; // so thiep cua khach VIP con hieu luc (cung cach dem voi soKhach)
  khongDu: number; // so nguoi da bao khong tham du, tinh tren thiep da phat hanh
  chuaXacNhan: number; // so nguoi da nhan thiep nhung chua tra loi, tinh tren thiep da phat hanh
}

// Khoa cong ty: ma CORP neu co, khong thi ten cong ty bo dau
export function khoaCongTy(g: { congTy: string | null; maCorp: string | null }): string | null {
  if (g.maCorp?.trim()) return "corp:" + g.maCorp.trim().toUpperCase();
  if (g.congTy?.trim()) return "ten:" + boDau(g.congTy);
  return null;
}

// Tren mot thiep da phat hanh: bao nhieu nguoi da bao khong du, bao nhieu nguoi chua tra loi.
// Cung voi so "xac nhan", ba so nay cong lai bang so nguoi tren cac thiep da phat hanh (tru thiep da chot vang mat).
function khongDuVaChua(g: KhachKpi): { khongDu: number; chuaXacNhan: number } {
  const tuChoi = (g.nguoiXacNhan || "").split(",").filter((x) => x.trim().endsWith("-")).length;
  if (g.trangThai === TRANG_THAI.KHONG_THAM_DU) return { khongDu: g.soNguoiMoi, chuaXacNhan: 0 };
  if (g.trangThai === TRANG_THAI.THAM_DU || g.trangThai === TRANG_THAI.DA_CHECKIN) {
    const co = Math.min(g.soNguoiMoi, g.soNguoiXacNhan ?? g.soNguoiMoi);
    const conLai = g.soNguoiMoi - co;
    // Khach tu tra loi tung nguoi: nguoi chua tra loi la chua xac nhan. Sales xac nhan theo so nguoi: phan con lai la khong du.
    const khongDu = g.nguoiXacNhan ? Math.min(conLai, tuChoi) : conLai;
    return { khongDu, chuaXacNhan: conLai - khongDu };
  }
  if (g.trangThai === TRANG_THAI.DA_PHAT_HANH || g.trangThai === TRANG_THAI.DA_MOI) {
    const khongDu = Math.min(g.soNguoiMoi, tuChoi);
    return { khongDu, chuaXacNhan: g.soNguoiMoi - khongDu };
  }
  return { khongDu: 0, chuaXacNhan: 0 };
}

export function rong(): SoLieuVenue {
  return { thiep: 0, thiepGiay: 0, soCongTy: 0, soKhach: 0, doanhThu: 0, xacNhan: 0, checkin: 0, thiepVip: 0, khongDu: 0, chuaXacNhan: 0 };
}

// Doanh thu tinh mot lan cho moi cong ty (lay gia tri lon nhat neu nhieu khach cung cong ty ghi)
export function tongHopTheoVenue(guests: KhachKpi[]): Map<string, SoLieuVenue> {
  const kq = new Map<string, SoLieuVenue>();
  const congTy = new Map<string, Map<string, number>>();
  for (const g of guests) {
    if (g.trangThai === TRANG_THAI.DA_HUY) continue;
    const r = kq.get(g.venueId) || rong();
    if (CHIEM_QUOTA.includes(g.trangThai)) {
      r.thiep++;
      r.soKhach += g.soNguoiMoi;
      if (canThiepGiay(g)) r.thiepGiay += g.soNguoiMoi;
      if (g.isVip) r.thiepVip += g.soNguoiMoi;
    }
    const tl = khongDuVaChua(g);
    r.khongDu += tl.khongDu;
    r.chuaXacNhan += tl.chuaXacNhan;
    if (g.trangThai === TRANG_THAI.THAM_DU || g.trangThai === TRANG_THAI.DA_CHECKIN) r.xacNhan += g.soNguoiXacNhan ?? g.soNguoiMoi;
    if (g.trangThai === TRANG_THAI.DA_CHECKIN) r.checkin += g.soNguoiDen ?? g.soNguoiXacNhan ?? g.soNguoiMoi;
    const tien = docTien(g.doanhThuDuKien);
    const k = khoaCongTy(g);
    const ct = congTy.get(g.venueId) || new Map<string, number>();
    if (k) ct.set(k, Math.max(ct.get(k) || 0, tien));
    else r.doanhThu += tien;
    congTy.set(g.venueId, ct);
    kq.set(g.venueId, r);
  }
  for (const [venueId, ct] of congTy) {
    const r = kq.get(venueId)!;
    r.soCongTy = ct.size;
    for (const t of ct.values()) r.doanhThu += t;
  }
  return kq;
}

export function cong(a: SoLieuVenue, b: SoLieuVenue): SoLieuVenue {
  return {
    thiep: a.thiep + b.thiep, thiepGiay: a.thiepGiay + b.thiepGiay, soCongTy: a.soCongTy + b.soCongTy, soKhach: a.soKhach + b.soKhach,
    doanhThu: a.doanhThu + b.doanhThu, xacNhan: a.xacNhan + b.xacNhan, checkin: a.checkin + b.checkin,
    thiepVip: a.thiepVip + b.thiepVip, khongDu: a.khongDu + b.khongDu, chuaXacNhan: a.chuaXacNhan + b.chuaXacNhan,
  };
}
