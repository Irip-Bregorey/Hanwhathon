import * as THREE from 'three';
import { box, sign } from '../room.js';

const colors = { ink: '#242735', ivory: '#FFF9F4', metal: '#E8CEAC', blue: '#4C94F2', orange: '#FF6A13' };

// These are 2F concept sculptures, not replicas of a specific product.
function engine(group, x, z) {
  const metal = new THREE.MeshStandardMaterial({ color: '#c6d2dc', metalness: .55, roughness: .35 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, 1.26, 24, 1, true), metal);
  body.rotation.z = Math.PI / 2;
  body.position.set(x - .45, 1.65, z);
  group.add(body);
  const hub = new THREE.Mesh(new THREE.ConeGeometry(.17, .35, 20), metal);
  hub.rotation.z = Math.PI / 2;
  hub.position.set(x + .28, 1.65, z);
  group.add(hub);
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5;
    const blade = box(x + .18, 1.65 + Math.cos(angle) * .23, z + Math.sin(angle) * .23,
      .055, .26, .06, colors.blue, group);
    blade.rotation.x = -angle;
  }
  const rocket = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .95, 20), metal);
  rocket.position.set(x + 1.05, 1.66, z);
  group.add(rocket);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.13, .3, 20),
    new THREE.MeshStandardMaterial({ color: colors.orange }));
  nose.position.set(x + 1.05, 2.28, z);
  group.add(nose);
  for (const side of [-1, 1]) box(x + 1.05 + side * .17, 1.28, z, .14, .25, .08, colors.orange, group);
}

function satellite(group, x, z) {
  const core = box(x, 1.78, z, .62, .62, .55, colors.metal, group);
  core.rotation.y = -.22;
  for (const side of [-1, 1]) {
    box(x + side * .72, 1.78, z, .86, .045, .72, '#214876', group);
    for (let cell = 0; cell < 3; cell++) {
      box(x + side * .72 + (cell - 1) * .26, 1.807, z, .012, .005, .69, '#92D9FF', group);
    }
  }
  const sensor = new THREE.Mesh(new THREE.CylinderGeometry(.16, .19, .23, 20),
    new THREE.MeshStandardMaterial({ color: colors.blue }));
  sensor.position.set(x, 1.37, z);
  group.add(sensor);
}

export function decorateAerospaceHall({ group, booths, block, kioskSize }) {
  box(0, -.024, 0, 31.9, .016, 27.9, '#F0ECE8', group);
  // Perimeter-only dressing preserves the shared elevator and every approach side.
  block(-1, 1.9, -13.7, 28, 3.8, .22, colors.ivory);
  sign(group, '2F  우주항공 · 방산', -2, 2.6, -13.57, 11, 1.2, colors.orange, colors.ivory, colors.ink);
  sign(group, '비행을 만드는 힘, 지구를 읽는 눈', -2, 1.35, -13.56, 11, .65, colors.blue, colors.ivory, colors.ink);
  for (const z of [-10, 0, 10]) box(-15.8, .01, z, .04, .02, 4, colors.metal, group);
  for (const booth of booths) {
    const start = group.children.length;
    const { x, z, name } = booth;
    const accent = booth.id === 'hanwha-aerospace' ? colors.orange : colors.blue;
    box(x, .025, z, 4.4, .05, 2.9, colors.metal, group);
    block(x, .55, z, kioskSize.width, 1.1, kioskSize.depth, colors.ink);
    box(x, 1.13, z, 3.62, .16, 2.12, colors.ivory, group);
    // Four company name faces, plus a floating sign visible on every approach.
    const faces = [
      [0, 1.014, 0, 3.3], [0, -1.014, Math.PI, 3.3],
      [1.764, 0, Math.PI / 2, 1.85], [-1.764, 0, -Math.PI / 2, 1.85],
    ];
    const bannerFaces = [];
    const banner = box(x, 3.65, z, 3.8, .64, 1.15, colors.ink, group);
    for (const [dx, dz, angle, width] of faces) {
      sign(group, name, x + dx, .6, z + dz, width, .51, accent).rotation.y = angle;
      const alongZ = Math.abs(dz) > 0;
      const label = sign(group, name, x + (alongZ ? 0 : Math.sign(dx) * 1.914), 3.65,
        z + (alongZ ? Math.sign(dz) * .59 : 0), alongZ ? 3.7 : 1.08, .55, accent);
      label.rotation.y = angle;
      bannerFaces.push(label);
    }
    const caption = booth.id === 'hanwha-aerospace' ? '엔진 · 발사체 | 개념 모형' : '위성 관측 | 개념 모형';
    sign(group, caption, x, 2.65, z, 3.6, .46, accent, colors.ivory, colors.ink);
    sign(group, caption, x, 2.65, z - .015, 3.6, .46, accent, colors.ivory, colors.ink).rotation.y = Math.PI;
    if (booth.id === 'hanwha-aerospace') engine(group, x, z);
    else satellite(group, x, z);

    const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.23, 2.23, 6.8, 48, 1, true),
      new THREE.MeshBasicMaterial({ color: colors.orange, opacity: .13, transparent: true,
        side: THREE.DoubleSide, depthWrite: false }));
    beam.position.set(x, 3.43, z);
    beam.visible = false;
    group.add(beam);
    const outline = new THREE.Mesh(new THREE.TorusGeometry(2.22, .035, 8, 64),
      new THREE.MeshBasicMaterial({ color: colors.orange }));
    outline.rotation.x = Math.PI / 2;
    outline.position.set(x, .075, z);
    outline.visible = false;
    group.add(outline);
    const original = banner.material;
    const selected = new THREE.MeshStandardMaterial({ color: colors.orange, emissive: colors.orange, emissiveIntensity: .4 });
    let hovered = false;
    let nearby = false;
    const paint = () => {
      beam.visible = outline.visible = hovered || nearby;
      banner.material = hovered ? selected : original;
      for (const face of bannerFaces) face.material.color.set(hovered ? '#ffd9ae' : '#ffffff');
    };
    // Consume the existing shared world's raycast/approach/seat contract.
    // No movement, seating timers, modal renderer or elevator logic is implemented here.
    booth.interaction = {
      bounds: new THREE.Box3(new THREE.Vector3(x - 1.75, 0, z - 1),
        new THREE.Vector3(x + 1.75, 4, z + 1)),
      meshes: group.children.slice(start).filter(mesh => mesh.isMesh && mesh !== beam && mesh !== outline),
      setHovered(value) { hovered = value; paint(); },
      setNearby(value) { nearby = value; paint(); },
      update() {}, // Static light column: required shared interaction hook.
    };
  }
}
