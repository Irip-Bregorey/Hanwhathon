import * as THREE from 'three';

const ribbonProfile = [
  [.38, .5], [-.38, .5], [-.48, .38], [-.5, .2], [-.5, -.2], [-.48, -.38],
  [-.38, -.5], [.38, -.5], [.48, -.38], [.5, -.2], [.5, .2], [.48, .38],
];

function makeRibbon({ radii, width, twist, colors }) {
  const [radiusX, radiusY] = radii;
  const [enamel, rim, reflection] = colors.map(color => new THREE.Color(color));
  const positions = [];
  const vertexColors = [];
  const indices = [];
  const sections = 120;
  const sides = ribbonProfile.length;

  for (let section = 0; section < sections; section++) {
    const angle = section / sections * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const radial = new THREE.Vector2(cos / radiusX, sin / radiusY).normalize();
    const roll = .54 + .96 * Math.sin(angle + twist);
    const span = width * (1 + .16 * Math.cos(angle - twist));
    const reflectedLight = Math.pow(Math.max(0, Math.cos(angle - .95)), 9);

    for (const [across, depth] of ribbonProfile) {
      const offset = across * span * Math.cos(roll) - depth * .068 * Math.sin(roll);
      positions.push(
        radiusX * cos + radial.x * offset,
        radiusY * sin + radial.y * offset,
        .16 * Math.sin(2 * angle + twist) + across * span * Math.sin(roll) + depth * .068 * Math.cos(roll),
      );
      const edge = Math.max(0, (Math.abs(across) - .38) / .12);
      enamel.clone().lerp(rim, edge * .62).lerp(reflection, reflectedLight * .34)
        .toArray(vertexColors, vertexColors.length);
    }

    for (let side = 0; side < sides; side++) {
      const corner = section * sides + side;
      const nextSection = ((section + 1) % sections) * sides;
      const nextSide = (side + 1) % sides;
      indices.push(corner, nextSection + side, nextSection + nextSide,
        corner, nextSection + nextSide, section * sides + nextSide);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(vertexColors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    metalness: .22,
    roughness: .25,
    clearcoat: .8,
    clearcoatRoughness: .16,
    emissive: enamel,
    emissiveIntensity: .24,
  }));
}

export function addRibbonSculpture(group, block) {
  const x = -2.55;
  const z = -1.5;
  const stone = '#ad9786';
  // Two boxes inside the elliptical plinth give the existing pathfinder a close footprint.
  block(x, .12, z, 5.3, .24, 2.15, stone);
  block(x, .12, z, 3.6, .24, 3.45, stone);

  const sculpture = new THREE.Group();
  sculpture.name = '1f-ribbon-sculpture';
  sculpture.position.set(x, 0, z);
  group.add(sculpture);

  for (const [radius, height, y, material] of [
    [3.02, .09, .05, new THREE.MeshStandardMaterial({
      color: '#ffd09a', emissive: '#ff9b37', emissiveIntensity: 1.24,
    })],
    [3.08, .31, .245, new THREE.MeshStandardMaterial({ color: stone, roughness: .32 })],
  ]) {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 72), material);
    plinth.scale.z = .73;
    plinth.position.y = y;
    sculpture.add(plinth);
  }

  for (const design of [
    { radii: [2.19, 1.31], width: .47, twist: 2.3, colors: ['#ff690d', '#ffd595', '#fff0c1'],
      center: [-.45, 3.22, .24], rotation: [-.53, .25, .61] },
    { radii: [1.92, 1.23], width: .4, twist: 1.1, colors: ['#ffd08a', '#fff0ca', '#fff8e0'],
      center: [.66, 2.52, -.47], rotation: [.62, -.36, .08] },
    { radii: [1.53, 1.35], width: .39, twist: -.24, colors: ['#ed8a59', '#ffc599', '#ffe8ba'],
      center: [.15, 1.69, .43], rotation: [-.32, .57, .32] },
  ]) {
    const ribbon = makeRibbon(design);
    ribbon.position.set(...design.center);
    ribbon.rotation.set(...design.rotation, 'ZYX');
    sculpture.add(ribbon);
  }
}
