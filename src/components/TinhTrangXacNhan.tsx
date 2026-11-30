import type { TinhTrangXacNhan as SoLieu } from "@/lib/kpi";

// Bieu do tinh trang xac nhan, dem theo nguoi. Ba nhom cong lai dung bang tong so thiep,
// va trung voi cac cot Xac nhan, Khong du, Chua xac nhan cua bang Theo venue.
export function TinhTrangXacNhan({ t, gon }: { t: SoLieu; gon?: boolean }) {
  const so = (n: number) => n.toLocaleString("vi-VN");
  const cacBuoc = (
    [
      ["nháp", t.chua.nhap],
      ["chờ duyệt", t.chua.choDuyet],
      ["đã duyệt, chưa gửi thiệp", t.chua.chuaGui],
      ["đã gửi, chờ trả lời", t.chua.choTraLoi],
    ] as const
  ).filter(([, n]) => n > 0);
  const nhom = [
    { nhan: "Xác nhận tham dự", so: t.xacNhan, mau: "#3d6b36", phu: t.checkin > 0 ? `trong đó đã check in ${so(t.checkin)}` : "" },
    { nhan: "Không dự", so: t.khongDu, mau: "#8a4a4a", phu: "" },
    { nhan: "Chưa xác nhận", so: t.chuaXacNhan, mau: "#3a5a6b", phu: cacBuoc.map(([nhan, n]) => `${so(n)} ${nhan}`).join(" · ") },
  ];
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg text-ink">Tình trạng xác nhận</h2>
        <span className="text-right text-xs text-ink-muted">
          {so(t.tong)} thiệp{t.daHuy > 0 ? `, không tính ${so(t.daHuy)} thiệp đã hủy` : ""}
        </span>
      </div>
      <div className={`mt-4 ${gon ? "space-y-2.5" : "space-y-3"}`}>
        {nhom.map((n) => (
          <div key={n.nhan}>
            <div className="flex items-center gap-3">
              <div className="w-32 shrink-0 text-xs text-ink-soft">{n.nhan}</div>
              <div className={`${gon ? "h-4" : "h-5"} flex-1 overflow-hidden rounded-full bg-ivory-deep`}>
                <div className="h-full rounded-full" style={{ width: `${t.tong ? (n.so / t.tong) * 100 : 0}%`, backgroundColor: n.mau }} />
              </div>
              <div className="w-12 shrink-0 text-right text-sm font-medium text-ink">{so(n.so)}</div>
            </div>
            {n.phu && <div className="pl-[8.75rem] pt-0.5 text-[11px] text-ink-muted">{n.phu}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
