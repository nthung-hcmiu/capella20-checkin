// Am bao va rung cho man check in, chay tren trinh duyet. Moi ket qua mot kieu rieng de le tan khong can nhin man hinh:
// xanh mot tieng ngan, vang hai nhip, do mot tieng dai va tram.
// iPhone khong ho tro rung tren trinh duyet nen am thanh la kenh chinh; may Android co ca hai.

export type LoaiBao = "xanh" | "vang" | "do";

let ctx: AudioContext | null = null;

// Trinh duyet chi cho phat am sau khi nguoi dung cham vao trang: goi ham nay trong moi lan cham
export function moAm() {
  try {
    const AC: typeof AudioContext | undefined = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") void ctx.resume();
  } catch {}
}

function bip(c: AudioContext, luc: number, dai: number, tanSo: number, kieu: OscillatorType) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = kieu;
  o.frequency.value = tanSo;
  // Vao va ra em de khong bi tieng lup bup
  g.gain.setValueAtTime(0.0001, luc);
  g.gain.exponentialRampToValueAtTime(0.5, luc + 0.015);
  g.gain.setValueAtTime(0.5, luc + dai - 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, luc + dai);
  o.connect(g).connect(c.destination);
  o.start(luc);
  o.stop(luc + dai + 0.02);
}

// Chuong bao cho sales: khach cua minh vua check in. Ba not di len, khac han tieng cua man check in.
export function baoKhachDen() {
  try {
    navigator.vibrate?.([200, 100, 200, 100, 400]);
  } catch {}
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime + 0.01;
    bip(ctx, t, 0.16, 784, "sine");
    bip(ctx, t + 0.2, 0.16, 988, "sine");
    bip(ctx, t + 0.4, 0.3, 1175, "sine");
  } catch {}
}

const RUNG: Record<LoaiBao, number | number[]> = { xanh: 80, vang: [120, 90, 120], do: 600 };

export function baoHieu(loai: LoaiBao, coAm: boolean) {
  try {
    navigator.vibrate?.(RUNG[loai]);
  } catch {}
  if (!coAm || !ctx) return;
  try {
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime + 0.01;
    if (loai === "xanh") bip(ctx, t, 0.13, 1320, "sine");
    else if (loai === "vang") {
      bip(ctx, t, 0.14, 880, "sine");
      bip(ctx, t + 0.23, 0.14, 880, "sine");
    } else bip(ctx, t, 0.6, 240, "square");
  } catch {}
}
