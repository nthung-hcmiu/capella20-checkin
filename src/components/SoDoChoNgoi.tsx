"use client";

import { useEffect, useRef, useState } from "react";
import { DS_BAN, DU_PHONG, KHU_DU_PHONG, NOI_BO, SO_DO, SUC_CHUA, VIP_CHUNG, type BanNgoi } from "@/lib/soDo";
import type { DuLieuSoDo } from "@/lib/soDoSoLieu";

// So do chia khu theo don vi. Bam vao mot nhom (hoac mot ban) de to sang khu cua nhom do.
// "btc": hien so xac nhan cua ca don vi va so ghe thieu, du. "sales": hien khach do chinh nguoi xem phu trach.

const so = (n: number) => n.toLocaleString("vi-VN");
const TONG_GHE = SUC_CHUA.gheBanDai + SUC_CHUA.gheXuongCa;
const MAU_NHAT = "#8a8175";
// Khu chung cua VIP cac don vi: nen vang nhat, khong mang mau cua rieng don vi nao
const MAU_VIP = { nen: "#f3ead2", vien: "#b99a45", chu: "#5c4a12" };
// Ban du phong, chua chia cho don vi nao: nen trang, vien dut
const MAU_DU_PHONG = { nen: "#ffffff", vien: "#b3aaa0", chu: "#6b6255" };

// Ghe so voi so nguoi da xac nhan
function Chenh({ ghe, xacNhan }: { ghe: number; xacNhan: number | null | undefined }) {
  if (xacNhan == null) return <span className="text-ink-muted">-</span>;
  const n = ghe - xacNhan;
  if (n < 0) return <span className="font-medium text-brand">thiếu {so(-n)}</span>;
  if (n > 0) return <span className="text-ink-muted">dư {so(n)}</span>;
  return <span className="text-ink-muted">vừa đủ</span>;
}

// Ban cua nhom dang chon: ban cua chinh nhom do; chon mot don vi thi khu VIP chung cung sang
const thuocNhom = (b: BanNgoi, chon: string) => b.nhom === chon || (b.nhom === VIP_CHUNG && chon !== NOI_BO);

interface Nhom {
  ma: string;
  ten: string;
  vietTat: string;
  mau: string;
}

function VeBan({ b, nhom, chon, bam }: { b: BanNgoi; nhom: Nhom | undefined; chon: string | null; bam: (ma: string) => void }) {
  const [x0, y0, x1, y1] = b.hop;
  // Ban chia doi: hai nua sat nhau o giua de van nhin ra mot ban
  const x = x0 + 3;
  const y = y0 + (b.canh === "nam" ? 1 : 3);
  const rong = x1 - x0 - 6;
  const cao = y1 - y0 - (b.canh ? 4 : 6);
  const cx = x + rong / 2;
  const cy = y + cao / 2;
  const chung = b.nhom === VIP_CHUNG;
  const duPhong = b.nhom === DU_PHONG;
  const mauChu = chung ? MAU_VIP.chu : duPhong ? MAU_DU_PHONG.chu : "#ffffff";
  const nhan = chung ? "VIP đơn vị" : duPhong ? "Dự phòng" : nhom?.vietTat;
  return (
    <g opacity={!chon || thuocNhom(b, chon) ? 1 : 0.16} className={chung || duPhong ? undefined : "cursor-pointer"} onClick={() => !chung && nhom && bam(nhom.ma)}>
      <title>{`Bàn ${b.ten}: ${chung ? "khu chung của khách VIP các đơn vị" : duPhong ? "dự phòng, chưa chia cho đơn vị nào" : nhom?.ten || b.nhom}, ${b.ghe} ghế`}</title>
      <rect
        x={x}
        y={y}
        width={rong}
        height={cao}
        rx={6}
        fill={chung ? MAU_VIP.nen : duPhong ? MAU_DU_PHONG.nen : nhom?.mau || "#6b6255"}
        stroke={chung ? MAU_VIP.vien : duPhong ? MAU_DU_PHONG.vien : "none"}
        strokeWidth={1.5}
        strokeDasharray={duPhong ? "7 5" : undefined}
      />
      {b.canh ? (
        <text x={cx} y={cy} fontSize={15} fontWeight={600} textAnchor="middle" dominantBaseline="central" fill={mauChu} pointerEvents="none">
          {b.ten} · {nhan} · {b.ghe} ghế
        </text>
      ) : (
        <g textAnchor="middle" fill={mauChu} pointerEvents="none">
          <text x={cx} y={cy - 9} fontSize={22} fontWeight={700} dominantBaseline="central">{b.ten}</text>
          <text x={cx} y={cy + 13} fontSize={15} dominantBaseline="central" opacity={0.92}>{nhan} · {b.ghe} ghế</text>
        </g>
      )}
    </g>
  );
}

