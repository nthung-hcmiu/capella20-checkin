"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { StatusBadge } from "./StatusBadge";
import { ChipLichSu } from "./ChipLichSu";
import { HopChon, HopChonTatCa, ThanhHangLoat } from "./ThanhHangLoat";
import type { LichSu } from "@/lib/lichSu";
import { canThiepGiay, moTaChoSales, moTaKhachTrung, moTaTrung, type CongTySales, type KhachTrung } from "@/lib/congTy";
import { FormKhach, OThongTin, SoNguoiDiCung, docDiCungForm, docThem } from "./FormKhach";
import { che4SoCuoi, boDau, dinhDangGio, hienTien } from "@/lib/format";
import { taoKhach, danhDauDaMoi, datThiepGiay, xacNhanKhach, guiDuyet, xoaNhap } from "@/lib/actions";
import { DANH_XUNG, LINH_VUC, NHAN_TRUONG, PHAN_LOAI_KHACH, docDiCung, moTaDiCung, soThiep, tenGoi, thieuThongTinMoi, type ThongTinThem } from "@/lib/khach";
import { CHUA_PHAT_HANH, DA_PHAT_HANH_VE, DUOC_XAC_NHAN, NHAN_CANH_BAO, TRANG_THAI } from "@/lib/constants";

export interface SalesGuest {
  id: string;
  soThuTu: number;
  maBiMat: string;
  hoTen: string;
  sdt: string | null;
  danhXung: string | null;
  chucVu: string | null;
  congTy: string | null;
  daGuiThiepGiay: boolean;
  venueId: string;
  venueTen: string;
  venueMau: string;
  soNguoiMoi: number;
  khachDiCung: string | null;
  soNguoiXacNhan: number | null;
  traLoiKhach: string | null; // khach tu tra loi tren trang thiep
  soNguoiDen: number | null;
  trangThai: string;
  isVip: boolean;
  ghiChu: string | null;
  lyDoChoDuyet: string | null;
  phatHanhLuc: string | null;
  xacNhanLuc: string | null;
  checkinLuc: string | null;
  them: ThongTinThem;
  lichSu: LichSu | null;
  congTyKhac: CongTySales | null;
  trung: KhachTrung[];
  toi: string; // ho ten sales dang xem
}
export interface SalesVenue {
  id: string;
  ten: string;
  quota: number;
  dangDung: number;
}

const thieuCua = (g: SalesGuest) =>
  thieuThongTinMoi({ sdt: g.sdt, diaChi: g.them.diaChi, chucVu: g.chucVu, soNguoiMoi: g.soNguoiMoi, khachDiCung: g.khachDiCung, linhVuc: g.them.linhVuc ?? null, congTy: g.congTy });

const NHOM = [
  { key: "tatCa", nhan: "Tất cả", tt: null as string[] | null },
  { key: "nhap", nhan: "Nháp", tt: [TRANG_THAI.NHAP] as string[] },
  { key: "choDuyet", nhan: "Chờ duyệt", tt: [TRANG_THAI.CHO_DUYET] as string[] },
  // Moi thiep da duoc BTC duyet, du da gui cho khach hay chua, da xac nhan hay chua
  { key: "daPhatHanh", nhan: "Đã phát hành thiệp", tt: DA_PHAT_HANH_VE },
  { key: "canGui", nhan: "Cần gửi thiệp", tt: [TRANG_THAI.DA_PHAT_HANH] as string[] },
  { key: "choXN", nhan: "Chờ xác nhận", tt: [TRANG_THAI.DA_MOI] as string[] },
  { key: "daXN", nhan: "Đã xác nhận", tt: [TRANG_THAI.THAM_DU, TRANG_THAI.KHONG_THAM_DU, TRANG_THAI.DA_CHECKIN, TRANG_THAI.VANG_MAT] as string[] },
];

// Khach trung voi khach cua sales khac / trung trong danh sach cua chinh minh
// Tinh ca truong hop cong ty dang duoc sales khac cung moi (khach khac nguoi nhung cung cong ty)
const trungSalesKhac = (g: SalesGuest) => g.trung.some((x) => x.salesOwner !== g.toi) || (g.congTyKhac?.salesKhac ?? 0) > 0;
const coTrung = (g: SalesGuest) => g.trung.length > 0 || trungSalesKhac(g);
const trungCuaToi = (g: SalesGuest) => g.trung.some((x) => x.salesOwner === g.toi);
type LocTrung = "" | "khac" | "toi";

