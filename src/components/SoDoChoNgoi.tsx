"use client";

import { useEffect, useRef, useState } from "react";
import { DS_BAN, SO_DO, SUC_CHUA, type BanNgoi } from "@/lib/soDo";
import type { DonViSoDo, DuLieuSoDo } from "@/lib/soDoSoLieu";

// So do chia khu theo don vi. Bam vao mot don vi (hoac mot ban) de to sang khu cua don vi do.
// "btc": hien so xac nhan cua ca don vi va so ghe thieu, du. "sales": hien khach do chinh nguoi xem phu trach.

const so = (n: number) => n.toLocaleString("vi-VN");
const TONG_GHE = SUC_CHUA.gheBanDai + SUC_CHUA.gheXuongCa;
const MAU_NHAT = "#8a8175";

// Ghe so voi so nguoi da xac nhan
function Chenh({ ghe, xacNhan }: { ghe: number; xacNhan: number | null | undefined }) {
  if (xacNhan == null) return <span className="text-ink-muted">-</span>;
  const n = ghe - xacNhan;
  if (n < 0) return <span className="font-medium text-brand">thiếu {so(-n)}</span>;
  if (n > 0) return <span className="text-ink-muted">dư {so(n)}</span>;
  return <span className="text-ink-muted">vừa đủ</span>;
}

function VeBan({ b, theoMa, chon, bam }: { b: BanNgoi; theoMa: Map<string, DonViSoDo>; chon: string | null; bam: (ma: string) => void }) {
  const [x0, y0, x1, y1] = b.hop;
  // Ban chia doi: hai nua sat nhau o giua de van nhin ra mot ban
  const x = x0 + 3;
  const y = y0 + (b.canh === "nam" ? 1 : 3);
  const rong = x1 - x0 - 6;
  const cao = y1 - y0 - (b.canh ? 4 : 6);
  const cx = x + rong / 2;
  const cy = y + cao / 2;
  const coChon = !chon || b.chia.some((c) => c.donVi === chon);
  const chinh = b.chia[0].donVi ? theoMa.get(b.chia[0].donVi) : undefined;
  const chung = b.chia.length > 1;
  const moTa = b.chia.map((c) => `${c.donVi ? theoMa.get(c.donVi)?.ten || c.donVi : "dự phòng"} ${c.ghe} ghế`).join(", ");

  const nhom = { opacity: coChon ? 1 : 0.16, className: "cursor-pointer" };
  const tieuDe = <title>{`Bàn ${b.ten}: ${moTa}`}</title>;

  // Ban chung nhieu don vi: nen trang, moi ghe mot o mau cua don vi o day ban, ghe du phong de trong
  if (chung) {
    const caoO = 16;
    const rongO = rong / b.ghe;
    let viTri = 0;
    return (
      <g {...nhom}>
        {tieuDe}
        <rect x={x} y={y} width={rong} height={cao} rx={6} fill="#ffffff" stroke="#b9b0a3" strokeWidth={1.5} />
        {b.chia.flatMap((c) => {
          const dv = c.donVi ? theoMa.get(c.donVi) : undefined;
          return Array.from({ length: c.ghe }, () => {
            const i = viTri++;
            return (
              <rect
                key={i}
                x={x + i * rongO + 2}
                y={y + cao - caoO - 4}
                width={rongO - 4}
                height={caoO}
                rx={3}
                fill={dv ? dv.mau : "#ffffff"}
                stroke={dv ? "none" : "#b9b0a3"}
                strokeDasharray={dv ? undefined : "3 3"}
                opacity={dv && chon && dv.ma !== chon ? 0.2 : 1}
                onClick={dv ? () => bam(dv.ma) : undefined}
              />
            );
          });
        })}
        <g textAnchor="middle" fill="#1a1613" pointerEvents="none">
          <text x={cx} y={y + 18} fontSize={22} fontWeight={700} dominantBaseline="central">{b.ten}</text>
          <text x={cx} y={y + 40} fontSize={15} dominantBaseline="central" fill="#6b6255">bàn chung · {b.ghe} ghế</text>
        </g>
      </g>
    );
  }

  return (
    <g {...nhom} onClick={() => chinh && bam(chinh.ma)}>
      {tieuDe}
      <rect x={x} y={y} width={rong} height={cao} rx={6} fill={chinh?.mau || "#6b6255"} />
      {b.canh ? (
        <text x={cx} y={cy} fontSize={15} fontWeight={600} textAnchor="middle" dominantBaseline="central" fill="#ffffff" pointerEvents="none">
          {b.ten} · {chinh?.vietTat} · {b.ghe} ghế
        </text>
      ) : (
        <g textAnchor="middle" fill="#ffffff" pointerEvents="none">
          <text x={cx} y={cy - 9} fontSize={22} fontWeight={700} dominantBaseline="central">{b.ten}</text>
          <text x={cx} y={cy + 13} fontSize={15} dominantBaseline="central" opacity={0.92}>{chinh?.vietTat} · {b.ghe} ghế</text>
        </g>
      )}
    </g>
  );
}

