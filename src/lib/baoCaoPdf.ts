// Ban bao cao PDF cua trang Bang dieu khien. So lieu lay tu lib/bangDieuKhien.ts (dung chung voi trang web),
// file nay chi lo trinh bay. Moi trang deu ghi thoi gian xuat o chan trang.
import path from "path";
import PdfPrinter from "pdfmake";
import type { Content, ContentTable, TableCell, TDocumentDefinitions } from "pdfmake/interfaces";
import type { BangDieuKhien } from "./bangDieuKhien";
import { NHAN_TRANG_THAI, SU_KIEN, TRANG_THAI } from "./constants";
import { dinhDangTien } from "./format";

const THU_MUC = path.join(process.cwd(), "src", "assets", "bao-cao");
const MAU = { do: "#b5303a", muc: "#1a1613", vua: "#3b352e", nhat: "#6b6255", nen: "#f6f4f3", vien: "#e2dbd6" };

let mayIn: PdfPrinter | null = null;
function layMayIn() {
  if (!mayIn) {
    mayIn = new PdfPrinter({
      BeVietnamPro: {
        normal: path.join(THU_MUC, "BeVietnamPro_400Regular.ttf"),
        bold: path.join(THU_MUC, "BeVietnamPro_600SemiBold.ttf"),
        italics: path.join(THU_MUC, "BeVietnamPro_400Regular_Italic.ttf"),
        bolditalics: path.join(THU_MUC, "BeVietnamPro_600SemiBold_Italic.ttf"),
      },
    });
  }
  return mayIn;
}

const so = (n: number) => n.toLocaleString("vi-VN");
const pt = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "-");

// Thoi gian theo gio Viet Nam, dang "14:05 ngày 30/11/2026"
export function thoiGianXuat(luc: Date): { hien: string; tenFile: string } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
      .formatToParts(luc)
      .map((x) => [x.type, x.value])
  );
  return { hien: `${p.hour}:${p.minute} ngày ${p.day}/${p.month}/${p.year}`, tenFile: `${p.year}${p.month}${p.day}-${p.hour}${p.minute}` };
}

// Bang ke ngang mong, khong ke doc, dong tieu de co nen
const KE_BANG = {
  hLineWidth: () => 0.5,
  vLineWidth: () => 0,
  hLineColor: () => MAU.vien,
  paddingLeft: () => 5,
  paddingRight: () => 5,
  paddingTop: () => 3.5,
  paddingBottom: () => 3.5,
  fillColor: (i: number) => (i === 0 ? MAU.nen : null),
};
const dau = (text: string, phai = false): TableCell => ({ text, bold: true, fontSize: 7.5, color: MAU.nhat, alignment: phai ? "right" : "left" });
const oSo = (text: string | number, them: Record<string, unknown> = {}): TableCell => ({ text: typeof text === "number" ? so(text) : text, alignment: "right", ...them });
// O so sanh thuc te voi muc tieu: so thuc te, dong duoi la muc tieu va % dat
const soSanh = (thucTe: number, mucTieu: number, tien = false, dam = false): TableCell => {
  const hien = (n: number) => (tien ? dinhDangTien(n) : so(n));
  return {
    stack: [
      { text: tien && !thucTe ? "-" : hien(thucTe), bold: dam },
      ...(mucTieu > 0 ? [{ text: `/ ${hien(mucTieu)} · ${pt(thucTe, mucTieu)}`, fontSize: 7, color: MAU.nhat }] : []),
    ],
    alignment: "right",
  };
};
// O so thiep: so thiep chua huy (bang Xac nhan + Khong du + Chua xac nhan); dong duoi la so thiep con giu cho so voi quota
const oThiep = (tong: number, giuCho: number, quota: number, dam = false): TableCell => ({
  stack: [{ text: so(tong), bold: dam }, ...(quota > 0 ? [{ text: `quota ${so(giuCho)} / ${so(quota)} · ${pt(giuCho, quota)}`, fontSize: 7, color: MAU.nhat }] : [])],
  alignment: "right",
});
const muc = (tieuDe: string, phu?: string): Content => ({
  stack: [
    { text: tieuDe, fontSize: 12.5, bold: true, color: MAU.do },
    ...(phu ? [{ text: phu, fontSize: 8, color: MAU.nhat, margin: [0, 2, 0, 0] as [number, number, number, number] }] : []),
  ],
  margin: [0, 16, 0, 6],
  // Danh dau la tieu de muc: khong de tieu de nam tro troi o cuoi trang (xem pageBreakBefore)
  headlineLevel: 1,
});

