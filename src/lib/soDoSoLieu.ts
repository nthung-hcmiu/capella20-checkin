// So lieu di kem so do cho ngoi: so thiep va so nguoi da xac nhan cua tung nhom khach. Khong xep ghe cho tung khach.
// Quy tac xep khu:
// - Nhan su noi bo Capella Holdings (nhan theo ten cong ty): VIP ngoi X1 den X4, con lai khong xep cho.
// - Khach cua cac don vi: VIP ngoi chung khu ban xuong ca X5 den X12, khach thuong ngoi ban dai cua don vi minh.
import { prisma } from "./db";
import { locXem, type NguoiDung } from "./auth";
import { DAI_VENUE, TRANG_THAI } from "./constants";
import { laNoiBoCapella } from "./congTy";
import { chiaBaNhom } from "./kpi";
import { DON_VI_CO_KHU, NOI_BO, VIET_TAT, VIP_CHUNG, khuCuaNhom, type Khu } from "./soDo";

export interface SoKhu {
  vip: number;
  thuong: number;
}
interface SoLieu {
  thiep: SoKhu;
  xacNhan: SoKhu;
}
export interface DonViSoDo {
  ma: string;
  ten: string;
  vietTat: string;
  mau: string;
  banDai: Khu; // khu ban dai cua don vi, cho khach thuong
  // null: nguoi xem khong duoc xem so lieu cua don vi nay (BTC chi duoc xem mot so venue).
  // vip: khach VIP cua don vi, ngoi khu chung. thuong: khach thuong, ngoi ban dai cua don vi.
  soLieu: SoLieu | null;
}
export interface DuLieuSoDo {
  donVi: DonViSoDo[];
  khuVipChung: Khu;
  // Nhan su noi bo Capella Holdings. vip: co cho o khu rieng. thuong: khong xep cho.
  noiBo: { ma: string; ten: string; vietTat: string; mau: string; khuVip: Khu; soLieu: SoLieu | null };
  // Khach thuoc venue chua co khu tren so do (vd khach bo sung tai cua)
  ngoaiSoDo: { ten: string; thiep: number; xacNhan: number }[];
}

const rong = (): SoLieu => ({ thiep: { vip: 0, thuong: 0 }, xacNhan: { vip: 0, thuong: 0 } });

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

  const noiBo = rong();
  const theoVenue = new Map<string, SoLieu>();
  for (const g of guests) {
    const khu = g.isVip ? "vip" : "thuong";
    let r = noiBo;
    if (!laNoiBoCapella(g.congTy)) {
      r = theoVenue.get(g.venueId) || rong();
      theoVenue.set(g.venueId, r);
    }
    r.thiep[khu] += g.soNguoiMoi;
    r.xacNhan[khu] += chiaBaNhom(g).xacNhan;
  }

  // BTC chi duoc xem mot so venue thi khong thay so cua venue khac; nhan su noi bo nam o venue Holdings
  const xemHet = cheDo === "sales" || !u.phamViXem;
  const duocXem = (venueId: string) => xemHet || u.phamViXem!.includes(venueId);
  const holdings = venues.find((v) => v.code === "BOD");

  const donVi = DON_VI_CO_KHU.map((ma) => {
    const v = venues.find((x) => x.code === ma);
    const mau = DAI_VENUE.find((d) => d.code === ma);
    const ten = v?.ten || mau?.ten || ma;
    return {
      thuTu: mau?.thuTu ?? 99,
      d: {
        ma,
        // Venue Holdings gom ca khach lan nhan su noi bo: dong nay chi con khach
        ten: ma === "BOD" ? `${ten} (khách)` : ten,
        vietTat: VIET_TAT[ma] || ma,
        mau: v?.mauSac || mau?.mauSac || "#6b6255",
        banDai: khuCuaNhom(ma),
        soLieu: v && duocXem(v.id) ? theoVenue.get(v.id) || rong() : null,
      } satisfies DonViSoDo,
    };
  })
    .sort((a, b) => a.thuTu - b.thuTu)
    .map((x) => x.d);

  const ngoaiSoDo = venues
    .filter((v) => !DON_VI_CO_KHU.includes(v.code) && theoVenue.has(v.id))
    .map((v) => {
      const r = theoVenue.get(v.id)!;
      return { ten: v.ten, thiep: r.thiep.vip + r.thiep.thuong, xacNhan: r.xacNhan.vip + r.xacNhan.thuong };
    });

  return {
    donVi,
    khuVipChung: khuCuaNhom(VIP_CHUNG),
    noiBo: {
      ma: NOI_BO,
      ten: "Capella Holdings (nội bộ)",
      vietTat: VIET_TAT[NOI_BO],
      mau: "#1a1613",
      khuVip: khuCuaNhom(NOI_BO),
      soLieu: xemHet || (holdings && duocXem(holdings.id)) ? noiBo : null,
    },
    ngoaiSoDo,
  };
}
