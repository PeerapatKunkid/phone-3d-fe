import * as THREE from "three";

// Pictures drawn with the 2D canvas API and used as textures, so there are no image files to load.

const FONT = '"Anuphan Variable", sans-serif';

function toTexture(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

// The lock screen: folded ribbons in the phone's color, with the real time and date.
export function drawLockScreen(hex: string) {
  const W = 1206;
  const H = 2622;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const hsl = { h: 0, s: 0, l: 0 };
  new THREE.Color(hex).getHSL(hsl, THREE.SRGBColorSpace);
  const hue = hsl.h * 360;
  const sat = hsl.s < 0.08 ? 6 : Math.min(85, hsl.s * 100 + 25);
  const tone = (light: number, shift = 0) => `hsl(${hue + shift} ${sat}% ${light}%)`;

  ctx.fillStyle = tone(7);
  ctx.fillRect(0, 0, W, H);

  const ribbons = 9;
  for (let i = 0; i < ribbons; i++) {
    const t = i / (ribbons - 1);
    const top = 700 + t * 1750;
    const gradient = ctx.createLinearGradient(0, top - 500, W, top + 700);
    gradient.addColorStop(0, tone(12 + t * 10, -14));
    gradient.addColorStop(0.45, tone(38 + t * 34, t * 26));
    gradient.addColorStop(0.62, tone(24 + t * 20, 8));
    gradient.addColorStop(1, tone(6, -10));
    ctx.fillStyle = gradient;
    ctx.shadowColor = "rgb(0 0 0 / 0.55)";
    ctx.shadowBlur = 90;
    ctx.shadowOffsetY = -24;
    ctx.beginPath();
    ctx.moveTo(-100, top + 260 - t * 420);
    ctx.bezierCurveTo(W * 0.3, top - 640 + t * 260, W * 0.62, top + 520 - t * 300, W + 100, top - 330 + t * 180);
    ctx.lineTo(W + 100, H + 200);
    ctx.lineTo(-100, H + 200);
    ctx.fill();
  }
  ctx.shadowColor = "transparent";

  const now = new Date();
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.font = `500 66px ${FONT}`;
  ctx.fillText(now.toLocaleDateString("th-TH", { weekday: "long", day: "numeric", month: "long" }), W / 2, 330);
  ctx.font = `600 330px ${FONT}`;
  ctx.fillText(now.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }), W / 2, 640);

  ctx.fillStyle = "#000"; // Dynamic Island
  roundedRect(ctx, W / 2 - 185, 42, 370, 108, 54);
  ctx.fillStyle = "rgb(255 255 255 / 0.9)"; // home indicator
  roundedRect(ctx, W / 2 - 210, H - 42, 420, 15, 8);

  return toTexture(canvas);
}

// White text on a flat color, for the labels on the chip and the battery.
export function drawLabel(text: string, background: string, width: number, height: number, fontSize: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#f4f1f2";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${fontSize}px ${FONT}`;
  ctx.fillText(text, width / 2, height / 2, width * 0.86);
  return toTexture(canvas);
}
