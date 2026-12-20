// Shared accurate Chilean flag texture (white upper-right, full red bottom, blue canton + 5-point star).
export function chileanFlagTexture(T, width = 384, height = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const halfH = height / 2;
  const cantonW = height / 2;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, halfH);
  ctx.fillStyle = '#d52b1e';
  ctx.fillRect(0, halfH, width, halfH);
  ctx.fillStyle = '#0039a6';
  ctx.fillRect(0, 0, cantonW, halfH);
  // White 5-point star centered in the blue canton
  const cx = cantonW / 2;
  const cy = halfH / 2;
  const outerR = halfH * 0.25;
  const innerR = outerR * Math.sin(Math.PI / 10) / Math.sin(3 * Math.PI / 10);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
