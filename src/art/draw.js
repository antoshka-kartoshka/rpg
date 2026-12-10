/** Низкоуровневые помощники пиксельного рисования (без зависимостей от DOM-фреймворков). */
export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}
export const px = (ctx, x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
/** Пиксельная окружность через построчные отрезки. */
export function circle(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r - y * y));
    ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1);
  }
}
export function ellipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const w = Math.floor(rx * Math.sqrt(1 - (y * y) / (ry * ry)));
    ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1);
  }
}
/** Шумовые крапинки детерминированным ГПСЧ. */
export function speckle(ctx, x, y, w, h, rng, colors, count) {
  for (let i = 0; i < count; i++) {
    const sx = x + Math.floor(rng() * w), sy = y + Math.floor(rng() * h);
    px(ctx, sx, sy, 1, 1, colors[Math.floor(rng() * colors.length)]);
  }
}
export function outlineRect(ctx, x, y, w, h, color) {
  px(ctx, x, y, w, 1, color); px(ctx, x, y + h - 1, w, 1, color);
  px(ctx, x, y, 1, h, color); px(ctx, x + w - 1, y, 1, h, color);
}
