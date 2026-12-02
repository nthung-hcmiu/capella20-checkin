"use client";

import { useEffect, useRef, useState } from "react";
import { LAN_CHECKIN } from "@/lib/constants";
import { dinhDangGioNgan } from "@/lib/format";
import { tenGoi } from "@/lib/khach";
import { baoHieu, moAm, type LoaiBao } from "@/lib/amBao";

interface KhachGon {
  // Dong tim kiem cua khach di kem: thu tu nguoi tren thiep, ten rieng va so rieng (1004-2)
  nguoi?: number | null;
  tenNguoi?: string | null;
  chucVuNguoi?: string | null;
  so?: string;
  id: string;
  soThuTu: number;
  hoTen: string;
  danhXung?: string | null;
  chucVu?: string | null;
  diCung?: string;
  congTy?: string | null;
  soNguoiDen?: number | null;
  venue?: string;
  soNguoiMoi: number;
  soNguoiXacNhan: number | null;
  isVip: boolean;
  salesOwner?: string | null;
  ban: string | null;
  trangThai: string;
}
interface KetQua {
  ok: boolean;
  ketQua: string;
  thongBao: string;
  canhBao?: string | null;
  guest?: KhachGon;
  hetPhien?: boolean;
  nguoiQuet?: { ten: string; chucVu: string; so?: string } | null; // khach di kem quet ma rieng hoac go so co duoi (1004-2)
}
interface Gan {
  hoTen: string;
  soThuTu: number | string;
  gio: string;
  ok: boolean;
  trungLap?: boolean;
}

type Che = "quet" | "so" | "ten";

// Ba mau ket qua, tach han nhau de nhin luot qua la biet
const MAU: Record<LoaiBao, { nen: string; chu: string }> = {
  xanh: { nen: "#2f7d4f", chu: "#ffffff" },
  vang: { nen: "#f0b429", chu: "#1a1613" },
  do: { nen: "#c0262d", chu: "#ffffff" },
};
const loaiCua = (kq: KetQua): LoaiBao => (kq.ok ? "xanh" : kq.ketQua === "TRUNG_LAP" ? "vang" : "do");
// Thoi gian tu dong lai (ms): thanh cong binh thuong thi nhanh, con lai cho le tan kip doc
const TU_DONG_NHANH = 2500;
const TU_DONG_CHAM = 4000;

