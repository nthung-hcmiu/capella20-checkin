"use client";

import { useState, useTransition } from "react";
import { phatHanhThiepDoan, type ThiepDoanMoi } from "@/lib/thiepDoanActions";
import { taoZip } from "@/lib/zip";
import { boDau } from "@/lib/format";

// Thiep doan: phat hanh mot loat thiep ghi ten mot to chuc (khong ghi ho ten, chuc danh tung nguoi), moi thiep mot ma QR rieng,
// roi tai ca loat ve thanh mot file zip hinh. Chi Quan tri dung duoc.

export interface DoanDaCo {
  ten: string;
  donVi: string;
  ds: ThiepDoanMoi[];
}

export function ThiepDoan({ venues, nguoiPhuTrach, macDinh, doan }: { venues: { id: string; ten: string }[]; nguoiPhuTrach: string[]; macDinh: string; doan: DoanDaCo[] }) {
  const [pending, start] = useTransition();
  const [kq, setKq] = useState<{ ok: boolean; thongBao: string } | null>(null);
  const [tienDo, setTienDo] = useState<{ ten: string; xong: number; tong: number } | null>(null);
  const [xacNhan, setXacNhan] = useState(true);
  const [chac, setChac] = useState(false);

  // Tai tung hinh thiep roi dong thanh mot file zip tren trinh duyet
  const taiZip = async (ten: string, ds: ThiepDoanMoi[]) => {
    if (tienDo) return;
    setTienDo({ ten, xong: 0, tong: ds.length });
    try {
      const files: { ten: string; duLieu: Uint8Array }[] = new Array(ds.length);
      let tiep = 0;
      let xong = 0;
      const mot = async () => {
        while (tiep < ds.length) {
          const i = tiep++;
          let r: Response | null = null;
          for (let lan = 0; lan < 3 && !r?.ok; lan++) r = await fetch(`/api/thiep-anh/${ds[i].ma}?tai=1`, { cache: "no-store" });
          if (!r?.ok) throw new Error(`Không tải được thiệp số ${ds[i].so}`);
          files[i] = { ten: `thiep-${ds[i].so}.jpg`, duLieu: new Uint8Array(await r.arrayBuffer()) };
          setTienDo({ ten, xong: ++xong, tong: ds.length });
        }
      };
      await Promise.all([mot(), mot(), mot()]);
      const url = URL.createObjectURL(taoZip(files));
      const a = document.createElement("a");
      a.href = url;
      a.download = `thiep-doan-${boDau(ten).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${ds.length}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e: any) {
      setKq({ ok: false, thongBao: `${e?.message || "Không tạo được file zip"}. Bấm Tải zip để thử lại.` });
    } finally {
      setTienDo(null);
    }
  };

  const gui = (fd: FormData) =>
    start(async () => {
      const ten = String(fd.get("ten") || "");
      const r = await phatHanhThiepDoan({
        ten,
        soLuong: Number(fd.get("soLuong")),
        venueId: String(fd.get("venueId") || ""),
        salesOwner: String(fd.get("salesOwner") || ""),
        xacNhan,
      });
      setKq(r);
      setChac(false);
      if (r.ok && r.ds) await taiZip(ten.trim(), r.ds);
    });

  return (
    <div className="card p-6" data-thiep-doan>
      <h2 className="font-display text-lg text-ink">Thiệp đoàn</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Phát hành một loạt thiệp ghi tên một tổ chức, không ghi họ tên và chức danh từng người. Mỗi thiệp có số thứ tự và mã QR riêng, check in từng
        người như thiệp thường. Thiệp được duyệt ngay và tính vào số thiệp của đơn vị mời.
      </p>

      {kq && <div className={`mt-4 rounded-xl px-4 py-3 text-sm ${kq.ok ? "bg-sage/10 text-sage" : "bg-wine/10 text-wine"}`}>{kq.thongBao}</div>}
      {tienDo && (
        <div className="mt-4 rounded-xl bg-ivory px-4 py-3 text-sm text-ink" data-tien-do>
          Đang tạo file zip "{tienDo.ten}": {tienDo.xong} / {tienDo.tong} thiệp. Giữ trang này mở cho đến khi file tải về.
        </div>
      )}

      <form action={gui} className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <label className="label">Tên ghi trên thiệp</label>
          <input name="ten" className="input" placeholder="Trường Đại Học Văn Lang" maxLength={80} required />
        </div>
        <div>
          <label className="label">Số thiệp</label>
          <input name="soLuong" type="number" min={1} max={100} defaultValue={40} className="input" required />
        </div>
        <div>
          <label className="label">Đơn vị mời</label>
          <select name="venueId" className="input" required defaultValue="">
            <option value="" disabled>
              Chọn đơn vị
            </option>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.ten}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Người phụ trách đoàn</label>
          <select name="salesOwner" className="input" required defaultValue={macDinh}>
            {nguoiPhuTrach.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
          <input type="checkbox" checked={xacNhan} onChange={(e) => setXacNhan(e.target.checked)} />
          Tính là đã xác nhận tham dự
        </label>
        <div className="flex flex-wrap items-center gap-3 lg:col-span-2">
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={chac} onChange={(e) => setChac(e.target.checked)} />
            Tôi đã kiểm tra tên, số thiệp và đơn vị
          </label>
          <button className="btn-brand" disabled={!chac || pending || !!tienDo}>
            {pending ? "Đang phát hành..." : "Phát hành và tải zip"}
          </button>
        </div>
      </form>

      {doan.length > 0 && (
        <div className="mt-5 border-t border-ivory-deep pt-4">
          <div className="text-xs font-medium uppercase tracking-wider text-ink-muted">Thiệp đoàn đã phát hành</div>
          {doan.map((d) => (
            <div key={`${d.ten}|${d.donVi}`} className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-ink">
                {d.ten} <span className="text-ink-muted">· {d.donVi} · {d.ds.length} thiệp · số {d.ds[0].so} đến {d.ds[d.ds.length - 1].so}</span>
              </span>
              <button type="button" className="btn-ghost btn-sm" disabled={!!tienDo} onClick={() => taiZip(d.ten, d.ds)}>
                Tải zip
              </button>
            </div>
          ))}
          <p className="mt-2 text-xs text-ink-muted">Muốn hủy bớt thiệp đoàn: vào Danh sách khách, tìm theo tên đoàn rồi hủy như thiệp thường.</p>
        </div>
      )}
    </div>
  );
}
