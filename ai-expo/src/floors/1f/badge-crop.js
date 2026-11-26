export const portraitRatio = 4 / 5;
export const initialCrop = Object.freeze({ x: .5, y: .38, zoom: 1 });

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function portraitCrop(width, height, { x, y, zoom } = initialCrop) {
  const scale = clamp(zoom, 1, 2);
  const cropWidth = Math.min(width, height * portraitRatio) / scale;
  const cropHeight = cropWidth / portraitRatio;
  const roomX = Math.max(0, width - cropWidth);
  const roomY = Math.max(0, height - cropHeight);
  return {
    x: roomX * clamp(x, 0, 1),
    y: roomY * clamp(y, 0, 1),
    width: cropWidth,
    height: cropHeight,
    roomX,
    roomY,
  };
}
