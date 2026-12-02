// Dong goi nhieu file thanh mot file zip ngay tren trinh duyet, khong nen (hinh JPG von da nen san).
// Du de tai mot loat thiep ve mot lan; khong can them thu vien.

let BANG_CRC: Uint32Array | null = null;
function crc32(d: Uint8Array): number {
  if (!BANG_CRC) {
    BANG_CRC = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      BANG_CRC[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < d.length; i++) c = BANG_CRC[(c ^ d[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function taoZip(files: { ten: string; duLieu: Uint8Array }[]): Blob {
  const maHoa = new TextEncoder();
  const luc = new Date();
  const gio = (luc.getHours() << 11) | (luc.getMinutes() << 5) | (luc.getSeconds() >> 1);
  const ngay = ((luc.getFullYear() - 1980) << 9) | ((luc.getMonth() + 1) << 5) | luc.getDate();
  const phan: Uint8Array[] = [];
  const mucLuc: Uint8Array[] = [];
  let viTri = 0;
  for (const f of files) {
    const ten = maHoa.encode(f.ten);
    const crc = crc32(f.duLieu);
    const co = f.duLieu.length;
    const dau = new DataView(new ArrayBuffer(30));
    dau.setUint32(0, 0x04034b50, true);
    dau.setUint16(4, 20, true); // phien ban can de giai nen
    dau.setUint16(6, 0x0800, true); // ten file ma hoa UTF-8
    dau.setUint16(8, 0, true); // khong nen
    dau.setUint16(10, gio, true);
    dau.setUint16(12, ngay, true);
    dau.setUint32(14, crc, true);
    dau.setUint32(18, co, true);
    dau.setUint32(22, co, true);
    dau.setUint16(26, ten.length, true);
    dau.setUint16(28, 0, true);
    const ml = new DataView(new ArrayBuffer(46));
    ml.setUint32(0, 0x02014b50, true);
    ml.setUint16(4, 20, true);
    ml.setUint16(6, 20, true);
    ml.setUint16(8, 0x0800, true);
    ml.setUint16(10, 0, true);
    ml.setUint16(12, gio, true);
    ml.setUint16(14, ngay, true);
    ml.setUint32(16, crc, true);
    ml.setUint32(20, co, true);
    ml.setUint32(24, co, true);
    ml.setUint16(28, ten.length, true);
    ml.setUint32(42, viTri, true);
    phan.push(new Uint8Array(dau.buffer), ten, f.duLieu);
    mucLuc.push(new Uint8Array(ml.buffer), ten);
    viTri += 30 + ten.length + co;
  }
  const coMucLuc = mucLuc.reduce((t, p) => t + p.length, 0);
  const cuoi = new DataView(new ArrayBuffer(22));
  cuoi.setUint32(0, 0x06054b50, true);
  cuoi.setUint16(8, files.length, true);
  cuoi.setUint16(10, files.length, true);
  cuoi.setUint32(12, coMucLuc, true);
  cuoi.setUint32(16, viTri, true);
  return new Blob([...phan, ...mucLuc, new Uint8Array(cuoi.buffer)] as BlobPart[], { type: "application/zip" });
}
