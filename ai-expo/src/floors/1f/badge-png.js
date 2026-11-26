const signature = [137, 80, 78, 71, 13, 10, 26, 10];
const physicalDimensions = 0x70485973;
const imageHeader = 0x49484452;
const imageEnd = 0x49454e44;

function densityChunk(pixelsPerMetre) {
  const bytes = new Uint8Array(21);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, 9);
  view.setUint32(4, physicalDimensions);
  view.setUint32(8, pixelsPerMetre);
  view.setUint32(12, pixelsPerMetre);
  view.setUint8(16, 1);
  let crc = 0xffffffff;
  for (const byte of bytes.subarray(4, 17)) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  view.setUint32(17, crc ^ 0xffffffff);
  return bytes;
}

export function withPrintDensity(bytes, pixelsPerMetre) {
  if (!signature.every((byte, index) => bytes[index] === byte)) throw new Error('Invalid PNG signature');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const parts = [bytes.subarray(0, 8)];
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const type = view.getUint32(offset + 4);
    const end = offset + view.getUint32(offset) + 12;
    if (end > bytes.length || (offset === 8 && type !== imageHeader)) break;
    if (type !== physicalDimensions) parts.push(bytes.subarray(offset, end));
    if (type === imageHeader) parts.push(densityChunk(pixelsPerMetre));
    if (type === imageEnd) return new Blob(parts, { type: 'image/png' });
    offset = end;
  }
  throw new Error('Incomplete PNG');
}

export async function makeBadgeDownload(canvas, pixelsPerMetre) {
  const encoded = await new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png');
  });
  const png = withPrintDensity(new Uint8Array(await encoded.arrayBuffer()), pixelsPerMetre);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(png);
  });
}