export function SoDoChoNgoi({ duLieu, cheDo, chonSan }: { duLieu: DuLieuSoDo; cheDo: "btc" | "sales"; chonSan?: string | null }) {
  const { donVi, noiBo, khuVipChung, ngoaiSoDo } = duLieu;
  const cacNhom: Nhom[] = [noiBo, ...donVi];
  const theoMa = new Map(cacNhom.map((n) => [n.ma, n]));
  const [chon, setChon] = useState<string | null>(chonSan && theoMa.has(chonSan) ? chonSan : null);
  const bam = (ma: string) => setChon((c) => (c === ma ? null : ma));
  const dvChon = donVi.find((d) => d.ma === chon);
  const laBtc = cheDo === "btc";
  const k = SO_DO.khung;

  // Dien thoai: so do rong hon man hinh. Dua khu cua nhom dang chon (hoac san khau) vao giua khung nhin.
  const khungCuon = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = khungCuon.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    // Mot don vi: can theo khu ban dai cua don vi do, khu VIP chung o giua van nam trong tam nhin
    const cua = chon ? DS_BAN.filter((b) => b.nhom === chon) : [];
    const tam = cua.length ? (Math.min(...cua.map((b) => b.hop[0])) + Math.max(...cua.map((b) => b.hop[2]))) / 2 : SO_DO.sanKhau.x;
    el.scrollTo({ left: ((tam - k.x) / k.rong) * el.scrollWidth - el.clientWidth / 2, behavior: "smooth" });
  }, [chon, k.x, k.rong]);

  // Tong: chi tinh duoc khi nguoi xem thay so lieu cua moi nhom
  const duSoLieu = !!noiBo.soLieu && donVi.every((d) => d.soLieu);
  const vipDonVi = donVi.reduce((t, d) => ({ xn: t.xn + (d.soLieu?.xacNhan.vip || 0), thiep: t.thiep + (d.soLieu?.thiep.vip || 0) }), { xn: 0, thiep: 0 });
  const thuong = donVi.reduce((t, d) => ({ xn: t.xn + (d.soLieu?.xacNhan.thuong || 0), thiep: t.thiep + (d.soLieu?.thiep.thuong || 0) }), { xn: 0, thiep: 0 });
  const nb = noiBo.soLieu;
  // Nguoi can xep cho: khong tinh nhan su noi bo khong phai VIP
  const canXep = (nb?.xacNhan.vip || 0) + vipDonVi.xn + thuong.xn;
  const tongThiep = (nb ? nb.thiep.vip + nb.thiep.thuong : 0) + vipDonVi.thiep + thuong.thiep;
  const nhanXn = laBtc ? "Xác nhận" : "Khách của tôi";
  const chiTietVip = donVi.filter((d) => d.soLieu && d.soLieu.thiep.vip > 0).map((d) => `${d.vietTat} ${so(d.soLieu!.xacNhan.vip)}`).join(" · ");

  // Mot o so nguoi xac nhan: so chinh la xac nhan, dong phu la so thiep
  const oSo = (xn: number | undefined, thiep: number | undefined) =>
    xn == null || thiep == null ? (
      <span className="text-ink-muted">-</span>
    ) : (
      <>
        <span className="text-ink">{so(xn)}</span>
        {thiep > 0 && <span className="block text-[11px] text-ink-muted">{so(thiep)} thiệp</span>}
      </>
    );
  // Cau "N xac nhan tren M thiep" cho dien thoai va o chi tiet
  const cauSo = (xn: number, thiep: number) => `${laBtc ? "" : "khách của tôi: "}${so(xn)} xác nhận trên ${so(thiep)} thiệp`;

  const khuVip = [
    { ma: NOI_BO, ten: noiBo.ten, mau: noiBo.mau, khu: noiBo.khuVip, xn: nb?.xacNhan.vip, thiep: nb?.thiep.vip, phu: "Chỉ VIP của Capella Holdings có chỗ" },
    {
      ma: null, ten: "VIP các đơn vị", mau: MAU_VIP.vien, khu: khuVipChung,
      xn: duSoLieu || !laBtc ? vipDonVi.xn : undefined, thiep: duSoLieu || !laBtc ? vipDonVi.thiep : undefined,
      phu: chiTietVip ? `Ngồi chung, không chia theo đơn vị. Xác nhận: ${chiTietVip}` : "Ngồi chung, không chia theo đơn vị",
    },
  ];

  return (
    <div className="space-y-5 lg:space-y-7">
      <div>
        <h1 className="font-display text-2xl text-ink">Sơ đồ chỗ ngồi</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Chia khu vực theo đơn vị, chưa xếp ghế cho từng khách. Khách thường ngồi bàn dài của đơn vị mình. Khách VIP của các đơn vị ngồi chung khu
          bàn xương cá {khuVipChung.ban}. Nội bộ Capella Holdings chỉ VIP có chỗ, ở {noiBo.khuVip.ban}. {SO_DO.phuongAn}, {SO_DO.banVe}.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <The nhan="Tổng số ghế" gt={so(TONG_GHE)} phu={`${SUC_CHUA.banDai + SUC_CHUA.banXuongCa} bàn`} />
        <The nhan="Bàn dài, khách thường" gt={so(SUC_CHUA.gheBanDai)} phu={`${SUC_CHUA.banDai} bàn, mỗi bàn 22 ghế`} />
        <The nhan="Bàn xương cá, VIP" gt={so(SUC_CHUA.gheXuongCa)} phu={`${so(noiBo.khuVip.ghe)} ghế nội bộ, ${so(khuVipChung.ghe)} ghế VIP đơn vị`} />
        {laBtc ? (
          <The
            nhan="Xác nhận cần xếp chỗ"
            gt={duSoLieu ? so(canXep) : "-"}
            phu={duSoLieu ? (canXep > TONG_GHE ? `thiếu ${so(canXep - TONG_GHE)} ghế` : `còn dư ${so(TONG_GHE - canXep)} ghế`) : "chỉ xem được một số đơn vị"}
            canhBao={duSoLieu && canXep > TONG_GHE}
          />
        ) : (
          <The nhan="Khách của tôi cần xếp chỗ" gt={so(canXep)} phu={`đã xác nhận, trên ${so(tongThiep)} thiệp tôi phụ trách`} />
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
          {cacNhom.map((d) => (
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

        <p className="mt-3 text-xs text-ink-muted lg:hidden">Kéo ngang để xem hết sơ đồ.</p>
        <div ref={khungCuon} className="-mx-4 mt-2 overflow-x-auto px-4 lg:mx-0 lg:mt-4 lg:px-0">
          <svg
            viewBox={`${k.x} ${k.y} ${k.rong} ${k.cao}`}
            className="h-auto w-full min-w-[860px] select-none"
            role="img"
            aria-label="Sơ đồ chia khu vực chỗ ngồi theo đơn vị"
          >
            <g fill={MAU_NHAT} textAnchor="middle" fontSize={15} letterSpacing={1.5}>
              <text x={SO_DO.sanKhau.x} y={k.y + 22}>PHÍA TRONG · KHỐI KỸ THUẬT, FOH</text>
              <text x={SO_DO.sanKhau.x} y={k.y + k.cao - 12}>PHÍA NGOÀI · SẢNH LOBBY</text>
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
              <VeBan key={b.id} b={b} nhom={theoMa.get(b.nhom)} chon={chon} bam={bam} />
            ))}
          </svg>
        </div>
        <p className="mt-3 text-xs text-ink-muted">
          Bấm vào một đơn vị hoặc một bàn để tô sáng khu của đơn vị đó. Bàn dài chia đôi thì mỗi đơn vị ngồi một cạnh: trong (phía khối kỹ thuật) hoặc ngoài (phía sảnh lobby).
          {KHU_DU_PHONG.ghe > 0 && ` Bàn viền đứt (${KHU_DU_PHONG.ban}) là bàn dự phòng, chưa chia cho đơn vị nào.`} Khu{" "}
          {khuVipChung.ban} là khu chung của khách VIP mọi đơn vị nên luôn sáng khi chọn một đơn vị.
        </p>

        {chon && (
          <div className="mt-4 rounded-xl border border-ivory-deep bg-ivory/60 p-4">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: theoMa.get(chon)?.mau }} />
              <h2 className="font-display text-lg text-ink">{theoMa.get(chon)?.ten}</h2>
            </div>
            <div className="mt-3 grid gap-3 text-sm lg:grid-cols-2">
              {chon === NOI_BO ? (
                <>
                  <ChiTiet nhan="VIP, bàn xương cá" ban={noiBo.khuVip.ban}>
                    {so(noiBo.khuVip.ghe)} ghế
                    {nb && (laBtc || nb.thiep.vip > 0) && <> · {cauSo(nb.xacNhan.vip, nb.thiep.vip)}</>}
                    {nb && laBtc && <> · <Chenh ghe={noiBo.khuVip.ghe} xacNhan={nb.xacNhan.vip} /></>}
                  </ChiTiet>
                  <ChiTiet nhan="Không phải VIP" ban="Không xếp chỗ">
                    {nb ? cauSo(nb.xacNhan.thuong, nb.thiep.thuong) : "Không xem được số liệu"}
                  </ChiTiet>
                </>
              ) : (
                dvChon && (
                  <>
                    <ChiTiet nhan="Khách VIP, bàn xương cá" ban={`${khuVipChung.ban}, ngồi chung với VIP các đơn vị khác`}>
                      {so(khuVipChung.ghe)} ghế chung
                      {dvChon.soLieu && (laBtc || dvChon.soLieu.thiep.vip > 0) && <> · {cauSo(dvChon.soLieu.xacNhan.vip, dvChon.soLieu.thiep.vip)}</>}
                    </ChiTiet>
                    <ChiTiet nhan="Khách thường, bàn dài" ban={dvChon.banDai.ban}>
                      {so(dvChon.banDai.ghe)} ghế
                      {dvChon.soLieu && (laBtc || dvChon.soLieu.thiep.thuong > 0) && <> · {cauSo(dvChon.soLieu.xacNhan.thuong, dvChon.soLieu.thiep.thuong)}</>}
                      {dvChon.soLieu && laBtc && <> · <Chenh ghe={dvChon.banDai.ghe} xacNhan={dvChon.soLieu.xacNhan.thuong} /></>}
                    </ChiTiet>
                  </>
                )
              )}
            </div>
          </div>
        )}
      </div>

      {/* Khu VIP: hai khu, khong chia theo tung don vi */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4">
          <h2 className="font-display text-lg text-ink">Khu VIP, bàn xương cá</h2>
          <p className="text-xs text-ink-muted">
            {laBtc ? "Số xác nhận đếm theo người, cập nhật theo danh sách khách hiện tại." : "Số ghế là của cả khu. Số xác nhận chỉ đếm khách do bạn phụ trách."}
          </p>
        </div>
        {khuVip.map((r) => (
          <div
            key={r.ten}
            onClick={r.ma ? () => bam(r.ma) : undefined}
            className={`flex flex-wrap items-start justify-between gap-x-6 gap-y-1 border-t border-ivory-deep px-5 py-3 ${r.ma ? "cursor-pointer hover:bg-ivory/50" : ""} ${r.ma && chon === r.ma ? "bg-ivory/70" : ""}`}
          >
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 text-sm font-medium text-ink">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: r.mau }} />
                {r.ten}
              </span>
              <div className="mt-0.5 text-xs text-ink-muted">{r.phu}</div>
            </div>
            <div className="flex shrink-0 gap-6 text-right text-sm">
              <Cot nhan="Bàn">{r.khu.ban}</Cot>
              <Cot nhan="Ghế">{so(r.khu.ghe)}</Cot>
              <Cot nhan={nhanXn}>{oSo(r.xn, r.thiep)}</Cot>
              {laBtc && <Cot nhan="Thiếu, dư"><Chenh ghe={r.khu.ghe} xacNhan={r.xn} /></Cot>}
            </div>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-4">
          <h2 className="font-display text-lg text-ink">Khách thường, bàn dài theo đơn vị</h2>
          <p className="text-xs text-ink-muted">
            {laBtc
              ? "Không tính khách VIP và nhân sự nội bộ Capella Holdings. Thiếu hoặc dư là số ghế so với số người đã xác nhận."
              : "Số ghế là của cả đơn vị. Cột khách của tôi chỉ đếm khách thường do bạn phụ trách: số người đã xác nhận và số thiệp."}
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
              <span className="mt-1 block text-xs text-ink-muted">
                {d.banDai.ban} · {so(d.banDai.ghe)} ghế
                {d.soLieu && (laBtc || d.soLieu.thiep.thuong > 0) && <> · {cauSo(d.soLieu.xacNhan.thuong, d.soLieu.thiep.thuong)}</>}
                {d.soLieu && laBtc && <> · <Chenh ghe={d.banDai.ghe} xacNhan={d.soLieu.xacNhan.thuong} /></>}
              </span>
            </button>
          ))}
          {KHU_DU_PHONG.ghe > 0 && (
            <div className="border-t border-ivory-deep px-5 py-3">
              <span className="inline-flex items-center gap-2 text-sm font-medium text-ink">
                <span className="h-2.5 w-2.5 rounded-full border border-dashed border-ink-muted" />
                Dự phòng, chưa chia
              </span>
              <span className="mt-1 block text-xs text-ink-muted">
                {KHU_DU_PHONG.ban} · {so(KHU_DU_PHONG.ghe)} ghế
              </span>
            </div>
          )}
        </div>

        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-ink-muted">
                <th className="px-5 py-3 font-medium">Đơn vị</th>
                <th className="px-3 py-3 font-medium">Bàn</th>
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
                  <td className="px-3 py-3 text-ink-soft">{d.banDai.ban}</td>
                  <td className="px-3 py-3 text-right">{so(d.banDai.ghe)}</td>
                  <td className={`py-3 text-right ${laBtc ? "px-3" : "pl-3 pr-5"}`}>{oSo(d.soLieu?.xacNhan.thuong, d.soLieu?.thiep.thuong)}</td>
                  {laBtc && <td className="whitespace-nowrap py-3 pl-3 pr-5 text-right"><Chenh ghe={d.banDai.ghe} xacNhan={d.soLieu?.xacNhan.thuong} /></td>}
                </tr>
              ))}
              {KHU_DU_PHONG.ghe > 0 && (
                <tr className="border-t border-ivory-deep align-top text-ink-muted">
                  <td className="whitespace-nowrap px-5 py-3">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full border border-dashed border-ink-muted" />
                      Dự phòng, chưa chia
                    </span>
                  </td>
                  <td className="px-3 py-3">{KHU_DU_PHONG.ban}</td>
                  <td className="px-3 py-3 text-right">{so(KHU_DU_PHONG.ghe)}</td>
                  <td className={`py-3 text-right ${laBtc ? "px-3" : "pl-3 pr-5"}`} />
                  {laBtc && <td className="py-3 pl-3 pr-5" />}
                </tr>
              )}
              <tr className="border-t border-ivory-deep bg-ivory/50 font-medium">
                <td className="px-5 py-3 text-ink">Tổng</td>
                <td className="px-3 py-3" />
                <td className="px-3 py-3 text-right">{so(SUC_CHUA.gheBanDai)}</td>
                <td className={`py-3 text-right ${laBtc ? "px-3" : "pl-3 pr-5"}`}>{duSoLieu || !laBtc ? so(thuong.xn) : "-"}</td>
                {laBtc && <td className="whitespace-nowrap py-3 pl-3 pr-5 text-right"><Chenh ghe={SUC_CHUA.gheBanDai} xacNhan={duSoLieu ? thuong.xn : null} /></td>}
              </tr>
            </tbody>
          </table>
        </div>

        {nb && nb.thiep.thuong > 0 && (
          <p className="border-t border-ivory-deep px-5 py-3 text-xs text-ink-muted">
            Không xếp chỗ: nhân sự nội bộ Capella Holdings không phải VIP, {cauSo(nb.xacNhan.thuong, nb.thiep.thuong)}.
          </p>
        )}
        {ngoaiSoDo.length > 0 && (
          <p className="border-t border-ivory-deep px-5 py-3 text-xs text-ink-muted">
            Chưa có khu trên sơ đồ: {ngoaiSoDo.map((n) => `${n.ten} (${so(n.thiep)} thiệp, ${so(n.xacNhan)} xác nhận)`).join("; ")}.
          </p>
        )}
      </div>
    </div>
  );
}

function ChiTiet({ nhan, ban, children }: { nhan: string; ban: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-ink-muted">{nhan}</div>
      <div className="mt-0.5 font-medium text-ink">{ban}</div>
      <div className="mt-0.5 text-ink-soft">{children}</div>
    </div>
  );
}

function Cot({ nhan, children }: { nhan: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-ink-muted">{nhan}</div>
      <div className="mt-0.5 text-ink">{children}</div>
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