// Le tan khong chia ca: moi nguoi truc suot su kien, chi chon lan phu trach
export function CheckinApp({ ten }: { ten: string }) {
  const [lan, setLan] = useState<string | null>(null);
  const [che, setChe] = useState<Che>("so");
  const [kq, setKq] = useState<KetQua | null>(null);
  const [gan, setGan] = useState<Gan[]>([]);
  // Dem so luot de moi ket qua la mot the moi, va de o nhap so / o tim ten tu xoa va lay lai con tro sau moi luot.
  // Cac the nay la anh em trong cung mot khoi nen key phai co tien to rieng, khong duoc trung nhau.
  const [luot, setLuot] = useState(0);
  const [dangGui, setDangGui] = useState(false);
  const dangGuiRef = useRef(false);
  const [am, setAm] = useState(true);
  // Le tan da bat camera trong phien nay: quay lai tab Quet QR thi camera tu mo
  const [cameraBat, setCameraBat] = useState(false);

  useEffect(() => {
    try {
      const c = localStorage.getItem("ci_lan");
      if (c && LAN_CHECKIN.includes(c)) setLan(c);
      if (localStorage.getItem("ci_am") === "0") setAm(false);
    } catch {}
    // Trinh duyet chi cho phat am sau khi nguoi dung cham vao trang
    window.addEventListener("pointerdown", moAm);
    return () => window.removeEventListener("pointerdown", moAm);
  }, []);

  const doiAm = () => {
    const moi = !am;
    setAm(moi);
    try {
      localStorage.setItem("ci_am", moi ? "1" : "0");
    } catch {}
    if (moi) baoHieu("xanh", true);
  };
  const dongKetQua = () => {
    setKq(null);
    setLuot((n) => n + 1);
  };

  const chonLan = (l: string) => {
    setLan(l);
    try {
      localStorage.setItem("ci_lan", l);
    } catch {}
  };

  const checkin = async (payload: { ma?: string; id?: string; cach: "QR" | "THU_CONG" }) => {
    // Dang cho ket qua cua luot truoc thi bo qua, tranh mot ma bi gui hai lan
    if (dangGuiRef.current) return;
    dangGuiRef.current = true;
    setDangGui(true);
    try {
      const r = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, lan }),
      });
      const data: KetQua = await r.json();
      if (r.status === 401) data.hetPhien = true;
      setKq(data);
      baoHieu(loaiCua(data), am);
      if (data.guest) {
        setGan((g) =>
          [
            {
              hoTen: data.nguoiQuet?.ten || data.guest!.hoTen,
              soThuTu: data.nguoiQuet?.so || data.guest!.soThuTu,
              gio: dinhDangGioNgan(new Date()),
              ok: data.ok,
              trungLap: data.ketQua === "TRUNG_LAP",
            },
            ...g,
          ].slice(0, 15)
        );
      }
    } catch {
      setKq({ ok: false, ketQua: "KHONG_HOP_LE", thongBao: "Mất kết nối mạng. Kiểm tra wifi hoặc 4G rồi thử lại." });
      baoHieu("do", am);
    } finally {
      dangGuiRef.current = false;
      setDangGui(false);
    }
  };

  if (!lan) {
    return (
      <div className="mx-auto max-w-sm px-5 py-10">
        <div className="card p-7">
          <h1 className="font-display text-xl text-ink">Bắt đầu check in</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {ten}. Chọn làn bạn phụ trách.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            {LAN_CHECKIN.map((l) => (
              <button
                key={l}
                onClick={() => chonLan(l)}
                className="rounded-xl border border-ink/15 bg-white px-2 py-3 text-sm font-medium text-ink-soft transition hover:border-ink hover:bg-ink hover:text-ivory"
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-5">
      <div className="mb-4 flex items-center justify-between rounded-xl bg-ink px-4 py-2.5 text-ivory">
        <div className="text-sm">
          <span className="font-medium">{ten}</span>
          <span className="text-ivory/60"> · {lan}</span>
        </div>
        <div className="flex items-center gap-3">
          <button className="text-xs text-ivory/70 underline" onClick={doiAm} title="Bật hoặc tắt tiếng báo kết quả. Rung vẫn hoạt động trên máy có hỗ trợ.">
            Âm báo: {am ? "bật" : "tắt"}
          </button>
          <button className="text-xs text-ivory/70 underline" onClick={() => setLan(null)}>
            Đổi làn
          </button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-ivory-deep p-1">
        {([
          ["quet", "Quét QR"],
          ["so", "Nhập số"],
          ["ten", "Tìm tên / SĐT"],
        ] as [Che, string][]).map(([c, nhan]) => (
          <button
            key={c}
            onClick={() => setChe(c)}
            className={`rounded-lg py-2 text-xs font-medium transition ${che === c ? "bg-white text-ink shadow-sm" : "text-ink-muted"}`}
          >
            {nhan}
          </button>
        ))}
      </div>

      {/* Camera giu nguyen giua cac luot: chi tam ngung doc ma khi dang gui hoac dang hien ket qua */}
      {che === "quet" && (
        <QuetQR onMa={(ma) => checkin({ ma, cach: "QR" })} tam={dangGui || !!kq} tuBat={cameraBat} onBatTat={setCameraBat} />
      )}
      {che === "so" && <NhapSo key={`so-${luot}`} onMa={(ma) => checkin({ ma, cach: "THU_CONG" })} />}
      {che === "ten" && <TimTen key={`ten-${luot}`} onChon={(g) => checkin(g.nguoi && g.so ? { ma: g.so, cach: "THU_CONG" } : { id: g.id, cach: "THU_CONG" })} />}

      {kq && <KetQuaCard key={`kq-${luot}`} kq={kq} onDong={dongKetQua} />}

      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm text-ink">Vừa check in</h2>
          <span className="chip bg-sage/15 text-sage">{gan.filter((g) => g.ok).length} thành công</span>
        </div>
        <div className="mt-2 space-y-1.5">
          {gan.length === 0 && <p className="text-xs text-ink-muted">Chưa có lượt nào trong phiên này.</p>}
          {gan.map((g, i) => (
            <div key={i} className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm shadow-sm">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: MAU[g.ok ? "xanh" : g.trungLap ? "vang" : "do"].nen }} />
                <span className="font-mono text-xs text-ink-muted">{g.soThuTu}</span>
                <span className="text-ink">{g.hoTen}</span>
              </span>
              <span className="text-xs text-ink-muted">{g.trungLap ? "trùng lặp" : g.gio}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function NhapSo({ onMa }: { onMa: (ma: string) => void }) {
  const [v, setV] = useState("");
  const gui = () => {
    if (!v.trim()) return;
    onMa(v.trim());
    setV("");
  };
  return (
    <div className="card p-5">
      <label className="label">Số thứ tự hoặc mã QR</label>
      <input
        className="input text-center font-mono text-lg"
        value={v}
        inputMode="decimal"
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && gui()}
        placeholder="1234 hoặc 1234-2"
        autoFocus
      />
      <button className="btn-brand mt-3 w-full" disabled={!v.trim()} onClick={gui}>
        Check in
      </button>
      <p className="mt-2 text-center text-xs text-ink-muted">
        Khách đi kèm có số riêng, ví dụ 1234-2: gõ 1234-2 hoặc 1234.2 để check in đúng người đó. Gõ 1234 là check in cả thiệp.
      </p>
      <p className="mt-1 text-center text-xs text-ink-muted">
        Cửa không kẹt: quét QR, nhập số, hoặc tìm tên. Ca khó chuyển sang quầy hỗ trợ.
      </p>
    </div>
  );
}

// Moi dong la mot nguoi. Bam vao khach di kem thi check in rieng nguoi do (theo so 1004-2), bam khach chinh thi check in ca thiep.
function TimTen({ onChon }: { onChon: (g: KhachGon) => void }) {
  const [q, setQ] = useState("");
  const [ds, setDs] = useState<KhachGon[]>([]);
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);

  useEffect(() => {
    if (q.trim().length < 2) {
      setDs([]);
      return;
    }
    const t = setTimeout(async () => {
      setDang(true);
      setLoi(null);
      try {
        const r = await fetch(`/api/lookup?q=${encodeURIComponent(q.trim())}`);
        const data = await r.json();
        if (!r.ok) setLoi(data.loi || "Không tra cứu được");
        setDs(data.ket_qua || []);
      } catch {
        setLoi("Mất kết nối mạng");
      } finally {
        setDang(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="card p-5">
      <label className="label">Tìm tên (cả khách đi kèm), công ty hoặc số điện thoại</label>
      <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên khách, tên công ty hoặc SĐT" autoFocus />
      <div className="mt-3 space-y-1.5">
        {dang && <p className="text-xs text-ink-muted">Đang tìm...</p>}
        {loi && <p className="text-xs text-wine">{loi}</p>}
        {!dang && !loi && q.trim().length >= 2 && ds.length === 0 && <p className="text-xs text-ink-muted">Không tìm thấy khách.</p>}
        {ds.map((g) => (
          <button
            key={`${g.id}-${g.nguoi || 1}`}
            onClick={() => onChon(g)}
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-ivory-deep bg-white px-3 py-2.5 text-left hover:border-brand"
          >
            {g.nguoi ? (
              <span>
                <span className="font-mono text-xs text-ink-muted">{g.so}</span> <span className="text-sm text-ink">{g.tenNguoi}</span>
                <span className="ml-1.5 chip bg-ivory-deep text-ink-soft">Khách thứ {g.nguoi}</span>
                {(g.chucVuNguoi || g.congTy) && <div className="text-xs text-ink-soft">{[g.chucVuNguoi, g.congTy].filter(Boolean).join(" · ")}</div>}
                <div className="text-xs text-ink-muted">
                  Cùng thiệp với {tenGoi(g)} · {g.venue}
                </div>
              </span>
            ) : (
              <span>
                <span className="font-mono text-xs text-ink-muted">{g.soThuTu}</span> <span className="text-sm text-ink">{tenGoi(g)}</span>
                {g.isVip && <span className="ml-1.5 chip bg-brand/15 text-brand-deep">VIP</span>}
                {g.congTy && <div className="text-xs text-ink-soft">{g.congTy}</div>}
                <div className="text-xs text-ink-muted">
                  {g.venue}
                  {g.soNguoiMoi > 1 ? ` · thiệp ${g.soNguoiMoi} người` : ""}
                </div>
              </span>
            )}
            <span className="shrink-0 text-right text-xs font-medium text-brand">{g.nguoi ? "Check in người này" : g.soNguoiMoi > 1 ? "Check in cả thiệp" : "Check in"}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// Camera mo mot lan va giu nguyen: quet xong mot ma thi chi tam ngung doc, het man ket qua la doc tiep, khong can bam lai.
function QuetQR({ onMa, tam, tuBat, onBatTat }: { onMa: (ma: string) => void; tam: boolean; tuBat: boolean; onBatTat: (bat: boolean) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [chay, setChay] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [vuaQuet, setVuaQuet] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const quetRef = useRef(false);
  const tamRef = useRef(tam);
  const onMaRef = useRef(onMa);
  onMaRef.current = onMa;
  // Ma vua quet va lan cuoi con thay no trong khung hinh: khach chua kip cat dien thoai thi khong quet lai chinh ma do
  const maCuoi = useRef("");
  const thayLuc = useRef(0);
  const CHO_MA_CU = 2500;

  useEffect(() => {
    tamRef.current = tam;
    if (!tam) thayLuc.current = Date.now();
  }, [tam]);

  const dung = () => {
    quetRef.current = false;
    setChay(false);
    setVuaQuet(false);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    if (tuBat) void bat();
    return () => dung();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Bo doc QR: dung BarcodeDetector co san (Chrome Android) neu ho tro QR,
  // khong thi dung jsQR doc tung khung hinh qua canvas (Safari iPhone, Firefox...)
  const taoBoDoc = async (): Promise<(v: HTMLVideoElement) => Promise<string | null>> => {
    const BD = (window as any).BarcodeDetector;
    if (BD) {
      try {
        const ho = BD.getSupportedFormats ? await BD.getSupportedFormats() : ["qr_code"];
        if (ho.includes("qr_code")) {
          const detector = new BD({ formats: ["qr_code"] });
          return async (v) => {
            const codes = await detector.detect(v);
            return codes && codes.length > 0 ? (codes[0].rawValue as string) : null;
          };
        }
      } catch {}
    }
    const { default: jsQR } = await import("jsqr");
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    return async (v) => {
      const w = v.videoWidth, h = v.videoHeight;
      if (!w || !h) return null;
      // Thu nho khung hinh cho nhe may, QR tren thiep van du ro
      const tl = Math.min(1, 640 / Math.max(w, h));
      canvas.width = Math.round(w * tl);
      canvas.height = Math.round(h * tl);
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const r = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
      return r?.data || null;
    };
  };

  const bat = async () => {
    setLoi(null);
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setLoi("Trình duyệt này không mở được camera. Trên iPhone hãy mở bằng Safari (không mở trong Zalo, Facebook), hoặc dùng Nhập số.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      // May khoa man hinh hoac trinh duyet thu hoi camera: ve lai trang thai chua bat
      stream.getVideoTracks()[0]?.addEventListener("ended", dung);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute("playsinline", "true");
        await videoRef.current.play();
      }
      setChay(true);
      onBatTat(true);
      quetRef.current = true;
      const doc = await taoBoDoc();
      const vong = async () => {
        if (!quetRef.current || !videoRef.current) return;
        if (!tamRef.current) {
          try {
            const raw = await doc(videoRef.current);
            const luc = Date.now();
            if (raw && raw === maCuoi.current && luc - thayLuc.current < CHO_MA_CU) {
              // Van la ma vua quet, con nam trong khung hinh: bo qua
              thayLuc.current = luc;
              setVuaQuet(true);
            } else if (raw && quetRef.current && !tamRef.current) {
              maCuoi.current = raw;
              thayLuc.current = luc;
              tamRef.current = true;
              setVuaQuet(false);
              onMaRef.current(raw);
            } else if (!raw && luc - thayLuc.current >= CHO_MA_CU) {
              setVuaQuet(false);
            }
          } catch {}
        }
        // Khoang 8 lan moi giay, du nhanh ma khong nong may
        setTimeout(vong, 120);
      };
      vong();
    } catch (e: any) {
      dung();
      setLoi(
        e?.name === "NotAllowedError"
          ? "Chưa cho phép camera. Trên iPhone: Cài đặt > Safari > Camera > Cho phép, rồi tải lại trang. Hoặc dùng Nhập số."
          : "Không mở được camera. Kiểm tra quyền camera của trình duyệt, hoặc dùng Nhập số."
      );
    }
  };

  return (
    <div className="card p-5">
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-ink">
        <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
        {!chay && (
          <div className="absolute inset-0 grid place-items-center text-center text-ivory/70">
            <div>
              <div className="mx-auto mb-3 h-14 w-14 rounded-xl border-2 border-dashed border-ivory/40" />
              <p className="text-xs">Hướng camera vào mã QR trên thiệp</p>
            </div>
          </div>
        )}
        {chay && <div className="pointer-events-none absolute inset-8 rounded-xl border-2 border-brand/80" />}
        {chay && vuaQuet && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 rounded-lg bg-ink/75 px-3 py-2 text-center text-xs text-ivory">
            Mã này vừa quét xong. Mời khách kế tiếp.
          </div>
        )}
      </div>
      {loi && <div className="mt-3 rounded-xl bg-wine/10 px-3 py-2 text-xs text-wine">{loi}</div>}
      <div className="mt-3">
        {chay ? (
          <button
            className="btn-ghost w-full"
            onClick={() => {
              dung();
              onBatTat(false);
            }}
          >
            Dừng quét
          </button>
        ) : (
          <button className="btn-brand w-full" onClick={bat}>
            Bật camera
          </button>
        )}
      </div>
      {chay && <p className="mt-2 text-center text-xs text-ink-muted">Camera luôn bật. Quét xong, màn hình tự quay lại đây để quét khách kế tiếp.</p>}
    </div>
  );
}

function KetQuaCard({ kq, onDong }: { kq: KetQua; onDong: () => void }) {
  const loai = loaiCua(kq);
  const mau = MAU[loai];
  const vip = !!kq.guest?.isVip;
  // Tu dong lai de quet khach ke tiep. Het phien dang nhap thi phai bam; cham vao the la giu man hinh lai.
  const thoiGian = kq.hetPhien ? 0 : loai === "xanh" && !kq.canhBao && !vip ? TU_DONG_NHANH : TU_DONG_CHAM;
  const [giu, setGiu] = useState(false);
  const [chayThanh, setChayThanh] = useState(false);
  const dongRef = useRef(onDong);
  dongRef.current = onDong;
  useEffect(() => {
    if (!thoiGian || giu) return;
    const t = setTimeout(() => dongRef.current(), thoiGian);
    const k = requestAnimationFrame(() => setChayThanh(true));
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(k);
    };
  }, [thoiGian, giu]);

  const ten = kq.guest ? (kq.nguoiQuet ? kq.nguoiQuet.ten : tenGoi(kq.guest)) : "";
  const chucVu = kq.guest ? (kq.nguoiQuet ? kq.nguoiQuet.chucVu : kq.guest.chucVu) : "";

  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-ink/50 p-4" onClick={onDong} data-ket-qua={loai}>
      <div
        className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-xl"
        style={vip ? { boxShadow: "0 0 0 4px #d9b44a, 0 20px 40px rgba(26,22,19,0.35)" } : undefined}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={() => thoiGian > 0 && setGiu(true)}
      >
        <div className="px-6 py-4 text-center" style={{ backgroundColor: mau.nen, color: mau.chu }}>
          <div className="text-4xl leading-none">{loai === "xanh" ? "✓" : loai === "vang" ? "!" : "✕"}</div>
          <div className="mt-1.5 font-display text-xl">{kq.thongBao}</div>
        </div>
        {/* Dai VIP: nhin la biet, kem nhac le tan bao sales phu trach ra ho tro don khach */}
        {vip && (
          <div className="px-4 py-2.5 text-center text-ink" style={{ background: "linear-gradient(90deg,#b8902f,#ecd27a,#b8902f)" }} data-vip>
            <div className="font-display text-2xl font-semibold leading-none tracking-[0.35em]">VIP</div>
            <div className="mt-1 text-xs font-medium">Khách VIP. Báo sales{kq.guest?.salesOwner ? ` ${kq.guest.salesOwner}` : ""} hỗ trợ đón khách.</div>
          </div>
        )}
        {kq.guest && (
          <div className="px-5 py-5 text-center">
            {kq.nguoiQuet && <div className="mb-1 text-[11px] font-medium uppercase tracking-wider text-brand-deep">Khách đi kèm</div>}
            <div className="font-display text-[2rem] font-semibold leading-tight text-ink" data-ten>
              {ten}
            </div>
            {chucVu && <div className="mt-1.5 text-base text-ink-soft">{chucVu}</div>}
            {/* Thiep doan: ten va cong ty giong nhau, chi hien mot lan */}
            {kq.guest.congTy && kq.guest.congTy !== kq.guest.hoTen && <div className="mt-0.5 text-base font-medium text-ink">{kq.guest.congTy}</div>}
            {kq.nguoiQuet ? (
              <div className="mt-1.5 text-sm text-ink-soft">Cùng đoàn với {tenGoi(kq.guest)}</div>
            ) : (
              kq.guest.diCung && <div className="mt-1.5 text-sm text-ink-soft">Cùng: {kq.guest.diCung}</div>
            )}
            <div className="mt-2 text-sm text-ink-muted">
              Số thứ tự <span className="font-mono text-ink">{kq.nguoiQuet?.so || kq.guest.soThuTu}</span>
            </div>
            {/* Khach cua don vi nao, sales nao phu trach: le tan biet ngay can bao ai */}
            <div className="mt-3 grid grid-cols-2 divide-x divide-ivory-deep rounded-xl border border-ivory-deep bg-ivory/60 text-left" data-phu-trach>
              <div className="min-w-0 px-3 py-2">
                <div className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">Đơn vị</div>
                <div className="mt-0.5 break-words text-sm font-semibold leading-snug text-ink">{kq.guest.venue || "Chưa rõ"}</div>
              </div>
              <div className="min-w-0 px-3 py-2">
                <div className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">Sales phụ trách</div>
                <div className="mt-0.5 break-words text-sm font-semibold leading-snug text-ink">{kq.guest.salesOwner || "Chưa rõ"}</div>
              </div>
            </div>
            {kq.guest.trangThai === "DA_CHECKIN" && <SoNguoiDen g={kq.guest} />}
            {kq.canhBao && <div className="mt-4 rounded-xl bg-brand/10 px-3 py-2 text-xs text-brand-deep">{kq.canhBao}</div>}
          </div>
        )}
        <div className="px-6 pb-4">
          {kq.hetPhien ? (
            <a href="/dang-nhap?tiep=/checkin" className="btn-ink w-full">
              Đăng nhập lại
            </a>
          ) : (
            <>
              <button className="btn-ink w-full" onClick={onDong}>
                Tiếp tục
              </button>
              <div className="mt-2 h-4 text-center text-[11px] text-ink-muted">
                {giu ? "Đã giữ màn hình. Bấm Tiếp tục để đón khách kế tiếp." : "Tự quay lại sau vài giây. Chạm vào thẻ để giữ lại."}
              </div>
            </>
          )}
        </div>
        {/* Thanh dem lui */}
        {thoiGian > 0 && !giu && (
          <div className="h-1 bg-ivory-deep">
            <div className="h-full" style={{ backgroundColor: mau.nen, width: chayThanh ? "0%" : "100%", transition: `width ${thoiGian}ms linear` }} />
          </div>
        )}
      </div>
    </div>
  );
}

// Doi soat: so nguoi thuc te den so voi so da xac nhan
function SoNguoiDen({ g }: { g: KhachGon }) {
  const dangKy = g.soNguoiXacNhan || g.soNguoiMoi;
  const [so, setSo] = useState(g.soNguoiDen || dangKy);
  const [luu, setLuu] = useState<"" | "dang" | "xong" | "loi">("");
  const doi = async (n: number) => {
    const moi = Math.min(20, Math.max(1, n));
    setSo(moi);
    setLuu("dang");
    try {
      const r = await fetch("/api/checkin/so-nguoi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: g.id, soNguoi: moi }),
      });
      setLuu(r.ok ? "xong" : "loi");
    } catch {
      setLuu("loi");
    }
  };
  return (
    <div className="mt-4 rounded-xl bg-ivory/70 p-3">
      <div className="text-xs text-ink-muted">Số người thực tế đến (xác nhận {dangKy})</div>
      <div className="mt-2 flex items-center justify-center gap-3">
        <button className="h-10 w-10 rounded-full border border-ink/20 text-lg" onClick={() => doi(so - 1)} disabled={so <= 1}>
          −
        </button>
        <span className="w-10 text-center font-display text-2xl text-ink">{so}</span>
        <button className="h-10 w-10 rounded-full border border-ink/20 text-lg" onClick={() => doi(so + 1)}>
          +
        </button>
      </div>
      <div className="mt-1 h-4 text-[11px] text-ink-muted">
        {luu === "dang" ? "Đang lưu..." : luu === "xong" ? "Đã lưu" : luu === "loi" ? "Chưa lưu được, thử lại" : so !== dangKy ? "Khác số đăng ký" : ""}
      </div>
    </div>
  );
}
