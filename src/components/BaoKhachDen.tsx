"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { baoKhachDen, moAm } from "@/lib/amBao";
import { dinhDangGioNgan } from "@/lib/format";

// Bao cho sales biet khach cua minh vua check in, de ra quay don khach.
// Trang hoi may chu dinh ky (chi khi dang mo tren man hinh). Khach vua toi hien thanh the lon kem chuong va rung,
// nhac lai cho den khi sales bam xac nhan. Moc "da xem" luu tren may nen tai lai trang khong bao lai luot cu;
// mo app tre thi van thay du cac khach da toi ma chua xem.

interface KhachDen {
  id: string;
  luc: number;
  lan: string;
  soThuTu: number;
  ten: string;
  chucVu: string | null;
  congTy: string | null;
  vip: boolean;
  donVi: string;
  soNguoiMoi: number;
  soNguoiDen: number | null;
  diCung: string;
}

const CHU_KY = 8000; // hoi may chu moi 8 giay
const NHAC_LAI = 15000; // chua bam xac nhan thi chuong keu lai moi 15 giay

export function BaoKhachDen({ username }: { username: string }) {
  const KHOA_MOC = `c20_den_tu_${username}`;
  const [cho, setCho] = useState<KhachDen[]>([]);
  const [loi, setLoi] = useState<"" | "mang" | "phien">("");
  const [giuSang, setGiuSang] = useState(false);
  const [coKhoa, setCoKhoa] = useState(false);
  const daBao = useRef(new Set<string>());
  const khoa = useRef<any>(null);

  const hoi = useCallback(async () => {
    let moc = 0;
    try {
      moc = Number(localStorage.getItem(KHOA_MOC)) || 0;
    } catch {}
    try {
      const r = await fetch(`/api/sales/khach-den?tu=${moc}`, { cache: "no-store" });
      if (r.status === 401) return setLoi("phien");
      if (!r.ok) return setLoi("mang");
      const d: { den: KhachDen[] } = await r.json();
      setLoi("");
      // Sales vua bam "Da biet" trong luc cau hoi nay dang bay: bo cac luot da xem, khong hien lai
      let mocMoi = moc;
      try {
        mocMoi = Number(localStorage.getItem(KHOA_MOC)) || 0;
      } catch {}
      const den = d.den.filter((k) => k.luc > mocMoi);
      setCho(den);
      if (den.some((k) => !daBao.current.has(k.id))) baoKhachDen();
      den.forEach((k) => daBao.current.add(k.id));
    } catch {
      setLoi("mang");
    }
  }, [KHOA_MOC]);

  // Hoi dinh ky khi trang dang hien; quay lai trang thi hoi ngay de bat kip cac luot da lo
  useEffect(() => {
    let t: ReturnType<typeof setInterval> | null = null;
    const chay = () => {
      if (t) clearInterval(t);
      t = null;
      if (document.hidden) return;
      void hoi();
      t = setInterval(hoi, CHU_KY);
    };
    chay();
    document.addEventListener("visibilitychange", chay);
    window.addEventListener("pointerdown", moAm);
    return () => {
      if (t) clearInterval(t);
      document.removeEventListener("visibilitychange", chay);
      window.removeEventListener("pointerdown", moAm);
    };
  }, [hoi]);

  // Con khach chua xac nhan: chuong keu lai, ten trang ghi so khach dang cho
  useEffect(() => {
    if (cho.length === 0) return;
    const goc = document.title;
    document.title = `(${cho.length}) Khách đã tới`;
    const t = setInterval(() => !document.hidden && baoKhachDen(), NHAC_LAI);
    return () => {
      clearInterval(t);
      document.title = goc;
    };
  }, [cho.length]);

  // Giu man hinh sang de trang khong bi may tat khi dang cho khach
  useEffect(() => {
    setCoKhoa(typeof navigator !== "undefined" && "wakeLock" in navigator);
    try {
      if (localStorage.getItem("c20_giu_sang") === "1") setGiuSang(true);
    } catch {}
  }, []);
  useEffect(() => {
    if (!giuSang || !coKhoa) return;
    const xin = async () => {
      if (document.hidden) return;
      try {
        khoa.current = await (navigator as any).wakeLock.request("screen");
      } catch {}
    };
    void xin();
    document.addEventListener("visibilitychange", xin);
    return () => {
      document.removeEventListener("visibilitychange", xin);
      try {
        khoa.current?.release();
      } catch {}
      khoa.current = null;
    };
  }, [giuSang, coKhoa]);
  const doiGiuSang = () => {
    const moi = !giuSang;
    setGiuSang(moi);
    try {
      localStorage.setItem("c20_giu_sang", moi ? "1" : "0");
    } catch {}
  };

  const daBiet = () => {
    const moc = Math.max(...cho.map((k) => k.luc));
    try {
      localStorage.setItem(KHOA_MOC, String(moc));
    } catch {}
    setCho([]);
    void hoi();
  };

  return (
    <>
      <div className="border-b border-ivory-deep bg-white/70" data-bao-khach>
        <div className="mx-auto flex max-w-md flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-xs text-ink-muted lg:max-w-6xl lg:px-5">
          <span className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${loi ? "bg-brand" : "animate-pulse bg-sage"}`} />
            {loi === "phien" ? (
              <a href="/dang-nhap?tiep=/sales" className="font-medium text-brand underline">
                Phiên đăng nhập đã hết, đăng nhập lại để nhận báo khách tới
              </a>
            ) : loi === "mang" ? (
              "Mất kết nối, đang thử lại. Chưa nhận được báo khách tới."
            ) : (
              "Đang chờ báo khách tới. Giữ trang này mở để nhận báo."
            )}
          </span>
          <button
            type="button"
            className="underline"
            onClick={() => {
              moAm();
              baoKhachDen();
            }}
          >
            Thử chuông
          </button>
          {coKhoa && (
            <button type="button" className="underline" onClick={doiGiuSang} aria-pressed={giuSang}>
              Giữ màn hình sáng: {giuSang ? "bật" : "tắt"}
            </button>
          )}
        </div>
      </div>

      {cho.length > 0 && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-ink/60 p-4" data-khach-den>
          <div className="flex max-h-full w-full max-w-sm flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="px-5 py-4 text-center text-white" style={{ backgroundColor: "#2f7d4f" }}>
              <div className="font-display text-2xl font-semibold">Khách đã tới</div>
              <div className="mt-0.5 text-sm text-white/90">
                {cho.length > 1 ? `${cho.length} lượt check in. ` : ""}Ra quầy check in đón khách.
              </div>
            </div>
            <div className="min-h-0 flex-1 divide-y divide-ivory-deep overflow-y-auto">
              {cho.map((k) => (
                <div key={k.id} className="px-5 py-4 text-center" data-mot-khach>
                  {k.vip && (
                    <span className="mb-1.5 inline-block rounded-full px-3 py-0.5 text-xs font-semibold tracking-widest text-ink" style={{ background: "linear-gradient(90deg,#b8902f,#ecd27a,#b8902f)" }}>
                      VIP
                    </span>
                  )}
                  <div className="font-display text-2xl font-semibold leading-tight text-ink">{k.ten}</div>
                  {k.chucVu && <div className="mt-1 text-sm text-ink-soft">{k.chucVu}</div>}
                  {k.congTy && <div className="text-sm font-medium text-ink">{k.congTy}</div>}
                  <div className="mt-2 inline-flex items-center gap-2 rounded-xl bg-ivory px-3 py-1.5 text-sm text-ink">
                    <span className="font-semibold">{k.lan}</span>
                    <span className="text-ink-muted">lúc {dinhDangGioNgan(new Date(k.luc))}</span>
                  </div>
                  <div className="mt-1.5 text-xs text-ink-muted">
                    Số thứ tự <span className="font-mono">{k.soThuTu}</span>
                    {k.donVi ? ` · ${k.donVi}` : ""}
                    {k.soNguoiMoi > 1 ? ` · thiệp ${k.soNguoiMoi} người, đã đến ${k.soNguoiDen ?? k.soNguoiMoi}` : ""}
                  </div>
                  {k.diCung && <div className="mt-0.5 text-xs text-ink-muted">Cùng: {k.diCung}</div>}
                </div>
              ))}
            </div>
            <div className="border-t border-ivory-deep px-5 py-4">
              <button type="button" className="btn-ink w-full" onClick={daBiet}>
                Đã biết, tôi ra đón
              </button>
              <p className="mt-2 text-center text-[11px] text-ink-muted">Chuông nhắc lại cho đến khi bạn bấm nút này.</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