type DongDoiSoat = BangDieuKhien["theoNganh"];
function bangDoiSoat(tieuDe: string, dong: DongDoiSoat): ContentTable {
  const tong = dong.reduce((t, [, r]) => ({ khach: t.khach + r.khach, dangKy: t.dangKy + r.dangKy, den: t.den + r.den }), { khach: 0, dangKy: 0, den: 0 });
  return {
    table: {
      headerRows: 1,
      dontBreakRows: true,
      widths: ["*", 28, 36, 32, 28],
      body: [
        [dau(tieuDe), dau("Thiệp", true), dau("Xác nhận", true), dau("Thực tế", true), dau("Tỷ lệ", true)],
        ...(dong.length === 0 ? [[{ text: "Chưa có thiệp phát hành.", colSpan: 5, color: MAU.nhat, alignment: "center" as const }, {}, {}, {}, {}]] : []),
        ...dong.map(([k, r]) => [{ text: k }, oSo(r.khach), oSo(r.dangKy), oSo(r.den), oSo(pt(r.den, r.dangKy), { color: MAU.nhat })]),
        ...(dong.length > 1 ? [[{ text: "Tổng", bold: true }, oSo(tong.khach, { bold: true }), oSo(tong.dangKy, { bold: true }), oSo(tong.den, { bold: true }), oSo(pt(tong.den, tong.dangKy), { bold: true })]] : []),
      ],
    },
    layout: KE_BANG,
    fontSize: 8,
  };
}

function bangCoCau(tieuDe: string, tong: number, donVi: string, nhom: [string, number][], ghiChu?: string): Content {
  return {
    stack: [
      {
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: ["*", 36, 30],
          body: [
            [dau(`${tieuDe}: ${so(tong)} ${donVi}`), dau("Số", true), dau("Tỷ lệ", true)],
            ...nhom.map(([nhan, n]) => [{ text: nhan }, oSo(n), oSo(pt(n, tong), { color: MAU.nhat })]),
          ],
        },
        layout: KE_BANG,
        fontSize: 8,
      },
      ...(ghiChu ? [{ text: ghiChu, fontSize: 7.5, color: MAU.nhat, margin: [0, 3, 0, 0] as [number, number, number, number] }] : []),
    ],
  };
}

