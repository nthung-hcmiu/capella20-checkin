// So lieu di kem so do cho ngoi: so thiep va so nguoi da xac nhan cua tung don vi, tach VIP va khach thuong.
// Khu ngoi quyet dinh theo cap (don vi, VIP hay thuong); khong xep ghe cho tung khach.
import { prisma } from "./db";
import { locXem, type NguoiDung } from "./auth";
import { DAI_VENUE, TRANG_THAI } from "./constants";
import { chiaBaNhom } from "./kpi";
import { DON_VI_CO_KHU, VIET_TAT, khuCuaDonVi, type KhuDonVi } from "./soDo";

export interface SoKhu {
  vip: number;
  thuong: number;
}
export interface DonViSoDo extends KhuDonVi {
  ma: string;
  ten: string;
  vietTat: string;
  mau: string;
  // null: nguoi xem khong duoc xem so lieu cua don vi nay (BTC chi duoc xem mot so venue)
  thiep: SoKhu | null;
  xacNhan: SoKhu | null;
}
export interface DuLieuSoDo {
  donVi: DonViSoDo[];
  // Khach thuoc venue chua co khu tren so do (vd khach bo sung tai cua)
  ngoaiSoDo: { ten: string; thiep: number; xacNhan: number }[];
}

// "btc": so lieu ca don vi, theo pham vi xem cua nguoi goi. "sales": chi khach do chinh nguoi goi phu trach.
export async function taiSoDo(u: NguoiDung, cheDo: "btc" | "sales"): Promise<DuLieuSoDo> {
  const [venues, guests] = await Promise.all([
    prisma.venue.findMany({ orderBy: { thuTu: "asc" }, select: { id: true, code: true, ten: true, mauSac: true } }),
    prisma.guest.findMany({
      where: { ...(cheDo === "sales" ? { salesOwner: u.hoTen } : locXem(u)), trangThai: { not: TRANG_THAI.DA_HUY } },
      select: {
        venueId: true, trangThai: true, isVip: true, congTy: true, maCorp: true, doanhThuDuKien: true,
        soNguoiMoi: true, soNguoiXacNhan: true, soNguoiDen: true, nguoiXacNhan: true,
      },
    }),
  ]);

  const dem = new Map<string, { thiep: SoKhu; xacNhan: SoKhu }>();
  for (const g of guests) {
    const r = dem.get(g.venueId) || { thiep: { vip: 0, thuong: 0 }, xacNhan: { vip: 0, thuong: 0 } };
    const khu = g.isVip ? "vip" : "thuong";
    r.thiep[khu] += g.soNguoiMoi;
    r.xacNhan[khu] += chiaBaNhom(g).xacNhan;
    dem.set(g.venueId, r);
  }

  const duocXem = (venueId: string) => cheDo === "sales" || !u.phamViXem || u.phamViXem.includes(venueId);
  const donVi: DonViSoDo[] = DON_VI_CO_KHU.map((ma) => {
    const v = venues.find((x) => x.code === ma);
    const mau = DAI_VENUE.find((d) => d.code === ma);
    const r = v ? dem.get(v.id) : undefined;
    const xem = !!v && duocXem(v.id);
    return {
      ma,
      ten: v?.ten || mau?.ten || ma,
      vietTat: VIET_TAT[ma] || ma,
      mau: v?.mauSac || mau?.mauSac || "#6b6255",
      thuTu: mau?.thuTu ?? 99,
      ...khuCuaDonVi(ma),
      thiep: xem ? r?.thiep || { vip: 0, thuong: 0 } : null,
      xacNhan: xem ? r?.xacNhan || { vip: 0, thuong: 0 } : null,
    };
  })
    .sort((a, b) => a.thuTu - b.thuTu)
    .map(({ thuTu: _thuTu, ...d }) => d);

  const ngoaiSoDo = venues
    .filter((v) => !DON_VI_CO_KHU.includes(v.code) && dem.has(v.id))
    .map((v) => {
      const r = dem.get(v.id)!;
      return { ten: v.ten, thiep: r.thiep.vip + r.thiep.thuong, xacNhan: r.xacNhan.vip + r.xacNhan.thuong };
    });

  return { donVi, ngoaiSoDo };
}
