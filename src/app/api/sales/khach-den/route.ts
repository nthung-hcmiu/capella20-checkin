import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { yeuCauQuyen } from "@/lib/auth";
import { KET_QUA_CHECKIN } from "@/lib/constants";
import { moTaDiCung, tenGoi } from "@/lib/khach";

export const dynamic = "force-dynamic";

// Bao cho sales biet khach cua minh vua check in, de ra quay don.
// App cua sales goi dinh ky, kem moc thoi gian cua luot gan nhat da xem: chi tra ve cac luot check in thanh cong sau moc do,
// va chi cua khach do chinh nguoi goi phu trach. Luot da bi Quan tri bo check in khong con tinh.
const TOI_DA = 30;

export async function GET(req: NextRequest) {
  const u = await yeuCauQuyen(["SALES", "ADMIN"]);
  if (!u) return NextResponse.json({ loi: "Phiên đăng nhập đã hết" }, { status: 401 });

  const luc = new Date();
  // Chua co moc (lan dau mo tren may nay): lay cac luot trong 12 gio gan day, du cho ca buoi su kien
  const tuRaw = Number(req.nextUrl.searchParams.get("tu"));
  const sauCung = luc.getTime() - 12 * 3600 * 1000;
  const tu = new Date(Number.isFinite(tuRaw) && tuRaw > sauCung ? Math.min(tuRaw, luc.getTime()) : sauCung);

  const logs = await prisma.checkinLog.findMany({
    where: { ketQua: KET_QUA_CHECKIN.THANH_CONG, thoiGian: { gt: tu }, guest: { salesOwner: u.hoTen } },
    orderBy: { thoiGian: "asc" },
    take: TOI_DA,
    select: {
      id: true, lan: true, thoiGian: true,
      guest: {
        select: {
          soThuTu: true, hoTen: true, danhXung: true, chucVu: true, congTy: true, isVip: true,
          soNguoiMoi: true, soNguoiDen: true, khachDiCung: true, venue: { select: { ten: true } },
        },
      },
    },
  });

  return NextResponse.json({
    luc: luc.getTime(),
    den: logs.map((l) => ({
      id: l.id,
      luc: l.thoiGian.getTime(),
      lan: l.lan,
      soThuTu: l.guest.soThuTu,
      ten: tenGoi(l.guest),
      chucVu: l.guest.chucVu,
      congTy: l.guest.congTy,
      vip: l.guest.isVip,
      donVi: l.guest.venue?.ten || "",
      soNguoiMoi: l.guest.soNguoiMoi,
      soNguoiDen: l.guest.soNguoiDen,
      diCung: moTaDiCung(l.guest.khachDiCung),
    })),
  });
}
