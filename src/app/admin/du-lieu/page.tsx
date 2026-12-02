import { prisma } from "@/lib/db";
import { yeuCauTrangQuanTri } from "@/lib/auth";
import { DataTools } from "@/components/DataTools";
import { TRANG_THAI } from "@/lib/constants";
import { ThiepDoan, type DoanDaCo } from "@/components/ThiepDoan";
import { NHOM_THIEP_DOAN } from "@/lib/thiepDoan";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function DuLieuPage() {
  const u = await yeuCauTrangQuanTri("/admin/du-lieu");
  const [soKhach, soCheckin, soThamDu, namTruoc] = await Promise.all([
    prisma.guest.count(),
    prisma.checkinLog.count({ where: { ketQua: "THANH_CONG" } }),
    prisma.guest.count({ where: { trangThai: TRANG_THAI.THAM_DU } }),
    prisma.khachNamTruoc.groupBy({ by: ["nam"], where: { laDiKem: false }, _count: { _all: true }, orderBy: { nam: "desc" } }),
  ]);
  const daDen = await prisma.khachNamTruoc.groupBy({ by: ["nam"], where: { soDen: { gt: 0 }, laDiKem: false }, _count: { _all: true } });
  const namDaTai = namTruoc.map((n) => ({
    nam: n.nam,
    soKhach: n._count._all,
    soDen: daDen.find((d) => d.nam === n.nam)?._count._all || 0,
  }));
  // Don vi (venue) de xuat rieng tung don vi
  const [dsVenue, demVenue] = await Promise.all([
    prisma.venue.findMany({ orderBy: { thuTu: "asc" }, select: { id: true, ten: true } }),
    prisma.guest.groupBy({ by: ["venueId"], _count: { _all: true } }),
  ]);
  const venues = dsVenue
    .map((v) => ({ id: v.id, ten: v.ten, soKhach: demVenue.find((d) => d.venueId === v.id)?._count._all || 0 }))
    .filter((v) => v.soKhach > 0);
  // Thiep doan: nguoi phu trach chon trong cac tai khoan sales va BTC; cac doan da phat hanh de tai lai file zip
  const [taiKhoan, khachDoan] = await Promise.all([
    prisma.staffUser.findMany({ where: { vaiTro: { in: ["SALES", "ADMIN"] } }, select: { hoTen: true }, orderBy: { hoTen: "asc" } }),
    prisma.guest.findMany({
      where: { nhomKhachMoi: NHOM_THIEP_DOAN, trangThai: { not: TRANG_THAI.DA_HUY } },
      select: { hoTen: true, maBiMat: true, soThuTu: true, venue: { select: { ten: true } } },
      orderBy: { soThuTu: "asc" },
    }),
  ]);
  const doan: DoanDaCo[] = [];
  for (const g of khachDoan) {
    let d = doan.find((x) => x.ten === g.hoTen && x.donVi === g.venue.ten);
    if (!d) doan.push((d = { ten: g.hoTen, donVi: g.venue.ten, ds: [] }));
    d.ds.push({ ma: g.maBiMat, so: g.soThuTu });
  }
  return (
    <div className="space-y-5">
      <DataTools soKhach={soKhach} soCheckin={soCheckin} soThamDu={soThamDu} namDaTai={namDaTai} venues={venues} />
      <ThiepDoan venues={dsVenue} nguoiPhuTrach={[...new Set(taiKhoan.map((t) => t.hoTen))]} macDinh={u.hoTen} doan={doan} />
    </div>
  );
}
