// So do cho ngoi theo don vi (venue): chi chia khu cho nhom khach cua tung don vi, KHONG xep ghe cho tung khach.
// VIP ngoi ban xuong ca quanh san khau, khach thuong ngoi ban dai cua don vi minh.
// Nguon: ban ve PA D 712 cho, R31 ngay 29/11/2026. Toa do la pt tren trang PDF A1 (goc tren trai), ty le 1:100.
// File nay khong dung den CSDL nen dung duoc ca o trinh duyet.

export const SO_DO = {
  phuongAn: "Phương án D, 712 chỗ",
  banVe: "bản vẽ R31 ngày 29/11/2026",
  // Khung nhin: vua du cac ban, co le cho nhan huong va nhan khoi
  khung: { x: 190, y: 325, rong: 1450, cao: 895 },
  // San khau tron o giua, nam giua 4 cum xuong ca
  sanKhau: { x: 915, y: 764.4, r: 118 },
};

export type KhuNgoi = "vip" | "thuong";
export type Hop = [number, number, number, number]; // x0, y0, x1, y1

export interface BanNgoi {
  id: string;
  ten: string; // ten hien thi, vd "A1", "D4 bắc", "X12"
  loai: "dai" | "xuongCa";
  khu: KhuNgoi;
  khoi: string; // A, B, C, D hoac X
  so: number; // hang cua ban dai (1 o phia bac, 7 o phia nam) hoac so cua ban xuong ca
  canh: "bac" | "nam" | null; // ban dai chia doi: moi don vi mot canh
  ghe: number;
  hop: Hop;
  // Ghe cua tung don vi tren ban nay, theo ma venue. donVi = null la ghe du phong chua giao cho ai.
  chia: { donVi: string | null; ghe: number }[];
}

// Ten viet tat cua don vi ghi tren so do (ma venue trong CSDL -> viet tat)
export const VIET_TAT: Record<string, string> = {
  RIVERSIDE: "RP", GALLERY: "GH", PARKVIEW: "PV", BOD: "HD", CHILL: "CH", CLARIS: "CP", CHLOE: "CG",
};

// 4 khoi ban dai, moi khoi 7 hang. Ban ve khong danh so ban dai: ten ban = khoi + hang.
const COT_KHOI: Record<string, [number, number]> = {
  A: [220.8, 429.6], B: [469.2, 675.6], C: [1154.4, 1360.8], D: [1400.4, 1606.8],
};
const HANG: [number, number][] = [
  [456.0, 511.2], [552.0, 607.2], [646.8, 702.0], [741.6, 796.8], [835.2, 890.4], [930.0, 985.2], [1024.8, 1080.0],
];
// Don vi cua tung hang trong khoi. Mot ma: ca ban 22 ghe. Hai ma [bac, nam]: chia doi, moi canh 11 ghe.
const CHIA_BAN_DAI: Record<string, (string | [string, string])[]> = {
  A: ["RIVERSIDE", "RIVERSIDE", "RIVERSIDE", "RIVERSIDE", "RIVERSIDE", "RIVERSIDE", "RIVERSIDE"],
  B: ["RIVERSIDE", "RIVERSIDE", "RIVERSIDE", "RIVERSIDE", "RIVERSIDE", "RIVERSIDE", "RIVERSIDE"],
  C: ["GALLERY", "GALLERY", "GALLERY", "GALLERY", ["GALLERY", "BOD"], "BOD", "BOD"],
  D: ["RIVERSIDE", "RIVERSIDE", "RIVERSIDE", ["RIVERSIDE", "CHLOE"], ["CLARIS", "CHILL"], "PARKVIEW", "PARKVIEW"],
};

// 12 ban xuong ca 8 ghe, ngoi mot phia huong san khau, chia 4 cum. So ban theo nhan trong ban ve (danh tu trong ra ngoai).
const COT_XUONG_CA = { tay: [735.6, 894.0], dong: [936.0, 1094.4] } as const;
const HANG_BAC: [number, number][] = [[386.4, 458.4], [460.8, 528.0], [528.0, 592.8]];
const HANG_NAM: [number, number][] = [[936.0, 1003.2], [1003.2, 1080.0], [1080.0, 1161.6]];
const XUONG_CA: { so: number; cot: keyof typeof COT_XUONG_CA; hang: [number, number]; chia: BanNgoi["chia"] }[] = [
  { so: 3, cot: "tay", hang: HANG_BAC[0], chia: [{ donVi: "RIVERSIDE", ghe: 8 }] },
  { so: 2, cot: "tay", hang: HANG_BAC[1], chia: [{ donVi: "RIVERSIDE", ghe: 8 }] },
  { so: 1, cot: "tay", hang: HANG_BAC[2], chia: [{ donVi: "RIVERSIDE", ghe: 8 }] },
  { so: 6, cot: "dong", hang: HANG_BAC[0], chia: [{ donVi: "BOD", ghe: 8 }] },
  { so: 5, cot: "dong", hang: HANG_BAC[1], chia: [{ donVi: "BOD", ghe: 8 }] },
  { so: 4, cot: "dong", hang: HANG_BAC[2], chia: [{ donVi: "BOD", ghe: 8 }] },
  { so: 7, cot: "tay", hang: HANG_NAM[0], chia: [{ donVi: "RIVERSIDE", ghe: 8 }] },
  { so: 8, cot: "tay", hang: HANG_NAM[1], chia: [{ donVi: "RIVERSIDE", ghe: 8 }] },
  { so: 9, cot: "tay", hang: HANG_NAM[2], chia: [{ donVi: "PARKVIEW", ghe: 8 }] },
  { so: 10, cot: "dong", hang: HANG_NAM[0], chia: [{ donVi: "CHILL", ghe: 8 }] },
  { so: 11, cot: "dong", hang: HANG_NAM[1], chia: [{ donVi: "CHILL", ghe: 8 }] },
  // Ban chung cua cac don vi it VIP, con 4 ghe du phong
  { so: 12, cot: "dong", hang: HANG_NAM[2], chia: [{ donVi: "GALLERY", ghe: 2 }, { donVi: "CLARIS", ghe: 1 }, { donVi: "PARKVIEW", ghe: 1 }, { donVi: null, ghe: 4 }] },
];

