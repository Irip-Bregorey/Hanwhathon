import * as THREE from 'three';

// A solid beveled heart has real depth, including when viewed from behind.
export function createFavoriteMarkers(room, floorId, favorites, reducedMotion = false) {
  const shape = new THREE.Shape();
  shape.moveTo(0, .22);
  shape.bezierCurveTo(-.22, .58, -.62, .45, -.53, .1);
  shape.bezierCurveTo(-.48, -.1, -.2, -.32, 0, -.52);
  shape.bezierCurveTo(.2, -.32, .48, -.1, .53, .1);
  shape.bezierCurveTo(.62, .45, .22, .58, 0, .22);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: .24, bevelEnabled: true, bevelThickness: .07, bevelSize: .05,
    bevelSegments: 4, steps: 1, curveSegments: 24,
  });
  geometry.translate(0, 0, -.12);
  const material = new THREE.MeshStandardMaterial({ color: '#ff6a13', roughness: .65, metalness: 0 });
  const markers = room.booths.map(booth => {
    const heart = new THREE.Mesh(geometry, material);
    heart.scale.setScalar(.5);
    heart.position.set(booth.x, 5.1, booth.z);
    room.group.add(heart);
    return { booth, heart };
  });
  function sync() { markers.forEach(({ booth, heart }) => { heart.visible = favorites.has(floorId, booth); }); }
  sync();
  const unsubscribe = favorites.subscribe(sync);
  return { update(now) {
    if (reducedMotion) return;
    markers.forEach(({ heart }, index) => {
      if (!heart.visible) return;
      heart.position.y = 5.1 + Math.sin(now * .0015 + index) * .12;
      heart.rotation.y = now * .0004;
    });
  }, dispose() {
    unsubscribe();
    markers.forEach(({ heart }) => room.group.remove(heart));
    material.dispose();
    geometry.dispose();
  } };
}
