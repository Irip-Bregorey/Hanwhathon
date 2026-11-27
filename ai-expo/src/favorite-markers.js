import * as THREE from 'three';

// Billboard hearts face the camera from every approach without becoming click targets.
export function createFavoriteMarkers(room, floorId, favorites) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.beginPath();
  ctx.moveTo(64, 111);
  ctx.bezierCurveTo(43, 93, 8, 68, 8, 39);
  ctx.bezierCurveTo(8, 9, 44, 5, 64, 30);
  ctx.bezierCurveTo(84, 5, 120, 9, 120, 39);
  ctx.bezierCurveTo(120, 68, 85, 93, 64, 111);
  ctx.fillStyle = '#ff6a13';
  ctx.fill();
  ctx.strokeStyle = '#fff9f4';
  ctx.lineWidth = 5;
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
  const markers = room.booths.map(booth => {
    const heart = new THREE.Sprite(material);
    heart.position.set(booth.x, 4.1, booth.z);
    heart.scale.set(.95, .95, 1);
    room.group.add(heart);
    return { booth, heart };
  });
  function sync() { markers.forEach(({ booth, heart }) => { heart.visible = favorites.has(floorId, booth); }); }
  sync();
  const unsubscribe = favorites.subscribe(sync);
  return { dispose() {
    unsubscribe();
    markers.forEach(({ heart }) => room.group.remove(heart));
    material.dispose();
    texture.dispose();
  } };
}