function taoBan(): BanNgoi[] {
  const ds: BanNgoi[] = [];
  for (const [khoi, [x0, x1]] of Object.entries(COT_KHOI)) {
    CHIA_BAN_DAI[khoi].forEach((dv, i) => {
      const [y0, y1] = HANG[i];
      const so = i + 1;
      const chung = { loai: "dai" as const, khu: "thuong" as const, khoi, so };
      if (typeof dv === "string") {
        ds.push({ ...chung, id: `${khoi}${so}`, ten: `${khoi}${so}`, canh: null, ghe: 22, hop: [x0, y0, x1, y1], chia: [{ donVi: dv, ghe: 22 }] });
        return;
      }
      const giua = (y0 + y1) / 2;
      ds.push({ ...chung, id: `${khoi}${so}-bac`, ten: `${khoi}${so} bắc`, canh: "bac", ghe: 11, hop: [x0, y0, x1, giua], chia: [{ donVi: dv[0], ghe: 11 }] });
      ds.push({ ...chung, id: `${khoi}${so}-nam`, ten: `${khoi}${so} nam`, canh: "nam", ghe: 11, hop: [x0, giua, x1, y1], chia: [{ donVi: dv[1], ghe: 11 }] });
    });
  }
  for (const b of XUONG_CA) {
    const [x0, x1] = COT_XUONG_CA[b.cot];
    ds.push({
      id: `X${b.so}`, ten: `X${b.so}`, loai: "xuongCa", khu: "vip", khoi: "X", so: b.so, canh: null,
      ghe: b.chia.reduce((t, c) => t + c.ghe, 0), hop: [x0, b.hang[0], x1, b.hang[1]], chia: b.chia,
    });
  }
  return ds;
}

export const DS_BAN: BanNgoi[] = taoBan();

export const SUC_CHUA = {
  banDai: new Set(DS_BAN.filter((b) => b.loai === "dai").map((b) => b.khoi + b.so)).size,
  gheBanDai: DS_BAN.filter((b) => b.loai === "dai").reduce((t, b) => t + b.ghe, 0),
  banXuongCa: DS_BAN.filter((b) => b.loai === "xuongCa").length,
  gheXuongCa: DS_BAN.filter((b) => b.loai === "xuongCa").reduce((t, b) => t + b.ghe, 0),
  gheDuPhong: DS_BAN.flatMap((b) => b.chia).filter((c) => !c.donVi).reduce((t, c) => t + c.ghe, 0),
};

// Gom ten ban cho gon: cac hang lien nhau trong mot khoi viet thanh "A1 đến A7", ban chia doi ghi ro canh
function moTaBanDai(ds: BanNgoi[]): string {
  const phan: string[] = [];
  for (const khoi of Object.keys(COT_KHOI)) {
    const cua = ds.filter((b) => b.khoi === khoi).sort((a, b) => a.so - b.so);
    let i = 0;
    while (i < cua.length) {
      if (cua[i].canh) {
        phan.push(cua[i].ten);
        i++;
        continue;
      }
      let j = i;
      while (j + 1 < cua.length && !cua[j + 1].canh && cua[j + 1].so === cua[j].so + 1) j++;
      if (j - i >= 2) phan.push(`${cua[i].ten} đến ${cua[j].ten}`);
      else for (let k = i; k <= j; k++) phan.push(cua[k].ten);
      i = j + 1;
    }
  }
  return phan.join(", ");
}

export interface KhuDonVi {
  gheVip: number;
  gheThuong: number;
  banVip: string; // vd "X1, X2, X3, X7, X8" hoac "X9, X12 (1 ghế)"
  banThuong: string; // vd "A1 đến A7, B1 đến B7, D1 đến D3, D4 bắc"
}

// Khu vuc cua mot don vi: so ghe va ten ban o tung khu
export function khuCuaDonVi(ma: string): KhuDonVi {
  const cua = DS_BAN.map((b) => ({ b, ghe: b.chia.filter((c) => c.donVi === ma).reduce((t, c) => t + c.ghe, 0) })).filter((x) => x.ghe > 0);
  const vip = cua.filter((x) => x.b.khu === "vip").sort((a, b) => a.b.so - b.b.so);
  const thuong = cua.filter((x) => x.b.khu === "thuong");
  return {
    gheVip: vip.reduce((t, x) => t + x.ghe, 0),
    gheThuong: thuong.reduce((t, x) => t + x.ghe, 0),
    banVip: vip.map((x) => (x.ghe < x.b.ghe ? `${x.b.ten} (${x.ghe} ghế)` : x.b.ten)).join(", "),
    banThuong: moTaBanDai(thuong.map((x) => x.b)),
  };
}

// Cac ma venue co khu vuc tren so do
export const DON_VI_CO_KHU: string[] = [...new Set(DS_BAN.flatMap((b) => b.chia.map((c) => c.donVi)).filter((m): m is string => !!m))];
