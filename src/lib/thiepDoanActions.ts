"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "./db";
import { LoiQuyen, batBuocQuanTri } from "./auth";
import { sinhMaBiMat } from "./codes";
import { TRANG_THAI } from "./constants";
import { NHOM_THIEP_DOAN } from "./thiepDoan";

// Thiep doan: thiep ghi ten mot to chuc (vd mot truong dai hoc), khong ghi ho ten va chuc danh tung nguoi.
// Moi thiep van la mot khach rieng trong he thong, co so thu tu va ma QR rieng, nen check in tung nguoi nhu binh thuong.
// Chi Quan tri phat hanh duoc.

export interface ThiepDoanMoi {
  ma: string;
  so: number;
}

export async function phatHanhThiepDoan(input: {
  ten: string;
  soLuong: number;
  venueId: string;
  salesOwner: string;
  xacNhan: boolean;
}): Promise<{ ok: boolean; thongBao: string; ds?: ThiepDoanMoi[] }> {
  let u;
  try {
    u = await batBuocQuanTri();
  } catch (e) {
    if (e instanceof LoiQuyen) return { ok: false, thongBao: "Chỉ Quản trị phát hành được thiệp đoàn" };
    throw e;
  }
  const ten = input.ten.trim().replace(/\s+/g, " ");
  const salesOwner = input.salesOwner.trim();
  const n = Math.floor(Number(input.soLuong));
  if (ten.length < 2 || ten.length > 80) return { ok: false, thongBao: "Tên ghi trên thiệp cần từ 2 đến 80 ký tự" };
  if (!Number.isFinite(n) || n < 1 || n > 100) return { ok: false, thongBao: "Số thiệp mỗi lần phát hành từ 1 đến 100" };
  if (!salesOwner) return { ok: false, thongBao: "Chọn người phụ trách đoàn" };
  const venue = await prisma.venue.findUnique({ where: { id: input.venueId } });
  if (!venue) return { ok: false, thongBao: "Chọn đơn vị mời đoàn" };

  // So thu tu: lay cac so con trong trong dai cua don vi
  const daDung = new Set(
    (await prisma.guest.findMany({ where: { soThuTu: { gte: venue.rangeStart, lte: venue.rangeEnd } }, select: { soThuTu: true } })).map((g) => g.soThuTu)
  );
  const dsSo: number[] = [];
  for (let s = venue.rangeStart; s <= venue.rangeEnd && dsSo.length < n; s++) if (!daDung.has(s)) dsSo.push(s);
  if (dsSo.length < n) return { ok: false, thongBao: `Dải số ${venue.rangeStart} đến ${venue.rangeEnd} của ${venue.ten} chỉ còn ${dsSo.length} số trống` };

  // Ma bi mat: sinh du so luong, khong trung nhau va khong trung ma da co
  const dsMa = new Set<string>();
  for (let lan = 0; dsMa.size < n && lan < 20; lan++) {
    while (dsMa.size < n) dsMa.add(sinhMaBiMat(8));
    const trung = await prisma.guest.findMany({ where: { maBiMat: { in: [...dsMa] } }, select: { maBiMat: true } });
    trung.forEach((t) => dsMa.delete(t.maBiMat));
  }
  if (dsMa.size < n) return { ok: false, thongBao: "Không sinh được mã thiệp, hãy thử lại" };
  const ma = [...dsMa];

  const luc = new Date();
  try {
    await prisma.guest.createMany({
      data: dsSo.map((so, i) => ({
        soThuTu: so,
        maBiMat: ma[i],
        hoTen: ten,
        // Cong ty trung ten doan de ca doan tinh la mot cong ty; tren thiep chi in ten mot lan
        congTy: ten,
        nhomKhachMoi: NHOM_THIEP_DOAN,
        venueId: venue.id,
        soNguoiMoi: 1,
        trangThai: input.xacNhan ? TRANG_THAI.THAM_DU : TRANG_THAI.DA_PHAT_HANH,
        soNguoiXacNhan: input.xacNhan ? 1 : null,
        xacNhanLuc: input.xacNhan ? luc : null,
        xacNhanBoi: input.xacNhan ? u.hoTen : null,
        phatHanhLuc: luc,
        salesOwner,
        ghiChu: `Thiệp đoàn ${i + 1}/${n}, không ghi tên từng người. Phát hành bởi ${u.hoTen}`,
      })),
    });
  } catch {
    return { ok: false, thongBao: "Có số thứ tự vừa bị dùng bởi thao tác khác. Hãy bấm phát hành lại." };
  }
  revalidatePath("/admin", "layout");
  return {
    ok: true,
    thongBao: `Đã phát hành ${n} thiệp "${ten}", số thứ tự ${dsSo[0]} đến ${dsSo[n - 1]}${dsSo[n - 1] - dsSo[0] + 1 === n ? "" : " (không liền nhau)"}`,
    ds: dsSo.map((so, i) => ({ ma: ma[i], so })),
  };
}
