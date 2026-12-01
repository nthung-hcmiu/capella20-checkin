import { yeuCauTrang } from "@/lib/auth";
import { taiSoDo } from "@/lib/soDoSoLieu";
import { SoDoChoNgoi } from "@/components/SoDoChoNgoi";

export const dynamic = "force-dynamic";

// So do chia khu cho ngoi theo don vi, kem so xac nhan cua tung don vi (theo pham vi xem cua BTC)
export default async function SoDoPage() {
  const u = await yeuCauTrang(["ADMIN"], "/admin/so-do");
  return <SoDoChoNgoi duLieu={await taiSoDo(u, "btc")} cheDo="btc" />;
}