export function SoDoChoNgoi({ duLieu, cheDo, chonSan }: { duLieu: DuLieuSoDo; cheDo: "btc" | "sales"; chonSan?: string | null }) {
  const { donVi, ngoaiSoDo } = duLieu;
  const [chon, setChon] = useState<string | null>(chonSan && donVi.some((d) => d.ma === chonSan) ? chonSan : null);
  const bam = (ma: string) => setChon((c) => (c === ma ? null : ma));
  const theoMa = new Map(donVi.map((d) => [d.ma, d]));
  const dangChon = chon ? theoMa.get(chon) : undefined;
  const laBtc = cheDo === "btc";
  const k = SO_DO.khung;

  // Dien thoai: so do rong hon man hinh. Dua khu cua don vi dang chon (hoac san khau) vao giua khung nhin.
  const khungCuon = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = khungCuon.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const cua = chon ? DS_BAN.filter((b) => b.chia.some((c) => c.donVi === chon)) : [];
    const tam = cua.length ? (Math.min(...cua.map((b) => b.hop[0])) + Math.max(...cua.map((b) => b.hop[2]))) / 2 : SO_DO.sanKhau.x;
    el.scrollTo({ left: ((tam - k.x) / k.rong) * el.scrollWidth - el.clientWidth / 2, behavior: "smooth" });
  }, [chon, k.x, k.rong]);

  const duSoLieu = donVi.every((d) => d.xacNhan);
  const tong = donVi.reduce(
    (t, d) => ({
      gheVip: t.gheVip + d.gheVip, gheThuong: t.gheThuong + d.gheThuong,
      xnVip: t.xnVip + (d.xacNhan?.vip || 0), xnThuong: t.xnThuong + (d.xacNhan?.thuong || 0),
      thiep: t.thiep + (d.thiep ? d.thiep.vip + d.thiep.thuong : 0),
    }),
    { gheVip: 0, gheThuong: 0, xnVip: 0, xnThuong: 0, thiep: 0 }
  );
  const tongXn = tong.xnVip + tong.xnThuong;
  const nhanXn = laBtc ? "Xác nhận" : "Khách của tôi";

  // Mot o so nguoi xac nhan: so chinh la xac nhan, dong phu la so thiep
  const oXacNhan = (d: DonViSoDo, khu: "vip" | "thuong") =>
    d.xacNhan && d.thiep ? (
      <>
        <span className="text-ink">{so(d.xacNhan[khu])}</span>
        {d.thiep[khu] > 0 && <span className="block text-[11px] text-ink-muted">{so(d.thiep[khu])} thiệp</span>}
      </>
    ) : (
      <span className="text-ink-muted">-</span>
    );

  return (
    <div className="space-y-5 lg:space-y-7">
      <div>
        <h1 className="font-display text-2xl text-ink">Sơ đồ chỗ ngồi</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Chia khu vực theo đơn vị, chưa xếp ghế cho từng khách. Khách VIP ngồi bàn xương cá quanh sân khấu, khách thường ngồi bàn dài của đơn vị
          mình. {SO_DO.phuongAn}, {SO_DO.banVe}.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <The nhan="Tổng số ghế" gt={so(TONG_GHE)} phu={`${SUC_CHUA.banDai + SUC_CHUA.banXuongCa} bàn`} />
        <The nhan="Bàn dài, khách thường" gt={so(SUC_CHUA.gheBanDai)} phu={`${SUC_CHUA.banDai} bàn, mỗi bàn 22 ghế`} />
        <The nhan="Bàn xương cá, VIP" gt={so(SUC_CHUA.gheXuongCa)} phu={`${SUC_CHUA.banXuongCa} bàn, mỗi bàn 8 ghế`} />
        {laBtc ? (
          <The
            nhan="Đã xác nhận tham dự"
            gt={duSoLieu ? so(tongXn) : "-"}
            phu={duSoLieu ? (tongXn > TONG_GHE ? `thiếu ${so(tongXn - TONG_GHE)} ghế` : `còn dư ${so(TONG_GHE - tongXn)} ghế`) : "chỉ xem được một số đơn vị"}
            canhBao={duSoLieu && tongXn > TONG_GHE}
          />
        ) : (
          <The nhan="Khách của tôi đã xác nhận" gt={so(tongXn)} phu={`trên ${so(tong.thiep)} thiệp tôi phụ trách`} />
        )}
      </div>

      <div className="card p-4 lg:p-5">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setChon(null)}
            aria-pressed={!chon}
            className={`chip px-3 py-1.5 ${!chon ? "bg-ink text-ivory" : "bg-ivory text-ink-soft hover:bg-ivory-deep"}`}
          >
            Tất cả
          </button>
          {donVi.map((d) => (
            <button
              key={d.ma}
              type="button"
              onClick={() => bam(d.ma)}
              aria-pressed={chon === d.ma}
              className={`chip inline-flex items-center gap-1.5 px-3 py-1.5 ${chon === d.ma ? "bg-ink text-ivory" : "bg-ivory text-ink-soft hover:bg-ivory-deep"}`}
            >
              <span className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/60" style={{ backgroundColor: d.mau }} />
              <span className="font-medium">{d.vietTat}</span>
              {d.ten}
            </button>
          ))}
        </div>

        {/* Dien thoai: so do rong hon man hinh, keo ngang de xem */}
        <p className="mt-3 text-xs text-ink-muted lg:hidden">Kéo ngang để xem hết sơ đồ.</p>
        <div ref={khungCuon} className="-mx-4 mt-2 overflow-x-auto px-4 lg:mx-0 lg:mt-4 lg:px-0">
          <svg
            viewBox={`${k.x} ${k.y} ${k.rong} ${k.cao}`}
            className="h-auto w-full min-w-[860px] select-none"
            role="img"
            aria-label="Sơ đồ chia khu vực chỗ ngồi theo đơn vị"
          >
            <g fill={MAU_NHAT} textAnchor="middle" fontSize={15} letterSpacing={1.5}>
              <text x={SO_DO.sanKhau.x} y={k.y + 22}>PHÍA BẮC · KHỐI KỸ THUẬT, FOH</text>
              <text x={SO_DO.sanKhau.x} y={k.y + k.cao - 12}>PHÍA NAM · SẢNH LOBBY</text>
              {[["Khối A", 325.2], ["Khối B", 572.4], ["Khối C", 1257.6], ["Khối D", 1503.6]].map(([ten, x]) => (
                <text key={ten} x={x} y={440} fontWeight={600}>{String(ten).toUpperCase()}</text>
              ))}
              <text x={SO_DO.sanKhau.x} y={372} fontWeight={600}>VIP · BÀN XƯƠNG CÁ</text>
            </g>
            <circle cx={SO_DO.sanKhau.x} cy={SO_DO.sanKhau.y} r={SO_DO.sanKhau.r} fill="#ebe6e3" stroke="#d6cec6" strokeWidth={2} />
            <text x={SO_DO.sanKhau.x} y={SO_DO.sanKhau.y} textAnchor="middle" dominantBaseline="central" fontSize={22} fontWeight={600} fill="#6b6255">
              Sân khấu
            </text>
            {DS_BAN.map((b) => (
              <VeBan key={b.id} b={b} theoMa={theoMa} chon={chon} bam={bam} />
            ))}
          </svg>
        </div>
        <p className="mt-3 text-xs text-ink-muted">
          Bấm vào một đơn vị hoặc một bàn để tô sáng khu của đơn vị đó. Bàn dài chia đôi thì mỗi đơn vị ngồi một cạnh (bắc hoặc nam). Bàn X12 là bàn
          chung, còn {SUC_CHUA.gheDuPhong} ghế dự phòng.
        </p>

        {dangChon && (
          <div className="mt-4 rounded-xl border border-ivory-deep bg-ivory/60 p-4">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: dangChon.mau }} />
              <h2 className="font-display text-lg text-ink">{dangChon.ten}</h2>
            </div>
            <div className="mt-3 grid gap-3 text-sm lg:grid-cols-2">
              {(["vip", "thuong"] as const).map((khu) => {
                const ghe = khu === "vip" ? dangChon.gheVip : dangChon.gheThuong;
                const ban = khu === "vip" ? dangChon.banVip : dangChon.banThuong;
                return (
                  <div key={khu}>
                    <div className="text-[11px] uppercase tracking-wider text-ink-muted">{khu === "vip" ? "Khách VIP, bàn xương cá" : "Khách thường, bàn dài"}</div>
                    {ghe > 0 ? (
                      <>
                        <div className="mt-0.5 font-medium text-ink">{ban}</div>
                        <div className="mt-0.5 text-ink-soft">
                          {so(ghe)} ghế
                          {dangChon.xacNhan && dangChon.thiep && (laBtc || dangChon.thiep[khu] > 0) && (
                            <>
                              {" · "}
                              {laBtc ? "" : "khách của tôi: "}
                              {so(dangChon.xacNhan[khu])} xác nhận trên {so(dangChon.thiep[khu])} thiệp
                              {laBtc && (
                                <>
                                  {" · "}
                                  <Chenh ghe={ghe} xacNhan={dangChon.xacNhan[khu]} />
                                </>
                              )}
                            </>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="mt-0.5 text-ink-soft">
                        Chưa có khu riêng
                        {dangChon.thiep && dangChon.thiep[khu] > 0 ? `, đang có ${so(dangChon.thiep[khu])} thiệp` : ""}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-4">
          <h2 className="font-display text-lg text-ink">Khu vực theo đơn vị</h2>
          <p className="text-xs text-ink-muted">
            {laBtc
              ? "Số xác nhận đếm theo người, cập nhật theo danh sách khách hiện tại. Thiếu hoặc dư là số ghế so với số người đã xác nhận."
              : "Số ghế là của cả đơn vị. Cột khách của tôi chỉ đếm khách do bạn phụ trách: số người đã xác nhận và số thiệp."}
          </p>
        </div>

        {/* Dien thoai: danh sach gon */}
        <div className="lg:hidden">
          {donVi.map((d) => (
            <button key={d.ma} type="button" onClick={() => bam(d.ma)} className={`block w-full border-t border-ivory-deep px-5 py-3 text-left ${chon === d.ma ? "bg-ivory/70" : ""}`}>
              <span className="inline-flex items-center gap-2 text-sm font-medium text-ink">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.mau }} />
                {d.ten}
              </span>
              {(["vip", "thuong"] as const).map((khu) => {
                const ghe = khu === "vip" ? d.gheVip : d.gheThuong;
                const ban = khu === "vip" ? d.banVip : d.banThuong;
                return (
                  <span key={khu} className="mt-1 block text-xs text-ink-muted">
                    <span className="text-ink-soft">{khu === "vip" ? "VIP" : "Thường"}:</span> {ghe > 0 ? `${ban} · ${so(ghe)} ghế` : "chưa có khu"}
                    {d.xacNhan && d.thiep && (laBtc || d.thiep[khu] > 0) && (
                      <>
                        {" · "}
                        {laBtc ? `${so(d.xacNhan[khu])} xác nhận` : `khách của tôi: ${so(d.xacNhan[khu])} xác nhận trên ${so(d.thiep[khu])} thiệp`}
                        {laBtc && ghe + d.xacNhan[khu] > 0 && (
                          <>
                            {" · "}
                            <Chenh ghe={ghe} xacNhan={d.xacNhan[khu]} />
                          </>
                        )}
                      </>
                    )}
                  </span>
                );
              })}
            </button>
          ))}
        </div>

        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-ink-muted">
                <th className="px-5 py-3 font-medium">Đơn vị</th>
                <th className="px-3 py-3 font-medium">Bàn VIP</th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-medium">Ghế</th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-medium">{nhanXn}</th>
                {laBtc && <th className="whitespace-nowrap px-3 py-3 text-right font-medium">Thiếu, dư</th>}
                <th className="border-l border-ivory-deep px-3 py-3 font-medium">Bàn khách thường</th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-medium">Ghế</th>
                <th className={`whitespace-nowrap py-3 text-right font-medium ${laBtc ? "px-3" : "pl-3 pr-5"}`}>{nhanXn}</th>
                {laBtc && <th className="whitespace-nowrap py-3 pl-3 pr-5 text-right font-medium">Thiếu, dư</th>}
              </tr>
            </thead>
            <tbody>
              {donVi.map((d) => (
                <tr key={d.ma} onClick={() => bam(d.ma)} className={`cursor-pointer border-t border-ivory-deep align-top hover:bg-ivory/50 ${chon === d.ma ? "bg-ivory/70" : ""}`}>
                  <td className="whitespace-nowrap px-5 py-3">
                    <span className="inline-flex items-center gap-2 text-ink">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.mau }} />
                      {d.ten}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-ink-soft">{d.banVip || "-"}</td>
                  <td className="px-3 py-3 text-right">{d.gheVip ? so(d.gheVip) : "-"}</td>
                  <td className="px-3 py-3 text-right">{oXacNhan(d, "vip")}</td>
                  {laBtc && <td className="whitespace-nowrap px-3 py-3 text-right">{d.gheVip + (d.xacNhan?.vip || 0) > 0 ? <Chenh ghe={d.gheVip} xacNhan={d.xacNhan?.vip} /> : "-"}</td>}
                  <td className="border-l border-ivory-deep px-3 py-3 text-ink-soft">{d.banThuong || "-"}</td>
                  <td className="px-3 py-3 text-right">{d.gheThuong ? so(d.gheThuong) : "-"}</td>
                  <td className={`py-3 text-right ${laBtc ? "px-3" : "pl-3 pr-5"}`}>{oXacNhan(d, "thuong")}</td>
                  {laBtc && <td className="whitespace-nowrap py-3 pl-3 pr-5 text-right"><Chenh ghe={d.gheThuong} xacNhan={d.xacNhan?.thuong} /></td>}
                </tr>
              ))}
              <tr className="border-t border-ivory-deep text-ink-muted">
                <td className="px-5 py-3">Ghế dự phòng</td>
                <td className="px-3 py-3">X12</td>
                <td className="px-3 py-3 text-right">{so(SUC_CHUA.gheDuPhong)}</td>
                <td colSpan={laBtc ? 2 : 1} />
                <td className="border-l border-ivory-deep" colSpan={laBtc ? 4 : 3} />
              </tr>
              <tr className="border-t border-ivory-deep bg-ivory/50 font-medium">
                <td className="px-5 py-3 text-ink">Tổng</td>
                <td className="px-3 py-3" />
                <td className="px-3 py-3 text-right">{so(SUC_CHUA.gheXuongCa)}</td>
                <td className="px-3 py-3 text-right">{duSoLieu ? so(tong.xnVip) : "-"}</td>
                {laBtc && <td className="whitespace-nowrap px-3 py-3 text-right"><Chenh ghe={SUC_CHUA.gheXuongCa} xacNhan={duSoLieu ? tong.xnVip : null} /></td>}
                <td className="border-l border-ivory-deep px-3 py-3" />
                <td className="px-3 py-3 text-right">{so(SUC_CHUA.gheBanDai)}</td>
                <td className={`py-3 text-right ${laBtc ? "px-3" : "pl-3 pr-5"}`}>{duSoLieu ? so(tong.xnThuong) : "-"}</td>
                {laBtc && <td className="whitespace-nowrap py-3 pl-3 pr-5 text-right"><Chenh ghe={SUC_CHUA.gheBanDai} xacNhan={duSoLieu ? tong.xnThuong : null} /></td>}
              </tr>
            </tbody>
          </table>
        </div>

        {ngoaiSoDo.length > 0 && (
          <p className="border-t border-ivory-deep px-5 py-3 text-xs text-ink-muted">
            Chưa có khu trên sơ đồ: {ngoaiSoDo.map((n) => `${n.ten} (${so(n.thiep)} thiệp, ${so(n.xacNhan)} xác nhận)`).join("; ")}.
          </p>
        )}
      </div>
    </div>
  );
}

function The({ nhan, gt, phu, canhBao }: { nhan: string; gt: string; phu: string; canhBao?: boolean }) {
  return (
    <div className="card p-4 lg:p-5">
      <div className="text-[11px] uppercase tracking-wider text-ink-muted">{nhan}</div>
      <div className="mt-1 font-display text-2xl text-ink lg:text-3xl">{gt}</div>
      <div className={`mt-0.5 text-[11px] ${canhBao ? "font-medium text-brand" : "text-ink-muted"}`}>{phu}</div>
    </div>
  );
}