export async function taoBaoCaoPdf(d: BangDieuKhien, tt: { nguoiXuat: string; phamVi: string; luc: Date }): Promise<Buffer> {
  const luc = thoiGianXuat(tt.luc).hien;
  const { CHISO, tongVenue } = d;
  const camKet = d.venues.reduce((t, v) => t + v.doanhThuCamKet, 0);

  // 6 chi so chinh, xep 3 cot x 2 hang
  const kpi = (nhan: string, giaTri: string, phu: string, noiBat = false): TableCell => ({
    stack: [
      { text: nhan.toUpperCase(), fontSize: 7, color: MAU.nhat, characterSpacing: 0.4 },
      { text: giaTri, fontSize: 18, bold: true, color: noiBat ? MAU.do : MAU.muc, margin: [0, 3, 0, 1] },
      { text: phu, fontSize: 7.5, color: MAU.nhat },
    ],
    margin: [4, 4, 4, 4],
  });
  const dsKpi = [
    kpi("Thiệp đã xác nhận", so(d.nguoiXacNhan), `ngưỡng ${so(CHISO.nguongXacNhan)} thiệp · đạt ${pt(d.nguoiXacNhan, CHISO.nguongXacNhan)}`, true),
    kpi("Thiệp đã phát hành", so(d.nguoiPhatHanh), `mục tiêu ${so(CHISO.tongKhachMucTieu)} thiệp · đạt ${pt(d.nguoiPhatHanh, CHISO.tongKhachMucTieu)}`),
    kpi("Thiệp đã check in", so(d.nguoiCheckin), `trên ${so(d.nguoiXacNhan)} thiệp đã xác nhận · ${pt(d.nguoiCheckin, d.nguoiXacNhan)}`),
    kpi("Thiệp chờ BTC duyệt", so(d.soCho), "sales đã gửi, BTC chưa duyệt"),
    kpi("Công ty được mời", so(tongVenue.soCongTy), `mục tiêu ${so(CHISO.tongCongTyMucTieu)} công ty · đạt ${pt(tongVenue.soCongTy, CHISO.tongCongTyMucTieu)}`),
    kpi("Doanh thu dự kiến", dinhDangTien(tongVenue.doanhThu), `cam kết ${dinhDangTien(camKet)} · đạt ${pt(tongVenue.doanhThu, camKet)}`),
  ];

  const bangVenue: ContentTable = {
    table: {
      headerRows: 1,
      dontBreakRows: true,
      widths: ["*", 58, 46, 80, 28, 34, 30, 38, 32],
      body: [
        [dau("Venue"), dau("Doanh thu dự kiến", true), dau("Số công ty", true), dau("Số thiệp", true), dau("Thiệp VIP", true), dau("Xác nhận", true), dau("Không dự", true), dau("Chưa xác nhận", true), dau("Check in", true)],
        ...d.dongVenue.map(({ v, r, nhan, coMucTieu }) => [
          { stack: [{ text: nhan ? `${v.ten}: ${nhan}` : v.ten }, ...(coMucTieu ? [{ text: `${v.rangeStart} đến ${v.rangeEnd}`, fontSize: 7, color: MAU.nhat }] : [])] },
          soSanh(r.doanhThu, coMucTieu ? v.doanhThuCamKet : 0, true),
          soSanh(r.soCongTy, coMucTieu ? v.mucTieuCongTy : 0),
          oThiep(r.tongThiep, r.soKhach, coMucTieu ? v.quota : 0),
          oSo(r.thiepVip),
          oSo(r.xacNhan),
          oSo(r.khongDu),
          oSo(r.chuaXacNhan),
          oSo(r.checkin),
        ]),
        [
          { text: "Tổng", bold: true },
          soSanh(tongVenue.doanhThu, camKet, true, true),
          soSanh(tongVenue.soCongTy, d.venues.reduce((t, v) => t + v.mucTieuCongTy, 0), false, true),
          oThiep(tongVenue.tongThiep, tongVenue.soKhach, d.venues.reduce((t, v) => t + v.quota, 0), true),
          oSo(tongVenue.thiepVip, { bold: true }),
          oSo(tongVenue.xacNhan, { bold: true }),
          oSo(tongVenue.khongDu, { bold: true }),
          oSo(tongVenue.chuaXacNhan, { bold: true }),
          oSo(tongVenue.checkin, { bold: true }),
        ],
      ],
    },
    layout: { ...KE_BANG, paddingLeft: () => 4, paddingRight: () => 4 },
    fontSize: 8,
  };

  const dsTrangThai = Object.keys(NHAN_TRANG_THAI)
    .filter((k) => d.demTrangThai[k])
    .sort((a, b) => d.demTrangThai[b] - d.demTrangThai[a]);
  const bangTrangThai: ContentTable = {
    table: {
      headerRows: 1,
      dontBreakRows: true,
      widths: ["*", 60, 50],
      body: [
        [dau("Trạng thái"), dau("Số thiệp", true), dau("Tỷ lệ", true)],
        ...dsTrangThai.map((k) => [{ text: NHAN_TRANG_THAI[k] }, oSo(d.demTrangThai[k]), oSo(pt(d.demTrangThai[k], d.tongThiep), { color: MAU.nhat })]),
        [{ text: "Tổng thiệp trong hệ thống", bold: true }, oSo(d.tongThiep, { bold: true }), oSo("100%", { bold: true })],
      ],
    },
    layout: KE_BANG,
    fontSize: 8.5,
  };

  const namTruoc: Content[] = [];
  if (d.tkNamTruoc.length > 0) {
    const o2 = (n: number, tren: number, ghi: string, noiBat = false): TableCell => ({
      stack: [
        { text: so(n), bold: noiBat && n > 0, color: noiBat && n > 0 ? MAU.do : MAU.muc },
        { text: tren ? `${pt(n, tren)} ${ghi}` : "-", fontSize: 7, color: MAU.nhat },
      ],
      alignment: "right",
    });
    const dong: TableCell[][] = [];
    for (const t of d.tkNamTruoc) {
      for (const dv of ["khach", "congTy"] as const) {
        dong.push([
          { text: dv === "khach" ? String(t.nam) : "", bold: true, fontSize: 10 },
          { text: dv === "khach" ? "Khách" : "Công ty", color: MAU.vua },
          oSo(t.duocMoi[dv]),
          o2(t.daDen[dv], t.duocMoi[dv], "số được mời"),
          o2(t.moiLai[dv], t.duocMoi[dv], "số được mời"),
          o2(t.moiLaiDaDen[dv], t.daDen[dv], "số đã đến"),
          o2(t.denChuaMoi[dv], t.daDen[dv], "số đã đến", true),
        ]);
      }
    }
    const cc = d.coCau;
    namTruoc.push(
      muc("So với khách các năm trước", "Mỗi con số ghi cả số khách và số công ty. Phần trăm ghi rõ tính trên nhóm nào."),
      { text: "A. Khách các năm trước: đã đến bao nhiêu, năm nay mời lại bao nhiêu", fontSize: 8.5, bold: true, color: MAU.vua, margin: [0, 0, 0, 4] },
      {
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: [34, 44, 48, "*", "*", "*", "*"],
          body: [[dau("Năm"), dau("Đơn vị"), dau("Được mời", true), dau("Đã đến", true), dau("Năm nay mời lại", true), dau("Đã đến và được mời lại", true), dau("Đã đến, năm nay chưa mời", true)], ...dong],
        },
        layout: KE_BANG,
        fontSize: 8.5,
      },
      { text: "B. Khách năm nay: cũ hay mới", fontSize: 8.5, bold: true, color: MAU.vua, margin: [0, 12, 0, 4] },
      {
        columns: [
          bangCoCau(
            "Theo khách",
            cc.tongKhach,
            "khách",
            [
              ["Khách cũ, lần gần nhất có đến", cc.khach.den],
              ["Khách cũ, lần gần nhất mời nhưng không đến", cc.khach.khongDen],
              ["Người mới của công ty đã từng được mời", cc.khach.congTy],
              ["Khách mới hoàn toàn (cả công ty chưa từng mời)", cc.khach.moi],
            ],
            cc.chuaCoTen > 0 ? `Chưa tính ${so(cc.chuaCoTen)} thiệp khách đi kèm chưa có tên.` : undefined
          ),
          bangCoCau(
            "Theo công ty",
            cc.tongCongTy,
            "công ty",
            [
              ["Công ty cũ, đã từng có khách đến", cc.congTy.den],
              ["Công ty cũ, từng được mời nhưng chưa đến", cc.congTy.khongDen],
              ["Công ty mới hoàn toàn", cc.congTy.moi],
            ],
            cc.khongGhiCongTy > 0 ? `${so(cc.khongGhiCongTy)} khách không ghi công ty nên không tính vào đây.` : undefined
          ),
        ],
        columnGap: 14,
      },
      {
        text: [
          { text: "Cách tính. ", bold: true, color: MAU.vua },
          "Khách các năm trước là khách chính trong file check in từng năm, không tính người đi kèm. Khách năm nay là mỗi thiệp chưa hủy, gồm cả khách đi kèm đã có tên. Hai dòng được coi là cùng một người khi trùng số điện thoại, hoặc trùng tên và công ty. Công ty được nhận theo tên đã bỏ loại hình (Công ty, TNHH, Cổ phần...) hoặc mã CORP, nên các cách viết khác nhau của một công ty được gộp làm một; vì vậy số công ty ở đây có thể thấp hơn số ở bảng Theo venue. Công ty tính là đã đến khi có ít nhất một khách của công ty đó đến.",
        ],
        fontSize: 7.5,
        color: MAU.nhat,
        margin: [0, 8, 0, 0],
      }
    );
  }

  const doc: TDocumentDefinitions = {
    pageSize: "A4",
    pageMargins: [36, 36, 36, 44],
    defaultStyle: { font: "BeVietnamPro", fontSize: 9, color: MAU.muc, lineHeight: 1.15 },
    info: { title: `Báo cáo Bảng điều khiển Capella 20 năm, xuất lúc ${luc}`, author: "Hệ thống khách mời Capella 20 năm" },
    // Tieu de muc roi vao phan cuoi trang (khong con du cho cho bang ben duoi) thi day sang trang sau, di cung bang cua no
    pageBreakBefore: (nut) => nut.headlineLevel === 1 && (nut.startPosition?.verticalRatio ?? 0) > 0.84,
    // Chan moi trang: thoi gian xuat va so trang
    footer: (trang: number, tong: number): Content => ({
      columns: [
        { text: `Capella 20 năm · Báo cáo Bảng điều khiển · Xuất lúc ${luc} (giờ Việt Nam)`, fontSize: 7.5, color: MAU.nhat },
        { text: `Trang ${trang} / ${tong}`, fontSize: 7.5, color: MAU.nhat, alignment: "right", width: 60 },
      ],
      margin: [36, 14, 36, 0],
    }),
    content: [
      { text: "CAPELLA HOLDINGS · 20 NĂM", fontSize: 8, bold: true, color: MAU.do, characterSpacing: 1.2 },
      { text: "Báo cáo Bảng điều khiển", fontSize: 20, bold: true, margin: [0, 4, 0, 2] },
      { text: `Dạ tiệc tri ân và kỷ niệm 20 năm Capella Holdings · ${SU_KIEN.ngay} · Grand Ballroom, ${SU_KIEN.diaDiem}`, fontSize: 9, color: MAU.vua },
      {
        table: {
          widths: [185, "*", "*"],
          body: [
            [
              { stack: [{ text: "THỜI GIAN XUẤT BÁO CÁO", fontSize: 7, color: MAU.nhat, characterSpacing: 0.4 }, { text: `${luc} (giờ Việt Nam)`, bold: true, margin: [0, 2, 0, 0] }] },
              { stack: [{ text: "NGƯỜI XUẤT", fontSize: 7, color: MAU.nhat, characterSpacing: 0.4 }, { text: tt.nguoiXuat, bold: true, margin: [0, 2, 0, 0] }] },
              { stack: [{ text: "PHẠM VI SỐ LIỆU", fontSize: 7, color: MAU.nhat, characterSpacing: 0.4 }, { text: tt.phamVi, bold: true, margin: [0, 2, 0, 0] }] },
            ],
          ],
        },
        layout: { hLineWidth: () => 0, vLineWidth: () => 0, fillColor: () => MAU.nen, paddingLeft: () => 9, paddingRight: () => 9, paddingTop: () => 7, paddingBottom: () => 7 },
        margin: [0, 10, 0, 0],
      },
      { text: "Mỗi khách một thiệp, kể cả khách đi kèm, nên số thiệp là số người được mời. Số công ty đếm riêng: một công ty có thể có nhiều thiệp. Số liệu là của thời điểm xuất báo cáo.", fontSize: 8, color: MAU.nhat, margin: [0, 8, 0, 0] },

      muc("Chỉ số chính"),
      {
        table: { widths: ["*", "*", "*"], body: [dsKpi.slice(0, 3), dsKpi.slice(3, 6)] },
        layout: { hLineWidth: () => 0.5, vLineWidth: () => 0.5, hLineColor: () => MAU.vien, vLineColor: () => MAU.vien, paddingLeft: () => 6, paddingRight: () => 6, paddingTop: () => 5, paddingBottom: () => 5 },
      },

      muc(
        "Theo venue",
        "Thực tế so với KPI. Doanh thu dự kiến cộng theo công ty (mỗi công ty tính một lần), không tính thiệp đã hủy. Số thiệp là mọi thiệp chưa hủy, Số thiệp VIP nằm trong đó. Holdings tách làm hai dòng: Khách (tính KPI) và Nhân sự nội bộ (công ty Capella Holdings)."
      ),
      bangVenue,
      {
        text: [
          { text: "Xác nhận + Không dự + Chưa xác nhận = Số thiệp. ", bold: true, color: MAU.vua },
          "Xác nhận là khách sẽ tham dự. Chưa xác nhận gồm cả thiệp nháp và chờ duyệt. Dòng quota dưới Số thiệp chỉ tính thiệp còn giữ chỗ, không tính khách đã báo không dự.",
          ...((d.demTrangThai[TRANG_THAI.DA_HUY] || 0) > 0
            ? [` ${so(d.tongThiep)} thiệp trong hệ thống trừ ${so(d.demTrangThai[TRANG_THAI.DA_HUY] || 0)} đã hủy còn ${so(tongVenue.tongThiep)} thiệp ở bảng này.`]
            : []),
        ],
        fontSize: 7.5,
        color: MAU.nhat,
        margin: [0, 4, 0, 0],
      },

      muc("Phân bổ theo trạng thái", `${so(d.tongThiep)} thiệp trong hệ thống${d.soKhongHieuLuc > 0 ? `, trong đó ${so(d.tongThiep - d.soKhongHieuLuc)} còn hiệu lực` : ""}.`),
      { columns: [{ ...bangTrangThai, width: 300 }, { text: "" }] },
      {
        text:
          "Bảng này đếm theo trạng thái của cả thiệp, tính đủ số người trên thiệp." +
          (d.trongThiepXacNhan.thiep > d.trongThiepXacNhan.xacNhan
            ? ` ${so(d.trongThiepXacNhan.thiep)} thiệp đã xác nhận (Tham dự, Đã check in, Vắng mặt) gồm ${so(d.trongThiepXacNhan.xacNhan)} người xác nhận sẽ dự (bằng cột Xác nhận ở bảng Theo venue)` +
              (d.trongThiepXacNhan.khongDu > 0 ? `, ${so(d.trongThiepXacNhan.khongDu)} người cùng thiệp báo không dự` : "") +
              (d.trongThiepXacNhan.chua > 0 ? `, ${so(d.trongThiepXacNhan.chua)} người cùng thiệp chưa trả lời` : "") +
              ". Đó là các thiệp mời 2 người mà mới một người xác nhận."
            : ""),
        fontSize: 7.5,
        color: MAU.nhat,
        margin: [0, 4, 0, 0],
      },

      muc(
        "Đối soát xác nhận và thực tế",
        `Chỉ tính thiệp đã phát hành. Tỷ lệ tham dự = người thực tế đến / người đã xác nhận tham dự. Check in bằng QR: ${so(d.soQR)} lượt, thủ công: ${so(d.soThuCong)} lượt.`
      ),
      { columns: [bangDoiSoat("Theo ngành hàng", d.theoNganh), bangDoiSoat("Theo người phụ trách", d.theoSales)], columnGap: 14 },

      ...namTruoc,
    ],
  };

  const pdf = layMayIn().createPdfKitDocument(doc);
  return new Promise<Buffer>((xong, loi) => {
    const manh: Buffer[] = [];
    pdf.on("data", (c: Buffer) => manh.push(c));
    pdf.on("end", () => xong(Buffer.concat(manh)));
    pdf.on("error", loi);
    pdf.end();
  });
}
