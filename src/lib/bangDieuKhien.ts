// So lieu cua trang Bang dieu khien. Tach rieng de trang web va ban bao cao PDF dung chung mot cach tinh,
// hai noi luon ra cung mot con so.
import { prisma } from "./db";
import { locXem, type NguoiDung } from "./auth";
import { CHIEM_QUOTA, CHISO as CHISO_CHUNG, DA_PHAT_HANH_VE, TRANG_THAI } from "./constants";
import { chiaBaNhom, cong, rong, tongHopTheoVenue } from "./kpi";
import { laNoiBoCapella } from "./congTy";
import { taiBoKhop } from "./lichSu";

const PIPELINE = DA_PHAT_HANH_VE;

function soNguoi(g: { soNguoiXacNhan: number | null; soNguoiMoi: number }) {
  return g.soNguoiXacNhan ?? g.soNguoiMoi;
}

export async function tinhBangDieuKhien(u: NguoiDung) {
  // BTC duoc giao venue chi thay so lieu cac venue do
  const guests = await prisma.guest.findMany({ where: locXem(u), include: { venue: true } });
  // Doi chieu khach nam truoc: bao nhieu khach cu duoc moi lai, bao nhieu khach da den nam truoc chua duoc moi lai
  const boKhop = await taiBoKhop(prisma);
  const conHieuLuc = guests.filter((g) => g.trangThai !== TRANG_THAI.DA_HUY);
  const tkNamTruoc = boKhop.thongKe(conHieuLuc);
  const coCau = boKhop.coCau(conHieuLuc);
  const venues = await prisma.venue.findMany({ where: u.phamViXem ? { id: { in: u.phamViXem } } : {}, orderBy: { thuTu: "asc" } });
  // Muc tieu: toan su kien theo con so chung; xem theo pham vi thi cong tu cac venue duoc giao
  const tongQuotaXem = venues.reduce((t, v) => t + v.quota, 0);
  const CHISO = u.phamViXem
    ? { ...CHISO_CHUNG, tongKhachMucTieu: tongQuotaXem, tongCongTyMucTieu: venues.reduce((t, v) => t + v.mucTieuCongTy, 0), nguongXacNhan: Math.round(tongQuotaXem / (1 - CHISO_CHUNG.tyLeVang)) }
    : CHISO_CHUNG;

  // Moi khach mot thiep: moi con so deu dem theo thiep (so nguoi duoc moi, ke ca khach di kem)
  const demTrangThai: Record<string, number> = {};
  for (const g of guests) demTrangThai[g.trangThai] = (demTrangThai[g.trangThai] || 0) + g.soNguoiMoi;
  const tongThiep = guests.reduce((s, g) => s + g.soNguoiMoi, 0);

  // Nguoi da co ve con hieu luc (khong tinh khong tham du, vang mat)
  const nguoiPhatHanh = guests
    .filter((g) => PIPELINE.includes(g.trangThai) && CHIEM_QUOTA.includes(g.trangThai))
    .reduce((s, g) => s + g.soNguoiMoi, 0);
  // Da xac nhan se tham du. Khach vang mat (sau khi chot) van la khach da xac nhan, de ty le den khong bi thanh 100%
  const DA_XAC_NHAN: string[] = [TRANG_THAI.THAM_DU, TRANG_THAI.DA_CHECKIN, TRANG_THAI.VANG_MAT];
  const daXacNhanKhach = guests.filter((g) => DA_XAC_NHAN.includes(g.trangThai));
  const nguoiXacNhan = daXacNhanKhach.reduce((s, g) => s + soNguoi(g), 0);
  // Tren cac thiep da xac nhan (trang thai Tham du, Da check in, Vang mat): bao nhieu nguoi thuc su xac nhan,
  // bao nhieu nguoi cung thiep bao khong du hoac chua tra loi. Giai thich vi sao so thiep "Tham du" lon hon so "Xac nhan".
  const trongThiepXacNhan = daXacNhanKhach.reduce(
    (t, g) => {
      const c = chiaBaNhom(g);
      return { thiep: t.thiep + g.soNguoiMoi, xacNhan: t.xacNhan + c.xacNhan, khongDu: t.khongDu + c.khongDu, chua: t.chua + c.chuaXacNhan };
    },
    { thiep: 0, xacNhan: 0, khongDu: 0, chua: 0 }
  );
  const daCheckin = guests.filter((g) => g.trangThai === TRANG_THAI.DA_CHECKIN);
  const nguoiCheckin = daCheckin.reduce((s, g) => s + (g.soNguoiDen ?? soNguoi(g)), 0);

  // Doi soat nhu sheet Reconcile: dang ky (xac nhan) so voi thuc te check in
  const cachCheckin = await prisma.checkinLog.groupBy({ by: ["cach"], where: { ketQua: "THANH_CONG" }, _count: { _all: true } });
  const soQR = cachCheckin.find((c) => c.cach === "QR")?._count._all || 0;
  const soThuCong = cachCheckin.filter((c) => c.cach !== "QR").reduce((s, c) => s + c._count._all, 0);
  const doiSoat = (khoa: (g: (typeof guests)[number]) => string) => {
    const m = new Map<string, { khach: number; dangKy: number; den: number; thiepDen: number }>();
    for (const g of guests) {
      if (!PIPELINE.includes(g.trangThai)) continue;
      const k = khoa(g) || "Chưa ghi ngành hàng";
      const r = m.get(k) || { khach: 0, dangKy: 0, den: 0, thiepDen: 0 };
      r.khach += g.soNguoiMoi;
      if (DA_XAC_NHAN.includes(g.trangThai)) r.dangKy += soNguoi(g);
      if (g.trangThai === TRANG_THAI.DA_CHECKIN) {
        r.den += g.soNguoiDen ?? soNguoi(g);
        r.thiepDen++;
      }
      m.set(k, r);
    }
    return [...m.entries()].sort((a, b) => b[1].khach - a[1].khach);
  };
  // Xep theo nganh hang (truong Linh vuc cua khach)
  const theoNganh = doiSoat((g) => g.linhVuc || "");
  const theoSales = doiSoat((g) => g.salesOwner);
  const soCho = demTrangThai[TRANG_THAI.CHO_DUYET] || 0;

  const soLieu = tongHopTheoVenue(guests);
  // Holdings tach thanh 2 dong: Khach va Nhan su noi bo (cong ty Capella Holdings). KPI cua Holdings dat o dong Khach.
  const dongVenue = venues
    .flatMap((v) => {
      if (v.code !== "BOD") return [{ khoa: v.id, v, r: soLieu.get(v.id) || rong(), nhan: null as string | null, coMucTieu: true }];
      const cua = guests.filter((g) => g.venueId === v.id);
      const tinh = (noiBo: boolean) => tongHopTheoVenue(cua.filter((g) => laNoiBoCapella(g.congTy) === noiBo)).get(v.id) || rong();
      return [
        { khoa: `${v.id}-khach`, v, r: tinh(false), nhan: "Khách" as string | null, coMucTieu: true },
        { khoa: `${v.id}-noi-bo`, v, r: tinh(true), nhan: "Nhân sự nội bộ" as string | null, coMucTieu: false },
      ];
    })
    .filter(({ v, r }) => v.quota > 0 || r.soKhach > 0);
  const tongVenue = dongVenue.reduce((t, { r }) => cong(t, r), rong());

  const tiLeXacNhan = Math.min(100, Math.round((nguoiXacNhan / CHISO.nguongXacNhan) * 100));
  // Doi chieu hai con so hay bi hoi: "thiep trong he thong" dem moi trang thai, con bang venue chi dem thiep con hieu luc
  // (khong tinh khach da bao khong tham du, vang mat, da huy vi cac thiep nay khong con chiem quota)
  const khongHieuLuc = ([
    [TRANG_THAI.KHONG_THAM_DU, "không tham dự"],
    [TRANG_THAI.VANG_MAT, "vắng mặt"],
    [TRANG_THAI.DA_HUY, "đã hủy"],
  ] as const)
    .map(([k, nhan]) => ({ nhan, so: demTrangThai[k] || 0 }))
    .filter((x) => x.so > 0);
  const soKhongHieuLuc = khongHieuLuc.reduce((t, x) => t + x.so, 0);

  return {
    venues, CHISO, demTrangThai, tongThiep, nguoiPhatHanh, nguoiXacNhan, nguoiCheckin, soQR, soThuCong, theoNganh, theoSales, soCho,
    dongVenue, tongVenue, tiLeXacNhan, khongHieuLuc, soKhongHieuLuc, tkNamTruoc, coCau, trongThiepXacNhan,
  };
}
export type BangDieuKhien = Awaited<ReturnType<typeof tinhBangDieuKhien>>;