export function SalesPortal({
  guests,
  venues,
  venuesSua,
  nhomDau,
}: {
  guests: SalesGuest[];
  venues: SalesVenue[];
  venuesSua: { id: string; ten: string }[];
  nhomDau?: string;
}) {
  const [q, setQ] = useState("");
  const [nhom, setNhom] = useState(NHOM.some((n) => n.key === nhomDau) ? nhomDau! : "tatCa");
  const [trung, setTrung] = useState<LocTrung>("");
  const ds = useMemo(() => {
    const s = boDau(q);
    const tt = NHOM.find((n) => n.key === nhom)?.tt;
    return guests.filter(
      (g) =>
        (!tt || tt.includes(g.trangThai)) &&
        (!trung || (trung === "khac" ? trungSalesKhac(g) : trungCuaToi(g))) &&
        (!s ||
          boDau(g.hoTen).includes(s) ||
          // Ten khach di kem nam trong khachDiCung; so cua khach di kem co duoi (1004-2) thi tim theo so cua thiep
          boDau(moTaDiCung(g.khachDiCung)).includes(s) ||
          (/^\d{3,5}[-.]\d{1,2}$/.test(q.trim()) && String(g.soThuTu) === q.trim().split(/[-.]/)[0]) ||
          boDau(g.congTy || "").includes(s) ||
          (g.sdt || "").includes(q.trim()) ||
          String(g.soThuTu).includes(q.trim()))
    );
  }, [guests, q, nhom, trung]);
  const loc = { q, setQ, nhom, setNhom, trung, setTrung };

  return (
    <>
      <div className="lg:hidden">
        <DienThoai guests={guests} ds={ds} venues={venues} venuesSua={venuesSua} loc={loc} />
      </div>
      <div className="hidden lg:block">
        <MayTinh guests={guests} ds={ds} venues={venues} venuesSua={venuesSua} loc={loc} />
      </div>
    </>
  );
}

type Loc = { q: string; setQ: (s: string) => void; nhom: string; setNhom: (s: string) => void; trung: LocTrung; setTrung: (s: LocTrung) => void };
type ViewProps = { guests: SalesGuest[]; ds: SalesGuest[]; venues: SalesVenue[]; venuesSua: { id: string; ten: string }[]; loc: Loc };

function ChipNhom({ guests, loc }: { guests: SalesGuest[]; loc: Loc }) {
  return (
    <>
      {NHOM.map((n) => {
        const dem = n.tt ? guests.filter((g) => n.tt!.includes(g.trangThai)).length : guests.length;
        return (
          <button
            key={n.key}
            onClick={() => loc.setNhom(n.key)}
            className={`chip shrink-0 whitespace-nowrap px-3 py-1.5 ${loc.nhom === n.key ? "bg-ink text-ivory" : "bg-white text-ink-soft"}`}
          >
            {n.nhan} {dem}
          </button>
        );
      })}
    </>
  );
}

// Loc khach trung: bam de chi xem khach trung, bam lan nua de bo loc. Ket hop duoc voi nhom trang thai.
function ChipTrung({ guests, loc }: { guests: SalesGuest[]; loc: Loc }) {
  const ds: [LocTrung, string, number][] = [
    ["khac", "Trùng với sales khác", guests.filter(trungSalesKhac).length],
    ["toi", "Trùng trong danh sách của tôi", guests.filter(trungCuaToi).length],
  ];
  return (
    <>
      {ds
        .filter(([k, , so]) => k === "khac" || so > 0 || loc.trung === k)
        .map(([k, nhan, so]) => (
          <button
            key={k}
            onClick={() => loc.setTrung(loc.trung === k ? "" : k)}
            aria-pressed={loc.trung === k}
            className={`chip shrink-0 whitespace-nowrap border px-3 py-1.5 ${
              loc.trung === k ? "border-wine bg-wine text-white" : so > 0 ? "border-wine/40 bg-wine/10 text-wine" : "border-transparent bg-white text-ink-muted"
            }`}
          >
            {nhan} {so}
          </button>
        ))}
    </>
  );
}

