import { NextResponse } from "next/server";
import { yeuCauQuyen } from "@/lib/auth";
import { tinhBangDieuKhien } from "@/lib/bangDieuKhien";
import { taoBaoCaoPdf, thoiGianXuat } from "@/lib/baoCaoPdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

// Xuat toan bo bao cao cua trang Bang dieu khien thanh file PDF.
// Ai xem duoc Bang dieu khien (Quan tri va BTC) thi xuat duoc; BTC duoc giao venue chi ra so lieu cac venue do, giong tren trang.
export async function GET() {
  const u = await yeuCauQuyen(["ADMIN"]);
  if (!u) return NextResponse.json({ loi: "Chỉ tài khoản xem được Bảng điều khiển mới xuất được báo cáo" }, { status: 401 });
  const luc = new Date();
  const d = await tinhBangDieuKhien(u);
  const pdf = await taoBaoCaoPdf(d, {
    nguoiXuat: `${u.hoTen} (${u.quanTri ? "Quản trị" : "BTC"})`,
    phamVi: u.phamViXem ? d.venues.map((v) => v.ten).join(", ") || "Chưa được giao venue" : "Toàn bộ sự kiện",
    luc,
  });
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="capella20-bao-cao-${thoiGianXuat(luc).tenFile}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
