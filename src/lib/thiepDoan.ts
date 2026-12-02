// Thiep doan: thiep ghi ten mot to chuc, khong ghi ho ten va chuc danh tung nguoi.
// Nhan ra thiep doan theo truong nhomKhachMoi cua khach.
export const NHOM_THIEP_DOAN = "Thiệp đoàn";

// Ten nguoi va ten cong ty giong nhau (thiep doan): chi hien mot lan
export function congTyKhacTen(hoTen: string, congTy: string | null | undefined): string | null {
  const c = (congTy || "").trim();
  return c && c.toLocaleLowerCase("vi") !== hoTen.trim().toLocaleLowerCase("vi") ? c : null;
}
