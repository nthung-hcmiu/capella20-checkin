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
  xacNhan: number; // so nguoi da xac nhan se tham du (ke ca khach sau do vang mat)
  checkin: number; // so nguoi da den
  tongThiep: number; // so thiep chua huy, o moi trang thai (ke ca khach da bao khong du). Bang xacNhan + khongDu + chuaXacNhan
  thiepVip: number; // so thiep cua khach VIP, cung cach dem voi tongThiep
  khongDu: number; // so nguoi da bao khong tham du
  chuaXacNhan: number; // so nguoi chua tra loi (ke ca thiep nhap, cho duyet chua moi)
}

// Khoa cong ty: ma CORP neu co, khong thi ten cong ty bo dau
export function khoaCongTy(g: { congTy: string | null; maCorp: string | null }): string | null {
  if (g.maCorp?.trim()) return "corp:" + g.maCorp.trim().toUpperCase();
  if (g.congTy?.trim()) return "ten:" + boDau(g.congTy);
  return null;
}

// Moi nguoi tren mot thiep chua huy roi vao dung mot trong ba nhom: xac nhan (se tham du), khong du, chua xac nhan.
// Vi vay tren moi dong: Xac nhan + Khong du + Chua xac nhan = So thiep (tongThiep).
export function chiaBaNhom(g: KhachKpi): { xacNhan: number; khongDu: number; chuaXacNhan: number } {
  const m = g.soNguoiMoi;
  const tuChoi = (g.nguoiXacNhan || "").split(",").filter((x) => x.trim().endsWith("-")).length;
  switch (g.trangThai) {
    case TRANG_THAI.KHONG_THAM_DU:
      return { xacNhan: 0, khongDu: m, chuaXacNhan: 0 };
    // Vang mat la khach da xac nhan nhung khong den: van tinh la da xac nhan de so voi so thuc te den
    case TRANG_THAI.THAM_DU:
    case TRANG_THAI.DA_CHECKIN:
    case TRANG_THAI.VANG_MAT: {
      const xacNhan = Math.min(m, g.soNguoiXacNhan ?? m);
      const conLai = m - xacNhan;
      // Khach tu tra loi tung nguoi: nguoi chua tra loi la chua xac nhan. Sales xac nhan theo so nguoi: phan con lai la khong du.
      const khongDu = g.nguoiXacNhan ? Math.min(conLai, tuChoi) : conLai;
      return { xacNhan, khongDu, chuaXacNhan: conLai - khongDu };
    }
    case TRANG_THAI.DA_PHAT_HANH:
    case TRANG_THAI.DA_MOI: {
      const khongDu = Math.min(m, tuChoi);
      return { xacNhan: 0, khongDu, chuaXacNhan: m - khongDu };
    }
    // Nhap, cho duyet: chua moi nen chua co cau tra loi
    default:
      return { xacNhan: 0, khongDu: 0, chuaXacNhan: m };
  }
}

// Tinh trang xac nhan cua ca danh sach, dem theo nguoi. Day la bo so duy nhat dung cho bieu do, bang venue va bao cao:
// tong = xacNhan + khongDu + chuaXacNhan (khong tinh thiep da huy).
export interface TinhTrangXacNhan {
  tong: number;
  xacNhan: number; // nguoi da xac nhan se tham du
  checkin: number; // trong so do, da check in
  khongDu: number;
  chuaXacNhan: number;
  // Chua xac nhan dang o buoc nao
  chua: { nhap: number; choDuyet: number; chuaGui: number; choTraLoi: number };
  daHuy: number;
}
export function demTinhTrang(guests: KhachKpi[]): TinhTrangXacNhan {
  const t: TinhTrangXacNhan = { tong: 0, xacNhan: 0, checkin: 0, khongDu: 0, chuaXacNhan: 0, chua: { nhap: 0, choDuyet: 0, chuaGui: 0, choTraLoi: 0 }, daHuy: 0 };
  for (const g of guests) {
    if (g.trangThai === TRANG_THAI.DA_HUY) {
      t.daHuy += g.soNguoiMoi;
      continue;
    }
    const c = chiaBaNhom(g);
    t.tong += g.soNguoiMoi;
    t.xacNhan += c.xacNhan;
    t.khongDu += c.khongDu;
    t.chuaXacNhan += c.chuaXacNhan;
    if (g.trangThai === TRANG_THAI.DA_CHECKIN) t.checkin += g.soNguoiDen ?? g.soNguoiXacNhan ?? g.soNguoiMoi;
    if (g.trangThai === TRANG_THAI.NHAP) t.chua.nhap += c.chuaXacNhan;
    else if (g.trangThai === TRANG_THAI.CHO_DUYET) t.chua.choDuyet += c.chuaXacNhan;
    else if (g.trangThai === TRANG_THAI.DA_PHAT_HANH) t.chua.chuaGui += c.chuaXacNhan;
    else t.chua.choTraLoi += c.chuaXacNhan; // da gui thiep, hoac khach di kem tren thiep da co nguoi xac nhan
  }
  return t;
}

export function rong(): SoLieuVenue {
  return { thiep: 0, thiepGiay: 0, soCongTy: 0, soKhach: 0, doanhThu: 0, xacNhan: 0, checkin: 0, tongThiep: 0, thiepVip: 0, khongDu: 0, chuaXacNhan: 0 };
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
    }
    r.tongThiep += g.soNguoiMoi;
    if (g.isVip) r.thiepVip += g.soNguoiMoi;
    const tl = chiaBaNhom(g);
    r.xacNhan += tl.xacNhan;
    r.khongDu += tl.khongDu;
    r.chuaXacNhan += tl.chuaXacNhan;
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
    tongThiep: a.tongThiep + b.tongThiep, thiepVip: a.thiepVip + b.thiepVip, khongDu: a.khongDu + b.khongDu, chuaXacNhan: a.chuaXacNhan + b.chuaXacNhan,
  };
}