// ===== Dien thoai: the khach =====
function DienThoai({ guests, ds, venues, venuesSua, loc }: ViewProps) {
  const [tab, setTab] = useState<"cua-toi" | "them">("cua-toi");
  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-ivory-deep p-1">
        {([
          ["cua-toi", `Khách của tôi (${guests.length})`],
          ["them", "Thêm khách"],
        ] as ["cua-toi" | "them", string][]).map(([t, nhan]) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg py-2 text-xs font-medium transition ${tab === t ? "bg-white text-ink shadow-sm" : "text-ink-muted"}`}
          >
            {nhan}
          </button>
        ))}
      </div>
      {tab === "them" ? (
        <ThemKhach venues={venues} onXong={() => setTab("cua-toi")} />
      ) : guests.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-ink-muted">Chưa có khách nào. Chuyển qua tab Thêm khách, hoặc Nhập danh sách từ file Excel.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
            <ChipNhom guests={guests} loc={loc} />
          </div>
          {/* Hang rieng de khong bi khuat sau hang cuon ngang */}
          <div className="flex flex-wrap gap-1.5">
            <ChipTrung guests={guests} loc={loc} />
          </div>
          <div className="flex gap-2">
            <input className="input" placeholder="Tìm tên, công ty hoặc SĐT..." value={loc.q} onChange={(e) => loc.setQ(e.target.value)} />
          </div>
          <GuiDuyetLoat ids={guests.filter((g) => g.trangThai === TRANG_THAI.NHAP).map((g) => g.id)} />
          {ds.length === 0 && <p className="py-6 text-center text-sm text-ink-muted">Không có khách trong nhóm này.</p>}
          {ds.map((g) => (
            <div key={g.id} className={`card p-4 ${coTrung(g) ? "border-2 border-wine/50 bg-wine/5" : ""}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-ink-muted">{g.soThuTu}</span>
                    <span className="font-medium text-ink">{tenGoi(g)}</span>
                    {coTrung(g) && <span className="chip bg-wine text-white">{g.trung.length ? "Trùng" : "Trùng công ty"}</span>}
                    <ChipLichSu ls={g.lichSu} />
                    {g.isVip && <span className="chip bg-brand/15 text-brand-deep">VIP</span>}
                  </div>
                  {(g.chucVu || g.congTy) && <div className="mt-0.5 text-xs text-ink-soft">{[g.chucVu, g.congTy].filter(Boolean).join(" · ")}</div>}
                  <div className="mt-0.5 text-xs text-ink-muted">
                    {che4SoCuoi(g.sdt)} · {g.venueTen} · mời {g.soNguoiMoi}
                    {g.trangThai === TRANG_THAI.THAM_DU && g.soNguoiXacNhan != null ? ` · tham dự ${g.soNguoiXacNhan}` : ""}
                    {g.them.doanhThuDuKien ? ` · ${hienTien(g.them.doanhThuDuKien)}` : ""}
                  </div>
                  {g.khachDiCung && <div className="mt-0.5 text-xs text-ink-soft">Cùng: {moTaDiCung(g.khachDiCung)}</div>}
                  {g.traLoiKhach && <div className="mt-0.5 text-xs text-sage">Khách tự trả lời trên thiệp: {g.traLoiKhach}</div>}
                  {g.congTyKhac && (
                    <div className={`mt-0.5 text-xs ${g.congTyKhac.salesKhac ? "font-medium text-wine" : "text-ink-muted"}`}>
                      Cùng công ty: +{g.congTyKhac.cuaToi + g.congTyKhac.salesKhac} khách{g.congTyKhac.salesKhac ? `, ${g.congTyKhac.salesKhac} của sales ${g.congTyKhac.tenSalesKhac.join(", ")}` : ""}
                    </div>
                  )}
                  <DongTrung g={g} />
                  {CHUA_PHAT_HANH.includes(g.trangThai) && thieuCua(g) && <div className="mt-1 text-xs text-wine">{thieuCua(g)}</div>}
                </div>
                <StatusBadge trangThai={g.trangThai} />
              </div>
              <HanhDong g={g} venuesSua={venuesSua} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}

// ===== May tinh: bang khach, bam dong mo chi tiet =====
function MayTinh({ guests, ds, venues, venuesSua, loc }: ViewProps) {
  const [moThem, setMoThem] = useState(false);
  // Tick chon khach de thao tac hang loat; doi bo loc thi bo chon
  const [chon, setChon] = useState<Set<string>>(new Set());
  useEffect(() => setChon(new Set()), [loc.q, loc.nhom, loc.trung]);
  const doiChon = (id: string) =>
    setChon((s) => {
      const m = new Set(s);
      if (m.has(id)) m.delete(id);
      else m.add(id);
      return m;
    });
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-ink">Khách của tôi</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {ds.length.toLocaleString("vi-VN")} / {guests.length.toLocaleString("vi-VN")} dòng · {ds.reduce((t, g) => t + g.soNguoiMoi, 0).toLocaleString("vi-VN")} thiệp.
            Bấm vào dòng để xem chi tiết và thao tác.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/xuat?cuaToi=1" className="btn-ghost">
            Xuất danh sách
          </a>
          <Link href="/sales/nhap" className="btn-ghost">
            Nhập từ Excel
          </Link>
          <button className="btn-brand" onClick={() => setMoThem((v) => !v)}>
            {moThem ? "Đóng" : "+ Thêm khách"}
          </button>
        </div>
      </div>

      {moThem && <ThemKhach venues={venues} onXong={() => setMoThem(false)} rong />}

      <GuiDuyetLoat ids={guests.filter((g) => g.trangThai === TRANG_THAI.NHAP).map((g) => g.id)} />

      <div className="card flex flex-wrap items-center gap-2 p-4">
        <input
          className="input mr-2 min-w-[240px] max-w-xs flex-1"
          placeholder="Tìm tên, công ty, SĐT, số thứ tự..."
          value={loc.q}
          onChange={(e) => loc.setQ(e.target.value)}
        />
        <ChipNhom guests={guests} loc={loc} />
        <ChipTrung guests={guests} loc={loc} />
      </div>

      <ThanhHangLoat ids={[...chon]} soThuTu={guests.filter((g) => chon.has(g.id)).map((g) => g.soThuTu)} laSales onXong={() => setChon(new Set())} />

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-ink-muted">
              <th className="w-10 pl-4 pr-1 py-3">
                <HopChonTatCa tong={ds.length} daChon={chon.size} onDoi={(het) => setChon(het ? new Set(ds.map((g) => g.id)) : new Set())} />
              </th>
              <th className="px-4 py-3 font-medium">Số</th>
              <th className="px-3 py-3 font-medium">Khách</th>
              <th className="px-3 py-3 font-medium">Venue</th>
              <th className="px-3 py-3 text-right font-medium">Doanh thu dự kiến</th>
              <th className="px-3 py-3 text-center font-medium">Mời / XN</th>
              <th className="px-3 py-3 font-medium">Thiệp</th>
              <th className="px-4 py-3 font-medium">Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {ds.map((g) => (
              <DongMayTinh key={g.id} g={g} venuesSua={venuesSua} chon={chon.has(g.id)} onChon={() => doiChon(g.id)} />
            ))}
            {ds.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-sm text-ink-muted">
                  {guests.length === 0 ? "Chưa có khách nào. Bấm + Thêm khách hoặc Nhập từ Excel." : "Không có khách khớp bộ lọc."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DongMayTinh({
  g, venuesSua, chon, onChon,
}: { g: SalesGuest; venuesSua: { id: string; ten: string }[]; chon: boolean; onChon: () => void }) {
  const [mo, setMo] = useState(false);
  const canhBao = (g.lyDoChoDuyet || "").split(",").filter(Boolean);
  const daPhatHanh = !CHUA_PHAT_HANH.includes(g.trangThai);
  const daGuiOnline = daPhatHanh && g.trangThai !== TRANG_THAI.DA_PHAT_HANH;
  return (
    <>
      <tr
        className={`cursor-pointer border-t ${
          coTrung(g)
            ? `border-wine/30 ${chon ? "bg-wine/15" : "bg-wine/[0.07] hover:bg-wine/[0.12]"}`
            : `border-ivory-deep ${chon ? "bg-brand/5" : mo ? "bg-ivory/60" : "hover:bg-ivory/50"}`
        }`}
        onClick={() => setMo((v) => !v)}
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setMo((v) => !v); } }}
        aria-expanded={mo}
      >
        <HopChon chon={chon} onDoi={onChon} />
        <td className="px-4 py-3">
          <span className="font-mono text-ink">{g.soThuTu}</span>
          {g.isVip && <span className="ml-1.5 chip bg-brand/15 text-brand-deep">VIP</span>}
        </td>
        <td className="px-3 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-medium text-ink">{tenGoi(g)}</span>
            {coTrung(g) && <span className="chip bg-wine text-white">{g.trung.length ? "Trùng" : "Trùng công ty"}</span>}
            <ChipLichSu ls={g.lichSu} />
          </div>
          {(g.chucVu || g.congTy) && <div className="text-xs text-ink-soft">{[g.chucVu, g.congTy].filter(Boolean).join(" · ")}</div>}
          <div className="text-xs text-ink-muted">{che4SoCuoi(g.sdt)}</div>
          {g.khachDiCung && <div className="text-xs text-ink-soft">Cùng: {moTaDiCung(g.khachDiCung)}</div>}
          {g.traLoiKhach && <div className="text-xs text-sage">Khách tự trả lời trên thiệp: {g.traLoiKhach}</div>}
          <DongTrung g={g} />
          {g.congTyKhac && (
                    <div className={`text-xs ${g.congTyKhac.salesKhac ? "font-medium text-wine" : "text-ink-muted"}`}>
                      Cùng công ty: +{g.congTyKhac.cuaToi + g.congTyKhac.salesKhac} khách{g.congTyKhac.salesKhac ? `, ${g.congTyKhac.salesKhac} của sales ${g.congTyKhac.tenSalesKhac.join(", ")}` : ""}
                    </div>
                  )}
        </td>
        <td className="px-3 py-3">
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-soft">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: g.venueMau }} />
            {g.venueTen}
          </span>
        </td>
        <td className="whitespace-nowrap px-3 py-3 text-right text-xs text-ink-soft">{hienTien(g.them.doanhThuDuKien) || "-"}</td>
        <td className="px-3 py-3 text-center">
          <span className="text-ink">{g.soNguoiMoi}</span>
          <span className="text-ink-muted"> / {g.soNguoiXacNhan ?? "-"}</span>
        </td>
        <td className="px-3 py-3 text-xs">
          {daPhatHanh ? (
            <div className="space-y-0.5">
              <div className={daGuiOnline ? "text-sage" : "text-ink-muted"}>{daGuiOnline ? "✓" : "○"} Online</div>
              {canThiepGiay(g) ? (
                <div className={g.daGuiThiepGiay ? "text-sage" : "text-ink-muted"}>{g.daGuiThiepGiay ? "✓" : "○"} Giấy</div>
              ) : (
                <div className="text-ink-muted" title="Khách nội bộ Capella Holdings chỉ dùng thiệp online">Giấy: không cần</div>
              )}
            </div>
          ) : (
            <span className="text-ink-muted">-</span>
          )}
        </td>
        <td className="px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <StatusBadge trangThai={g.trangThai} />
            <span className={`text-ink-muted transition ${mo ? "rotate-180" : ""}`} aria-hidden>
              ▾
            </span>
          </div>
          {!daPhatHanh && canhBao.length > 0 && (
            <div className="mt-1 text-[11px] text-wine">{canhBao.map((c) => NHAN_CANH_BAO[c] || c).join(", ")}</div>
          )}
          {!daPhatHanh && thieuCua(g) && <div className="mt-1 text-[11px] text-wine">{thieuCua(g)}</div>}
        </td>
      </tr>
      {mo && (
        <tr className="border-t border-ivory-deep bg-ivory/40">
          <td colSpan={8} className="px-4 py-4">
            <ChiTiet g={g} />
            <div className="mt-2 max-w-3xl">
              <HanhDong g={g} venuesSua={venuesSua} />
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

// Khach trung: ghi ro trung voi khach nao, cua sales nao, de hai sales lien he nhau xu ly
function DongTrung({ g }: { g: SalesGuest }) {
  if (!g.trung.length) return null;
  return (
    <div className="mt-0.5 space-y-0.5 text-xs font-medium text-wine">
      {g.trung.slice(0, 3).map((x) => (
        <div key={x.id}>{moTaKhachTrung(x, g.toi)}</div>
      ))}
      {g.trung.length > 3 && <div>và {g.trung.length - 3} khách trùng khác, bấm vào dòng để xem</div>}
    </div>
  );
}

function ChiTiet({ g }: { g: SalesGuest }) {
  const gio = (d: string | null) => (d ? dinhDangGio(d) : null);
  const o: [string, React.ReactNode][] = [
    ["Số điện thoại", g.sdt],
    [NHAN_TRUONG.diaChi, g.them.diaChi],
    [NHAN_TRUONG.maCorp, g.them.maCorp],
    [NHAN_TRUONG.linhVuc, g.them.linhVuc],
    [NHAN_TRUONG.nguonKhach, g.them.nguonKhach],
    ["Khách đi cùng", moTaDiCung(g.khachDiCung) || null],
    [CHUA_PHAT_HANH.includes(g.trangThai) ? "Phát hành lần trước" : "Phát hành thiệp", gio(g.phatHanhLuc)],
    ["Xác nhận lúc", gio(g.xacNhanLuc)],
    ["Check in", g.checkinLuc ? `${gio(g.checkinLuc)}${g.soNguoiDen ? `, ${g.soNguoiDen} người` : ""}` : null],
    ["Năm trước", g.lichSu?.chiTiet ?? null],
    ["Khách trùng", moTaTrung(g.trung, g.toi)],
    ["Cùng công ty", moTaChoSales(g.congTyKhac)],
    ["Ghi chú", g.ghiChu],
  ];
  return (
    <dl className="grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2 lg:grid-cols-4">
      {o.map(([nhan, gt]) => (
        <div key={nhan} className="min-w-0">
          <dt className="text-[11px] uppercase tracking-wider text-ink-muted">{nhan}</dt>
          <dd className="break-words text-ink">{gt === null || gt === undefined || gt === "" ? <span className="text-ink-muted">-</span> : gt}</dd>
        </div>
      ))}
    </dl>
  );
}

// Gui duyet ca loat moi khach nhap
function GuiDuyetLoat({ ids }: { ids: string[] }) {
  const [pending, start] = useTransition();
  const [tb, setTb] = useState<string | null>(null);
  if (ids.length === 0) return tb ? <p className="rounded-xl bg-sage/10 px-4 py-2.5 text-sm text-sage">{tb}</p> : null;
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-brand/30 bg-white px-4 py-3">
      <span className="text-sm text-ink-soft">{ids.length} khách đang ở trạng thái Nháp</span>
      <button
        className="btn-brand btn-sm shrink-0"
        disabled={pending}
        onClick={() => start(async () => setTb((await guiDuyet(ids)).thongBao))}
      >
        {pending ? "Đang gửi..." : "Gửi duyệt tất cả"}
      </button>
    </div>
  );
}

// Cac thao tac tren mot khach, dung chung cho the (dien thoai) va dong mo rong (may tinh)
function HanhDong({ g, venuesSua }: { g: SalesGuest; venuesSua: { id: string; ten: string }[] }) {
  const [pending, start] = useTransition();
  // Khach di kem da co ten: moi nguoi mot thiep rieng (file hinh) va ma QR rieng
  const dsDiKem = docDiCung(g.khachDiCung)
    .slice(0, Math.max(0, g.soNguoiMoi - 1))
    .map((x, i) => ({ ...x, k: i + 2 }))
    .filter((x) => x.hoTen.trim());
  const [moXN, setMoXN] = useState(false);
  const [sua, setSua] = useState(false);
  const [so, setSo] = useState(g.soNguoiXacNhan || g.soNguoiMoi);
  const [tb, setTb] = useState<string | null>(null);
  const [xoa, setXoa] = useState(false);
  const daPhatHanh = !CHUA_PHAT_HANH.includes(g.trangThai);
  const duocXN = DUOC_XAC_NHAN.includes(g.trangThai);
  const daGuiOnline = daPhatHanh && g.trangThai !== TRANG_THAI.DA_PHAT_HANH;
  // Ve da duyet thi sales khong tu sua: bao quan ly tra ve nhap

  const xn = (kq: "THAM_DU" | "KHONG_THAM_DU" | "DA_MOI") =>
    start(async () => {
      const r = await xacNhanKhach(g.id, kq, so);
      setTb(r.thongBao);
      if (r.ok) setMoXN(false);
    });

  const nutSua = (
    <button className={sua ? "btn-ink btn-sm" : "btn-ghost btn-sm"} onClick={() => setSua((v) => !v)}>
      {sua ? "Đóng sửa" : "Sửa thông tin"}
    </button>
  );
  const formSua = sua && (
    <FormKhach
      g={{ ...g, venueId: g.venueId, salesOwner: "", them: g.them }}
      venues={venuesSua}
      laSales
      onXong={() => setSua(false)}
    />
  );

  if (g.trangThai === TRANG_THAI.NHAP) {
    return (
      <div className="mt-3 border-t border-ivory-deep pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn-brand btn-sm" disabled={pending} onClick={() => start(async () => setTb((await guiDuyet([g.id])).thongBao))}>
            Gửi duyệt
          </button>
          {nutSua}
          {g.phatHanhLuc ? null : xoa ? (
            <button
              className="rounded-full bg-wine px-3.5 py-1.5 text-xs text-white"
              disabled={pending}
              onClick={() => start(async () => setTb((await xoaNhap(g.id)).thongBao))}
            >
              Bấm lần nữa để xóa
            </button>
          ) : (
            <button className="rounded-full border border-wine/30 px-3.5 py-1.5 text-xs text-wine" onClick={() => setXoa(true)}>
              Xóa nháp
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-ink-muted">
          {g.phatHanhLuc
            ? "Thiệp đã phát hành, BTC trả về nháp để sửa: sửa xong gửi duyệt lại, không xóa được. Khách không đi được thì sau khi duyệt chọn Không tham dự rồi thêm khách mới."
            : "Kiểm tra lại thông tin rồi gửi BTC duyệt."}
        </p>
        {tb && <p className="mt-1 text-xs text-sage">{tb}</p>}
        {formSua}
      </div>
    );
  }

  if (!daPhatHanh) {
    return (
      <div className="mt-3 border-t border-ivory-deep pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-ink-muted">Đã gửi, chờ BTC duyệt và phát hành thiệp.</span>
          {nutSua}
        </div>
        {formSua}
      </div>
    );
  }

  return (
    <div className="mt-3 space-y-2 border-t border-ivory-deep pt-3">
      {/* 1. Thiep online: sales tai file hinh ve roi tu gui cho khach */}
      <div className="flex flex-wrap items-center gap-2">
        <span className={`w-24 shrink-0 text-xs ${daGuiOnline ? "text-sage" : "text-ink-muted"}`}>{daGuiOnline ? "✓ " : ""}Thiệp online</span>
        <a href={`/api/thiep-anh/${g.maBiMat}?tai=1`} download={`thiep-capella20-${g.soThuTu}.jpg`} className="btn-brand btn-sm">
          Tải thiệp
        </a>
        {g.trangThai === TRANG_THAI.DA_PHAT_HANH && (
          <button className="btn-ink btn-sm" disabled={pending} onClick={() => start(() => void danhDauDaMoi(g.id))}>
            Đã gửi
          </button>
        )}
      </div>
      {/* Thiep rieng cua tung khach di kem: ghi dung ten nguoi do, ma QR rieng */}
      {dsDiKem.map((x) => (
        <div key={x.k} className="flex flex-wrap items-center gap-2">
          <span className="w-24 shrink-0 text-xs text-ink-muted" title="Số thứ tự của khách đi kèm: số của thiệp thêm đuôi thứ tự">
            Khách thứ {x.k} <span className="font-mono">{soThiep(g.soThuTu, x.k)}</span>
          </span>
          <a href={`/api/thiep-anh/${g.maBiMat}?k=${x.k}&tai=1`} download={`thiep-capella20-${g.soThuTu}-khach-${x.k}.jpg`} className="btn-brand btn-sm">
            Tải thiệp {[x.danhXung, x.hoTen].filter(Boolean).join(" ")}
          </a>
        </div>
      ))}
      {/* 2. Thiep giay: chi xac nhan da gui. Khach noi bo Capella Holdings khong can thiep giay */}
      {canThiepGiay(g) ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className={`w-24 shrink-0 text-xs ${g.daGuiThiepGiay ? "text-sage" : "text-ink-muted"}`}>{g.daGuiThiepGiay ? "✓ " : ""}Thiệp giấy</span>
          <button className={g.daGuiThiepGiay ? "btn-ghost btn-sm" : "btn-ink btn-sm"} disabled={pending} onClick={() => start(() => void datThiepGiay(g.id, !g.daGuiThiepGiay))}>
            {g.daGuiThiepGiay ? "Bỏ đánh dấu đã gửi" : "Đã gửi thiệp giấy"}
          </button>
          {/* Nhan dan ngoai thiep giay: mo trang in, mac dinh o dau tien cua to nhan */}
          <a href={`/in-nhan?so=${g.soThuTu}`} target="_blank" rel="noopener" className="btn-ghost btn-sm">
            In nhãn
          </a>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-24 shrink-0 text-xs text-ink-muted">Thiệp giấy</span>
          <span className="text-xs text-ink-muted">Khách nội bộ Capella Holdings, không cần thiệp giấy. Chỉ gửi thiệp online.</span>
        </div>
      )}
      {/* 3. Xac nhan */}
      {duocXN && (
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`w-24 shrink-0 text-xs ${g.trangThai === TRANG_THAI.THAM_DU || g.trangThai === TRANG_THAI.KHONG_THAM_DU ? "text-sage" : "text-ink-muted"}`}
          >
            {g.trangThai === TRANG_THAI.THAM_DU || g.trangThai === TRANG_THAI.KHONG_THAM_DU ? "✓ " : ""}Xác nhận
          </span>
          <button className={moXN ? "btn-ink btn-sm" : "btn-ghost btn-sm"} onClick={() => setMoXN((v) => !v)}>
            {g.trangThai === TRANG_THAI.THAM_DU || g.trangThai === TRANG_THAI.KHONG_THAM_DU ? "Đổi xác nhận" : "Xác nhận thay khách"}
          </button>
        </div>
      )}
      {moXN && (
        <div className="rounded-xl bg-ivory/70 p-3">
          <div className="text-xs text-ink-muted">
            Sau khi đã hỏi khách. Số người tham dự (tối đa {g.soNguoiMoi}):
            {g.traLoiKhach ? " Lưu ý: khách đã tự trả lời trên thiệp, xác nhận ở đây sẽ thay cho câu trả lời đó." : ""}
          </div>
          <div className="mt-2 flex items-center gap-2">
            {Array.from({ length: g.soNguoiMoi }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => setSo(n)}
                className={`h-9 w-9 rounded-lg border text-sm ${so === n ? "border-brand bg-brand text-white" : "border-ink/15 bg-white text-ink-soft"}`}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn-brand btn-sm" disabled={pending} onClick={() => xn("THAM_DU")}>
              Tham dự {so} người
            </button>
            <button className="btn-sm rounded-full border border-wine/30 px-3.5 py-1.5 text-xs text-wine" disabled={pending} onClick={() => xn("KHONG_THAM_DU")}>
              Không tham dự
            </button>
            {(g.trangThai === TRANG_THAI.THAM_DU || g.trangThai === TRANG_THAI.KHONG_THAM_DU) && (
              <button className="btn-ghost btn-sm" disabled={pending} onClick={() => xn("DA_MOI")}>
                Bỏ xác nhận
              </button>
            )}
          </div>
        </div>
      )}
      {/* 4. Ve da duyet: sales khong tu sua thong tin */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="w-24 shrink-0 text-xs text-ink-muted">Thông tin</span>
        <span className="text-xs text-ink-muted">Thiệp đã duyệt nên không sửa hoặc xóa được. Khách không đi được thì chọn Không tham dự ở dòng Xác nhận, rồi thêm khách mới. Cần đổi thông tin thì báo quản lý trả thiệp về nháp.</span>
      </div>
      {tb && <p className="text-xs text-sage">{tb}</p>}
    </div>
  );
}

function ThemKhach({ venues, onXong, rong }: { venues: SalesVenue[]; onXong: () => void; rong?: boolean }) {
  const [pending, start] = useTransition();
  const [kq, setKq] = useState<{ ok: boolean; msg: string } | null>(null);
  const [venueId, setVenueId] = useState(venues[0]?.id || "");

  const venueChon = venues.find((v) => v.id === venueId);
  const conLai = venueChon && venueChon.quota > 0 ? venueChon.quota - venueChon.dangDung : null;

  const gui = (fd: FormData) => {
    start(async () => {
      const r = await taoKhach({
        hoTen: String(fd.get("hoTen") || ""),
        sdt: String(fd.get("sdt") || ""),
        venueId: String(fd.get("venueId") || ""),
        soNguoiMoi: parseInt(String(fd.get("soNguoiMoi") || "1"), 10),
        isVip: fd.get("isVip") === "on",
        ghiChu: String(fd.get("ghiChu") || ""),
        them: docThem(fd),
        diCung: docDiCungForm(fd),
      });
      setKq({ ok: r.ok, msg: r.thongBao + (r.soThuTu ? ` (số ${r.soThuTu})` : "") });
    });
  };

  const oVenue = (
    <div>
      <label className="label">Venue</label>
      <select name="venueId" className="input" value={venueId} onChange={(e) => setVenueId(e.target.value)}>
        {venues.map((v) => (
          <option key={v.id} value={v.id}>
            {v.ten}
          </option>
        ))}
      </select>
      {conLai != null && (
        <p className={`mt-1.5 text-xs ${conLai <= 0 ? "text-wine" : "text-ink-muted"}`}>
          {conLai > 0 ? `Venue còn ${conLai} khách trong quota` : "Venue đã đủ quota, vẫn thêm được nhưng BTC sẽ thấy cảnh báo khi duyệt"}
        </p>
      )}
    </div>
  );

  // May tinh: form rong, du cac truong nhu file mau
  if (rong) {
    return (
      <form action={gui} className="card space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label">Tên khách mời</label>
            <input name="hoTen" required className="input" placeholder="Nguyễn Văn An" />
          </div>
          <div>
            <label className="label">
              Số điện thoại <span className="text-wine">*</span>
            </label>
            <input name="sdt" inputMode="tel" className="input" placeholder="0901234567" required />
          </div>
          {oVenue}
          <OThongTin />
          <SoNguoiDiCung />
          <div className="sm:col-span-2">
            <label className="label">Ghi chú</label>
            <input name="ghiChu" className="input" />
          </div>
          <label className="flex items-end gap-2 pb-2.5 text-sm text-ink-soft">
            <input name="isVip" type="checkbox" className="h-4 w-4 accent-brand" />
            Khách VIP
          </label>
        </div>
        {kq && <div className={`rounded-xl px-4 py-2.5 text-sm ${kq.ok ? "bg-sage/10 text-sage" : "bg-wine/10 text-wine"}`}>{kq.msg}</div>}
        <div className="flex items-center gap-3">
          <button type="submit" className="btn-brand" disabled={pending}>
            {pending ? "Đang lưu..." : "Lưu nháp"}
          </button>
          <button type="button" className="btn-ghost" onClick={onXong}>
            Xong
          </button>
          <span className="text-xs text-ink-muted">Khách mới lưu ở trạng thái Nháp, bấm Gửi duyệt để chuyển BTC.</span>
        </div>
      </form>
    );
  }

  return (
    <form action={gui} className="card space-y-4 p-5">
      <div>
        <label className="label">Tên khách mời</label>
        <input name="hoTen" required className="input" placeholder="Nguyễn Văn An" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Danh xưng</label>
          <select name="danhXung" className="input" defaultValue="">
            <option value="">Không ghi</option>
            {DANH_XUNG.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">
            Chức vụ <span className="text-wine">*</span>
          </label>
          <input name="chucVu" className="input" placeholder="Giám đốc" required />
        </div>
      </div>
      <div>
        <label className="label">Công ty</label>
        <input name="congTy" className="input" placeholder="CÔNG TY TNHH ..." />
      </div>
      <div>
        <label className="label">
          Địa chỉ <span className="text-wine">*</span>
        </label>
        <input name="diaChi" className="input" placeholder="Số nhà, đường, phường, quận, thành phố" required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Mã CORP Netsuite</label>
          <input name="maCorp" className="input" placeholder="COR0001234" />
        </div>
        <div>
          <label className="label">
            SĐT <span className="text-wine">*</span>
          </label>
          <input name="sdt" inputMode="tel" className="input" placeholder="0901234567" required />
        </div>
      </div>
      <div>
        <label className="label">Doanh thu dự kiến</label>
        <input name="doanhThuDuKien" className="input" placeholder="95.000.000 đ" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Ngành hàng <span className="text-wine">*</span></label>
          <select name="linhVuc" className="input" defaultValue="">
            <option value="">Chọn</option>
            {LINH_VUC.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Phân loại khách</label>
          <select name="nguonKhach" className="input" defaultValue="">
            <option value="">Chọn</option>
            {PHAN_LOAI_KHACH.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </div>
      </div>
      {oVenue}
      <div className="grid grid-cols-2 gap-3">
        <SoNguoiDiCung nhoGon />
        <label className="flex items-end gap-2 pb-2.5 text-sm text-ink-soft">
          <input name="isVip" type="checkbox" className="h-4 w-4 accent-brand" />
          Khách VIP
        </label>
      </div>

      {kq && (
        <div className={`rounded-xl px-4 py-2.5 text-sm ${kq.ok ? "bg-sage/10 text-sage" : "bg-wine/10 text-wine"}`}>{kq.msg}</div>
      )}

      <div className="flex gap-2">
        <button type="submit" className="btn-brand flex-1" disabled={pending}>
          {pending ? "Đang lưu..." : "Thêm khách"}
        </button>
        <button type="button" className="btn-ghost" onClick={onXong}>
          Xong
        </button>
      </div>
      <p className="text-center text-xs text-ink-muted">
        Khách mới lưu ở trạng thái Nháp. Bấm Gửi duyệt để chuyển BTC. Trùng SĐT, trùng tên cùng công ty, VIP, venue hết quota sẽ hiện cảnh báo cho BTC.
      </p>
    </form>
  );
}
