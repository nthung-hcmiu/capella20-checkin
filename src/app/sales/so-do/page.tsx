import { yeuCauTrang } from "@/lib/auth";
import { taiSoDo } from "@/lib/soDoSoLieu";
import { SoDoChoNgoi } from "@/components/SoDoChoNgoi";

export const dynamic = "force-dynamic";

// So do chia khu cho ngoi cho sales: thay khu cua moi don vi, so lieu chi gom khach do chinh minh phu trach
export default async function SalesSoDoPage() {
  const u = await yeuCauTrang(["SALES", "ADMIN"], "/sales/so-do");
  const duLieu = await taiSoDo(u, "sales");
  // To sang san don vi cua sales: tat ca khach cua nguoi nay nam o dung mot don vi
  const coKhach = duLieu.donVi.filter((d) => d.soLieu && d.soLieu.thiep.vip + d.soLieu.thiep.thuong > 0);
  return <SoDoChoNgoi duLieu={duLieu} cheDo="sales" chonSan={coKhach.length === 1 ? coKhach[0].ma : null} />;
}
