import * as THREE from 'three';
import { box, sign } from '../room.js';

const navy = '#172a43';
const ivory = '#f3e8d8';
const gold = '#d99a51';
const orange = '#ff6a13';

const exhibits = {
  'hanwha-life': { label: '생명보험', color: '#f4a36b', bars: [2, 4, 6, 4, 2] },
  'hanwha-general-insurance': { label: '손해보험', color: '#e0b97a', bars: [3, 5, 6, 5, 3] },
  'hanwha-life-financial-service': { label: '보험 상담', color: '#82c5c6', bars: [2, 2, 4, 4, 6] },
  'hanwha-investment-securities': { label: '증권', color: '#80b4ef', bars: [2, 4, 3, 5, 6] },
  'hanwha-asset-management': { label: '자산운용', color: '#bcb2e5', bars: [5, 2, 6, 3, 4] },
  'hanwha-savings-bank': { label: '저축', color: '#eac27e', bars: [1, 2, 3, 4, 5] },
};

function addExhibit(group, booth, exhibit) {
  const { x, z, id } = booth;
  const material = new THREE.MeshStandardMaterial({ color: exhibit.color, metalness: .28, roughness: .38 });
  if (id === 'hanwha-life' || id === 'hanwha-general-insurance') {
    const outline = id === 'hanwha-life' ? 48 : 6;
    for (const radius of [.4, .26]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, .047, 12, outline), material);
      ring.position.set(x, 1.8, z);
      ring.rotation.y = radius === .4 ? -.23 : .35;
      group.add(ring);
    }
    return;
  }
  if (id === 'hanwha-savings-bank' || id === 'hanwha-asset-management') {
    for (let stack = 0; stack < 3; stack++) {
      const count = exhibit.bars[stack];
      for (let coin = 0; coin < count; coin++) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .072, 24), material);
        disc.position.set(x + (stack - 1) * .62, 1.39 + coin * .082, z);
        group.add(disc);
      }
    }
    return;
  }
  exhibit.bars.forEach((value, index) => {
    const height = value * .14;
    box(x - .88 + index * .44, 1.345 + height / 2, z, .29, height, .53, exhibit.color, group);
  });
}

function displayWall(group, block) {
  block(-.7, 2.15, -13.4, 30, 4.3, .35, navy);
  box(-.7, 4.28, -13.16, 30, .07, .3, gold, group);
  box(-.7, .38, -13.16, 30, .05, .15, gold, group);
  for (const x of [-13, -7, -1, 5, 11]) {
    box(x, 2.25, -13.14, .045, 3.7, .05, '#455b71', group);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 384;
  const draw = canvas.getContext('2d');
  const background = draw.createLinearGradient(0, 0, 1280, 384);
  background.addColorStop(0, '#152a45');
  background.addColorStop(1, '#263e5e');
  draw.fillStyle = background;
  draw.fillRect(0, 0, 1280, 384);
  draw.strokeStyle = '#526783';
  draw.lineWidth = 1;
  for (let x = 630; x < 1240; x += 50) {
    draw.beginPath(); draw.moveTo(x, 60); draw.lineTo(x, 290); draw.stroke();
  }
  for (let y = 70; y <= 290; y += 44) {
    draw.beginPath(); draw.moveTo(610, y); draw.lineTo(1220, y); draw.stroke();
  }
  draw.strokeStyle = '#ffad67';
  draw.lineWidth = 7;
  draw.beginPath();
  [[618, 246], [720, 220], [800, 241], [904, 150], [994, 169], [1090, 114], [1210, 88]]
    .forEach(([x, y]) => draw.lineTo(x, y));
  draw.stroke();
  draw.fillStyle = '#f4ac6c';
  draw.font = 'bold 30px system-ui';
  draw.fillText('4F  /  FINANCE', 64, 105);
  draw.fillStyle = '#fff7ed';
  draw.font = 'bold 78px "Malgun Gothic", sans-serif';
  draw.fillText('한화 금융 존', 60, 207);
  draw.font = '29px "Malgun Gothic", sans-serif';
  draw.fillText('보험 · 투자 · 자산운용 · 저축', 66, 277);
  draw.font = '20px "Malgun Gothic", sans-serif';
  draw.fillText('개념 그래프', 1120, 327);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(13.3, 3.2), new THREE.MeshBasicMaterial({ map }));
  screen.position.set(-1, 2.22, -13.18);
  group.add(screen);
}

function boothNameplates(group, booth, color, { width, depth }) {
  const { name, x, z } = booth;
  const front = sign(group, name, x, .62, z + depth / 2 + .014, width - .2, .51, color);
  for (const [offsetX, offsetZ, rotation, scale] of [
    [0, -depth / 2 - .014, Math.PI, 1],
    [width / 2 + .014, 0, Math.PI / 2, (depth - .14) / (width - .2)],
    [-width / 2 - .014, 0, -Math.PI / 2, (depth - .14) / (width - .2)],
  ]) {
    const plate = front.clone();
    plate.position.set(x + offsetX, .62, z + offsetZ);
    plate.rotation.y = rotation;
    plate.scale.x = scale;
    group.add(plate);
  }

  const bannerY = 3.65;
  const bannerBody = box(x, bannerY, z, 3.8, .67, 1.15, navy, group);
  const litBody = new THREE.MeshStandardMaterial({ color: orange, emissive: orange, emissiveIntensity: 1.4 });
  const normalBody = bannerBody.material;
  box(x, bannerY - .35, z, 3.8, .035, 1.15, color, group);
  const banner = sign(group, name, x, bannerY, z + .586, 3.68, .59, color);
  const litBanner = sign(group, name, x, bannerY, z + .586, 3.68, .59, '#fff2c0', orange, navy);
  group.remove(litBanner);
  litBanner.geometry.dispose();
  const faces = [banner];
  const reverse = banner.clone();
  reverse.position.z = z - .586;
  reverse.rotation.y = Math.PI;
  group.add(reverse);
  faces.push(reverse);
  for (const side of [-1, 1]) {
    const end = banner.clone();
    end.position.set(x + side * 1.911, bannerY, z);
    end.rotation.y = side * Math.PI / 2;
    end.scale.set(.3, .8, 1);
    group.add(end);
    faces.push(end);
  }
  const normalFace = banner.material;
  const halo = new THREE.PointLight('#ff6518', 18, 6);
  halo.position.set(x, bannerY + .15, z);
  halo.visible = false;
  group.add(halo);

  const portalMaterial = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float time; varying vec2 vUv;
      void main() {
        float pillars = pow(.5 + .5 * cos(vUv.x * 150.8 + time * 1.3), 12.0);
        float edge = exp(-vUv.y * 26.0) + .5 * exp(-(1.0 - vUv.y) * 26.0);
        float alpha = .32 * edge + pillars * (.15 + .26 * (1.0 - vUv.y));
        gl_FragColor = vec4(1.0, .30 + .26 * edge, .035, alpha);
      }`,
    side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const portalHeight = 7.4;
  const portal = new THREE.Mesh(new THREE.CylinderGeometry(2.26, 2.26, portalHeight, 64, 1, true), portalMaterial);
  portal.position.set(x, portalHeight / 2 + .025, z);
  portal.visible = false;
  group.add(portal);
  let hovered = false;
  let nearby = false;
  booth.interaction = {
    bounds: new THREE.Box3(new THREE.Vector3(x - width / 2, 0, z - depth / 2),
      new THREE.Vector3(x + width / 2, bannerY + .35, z + depth / 2)),
    setHovered(value) {
      hovered = value;
      halo.visible = value;
      bannerBody.material = value ? litBody : normalBody;
      for (const face of faces) face.material = value ? litBanner.material : normalFace;
      portal.visible = hovered || nearby;
    },
    setNearby(value) {
      nearby = value;
      portal.visible = hovered || nearby;
    },
    update(now) { if (portal.visible) portalMaterial.uniforms.time.value = now / 1000; },
  };
}

export function decorateFinanceHall({ group, booths, block, kioskSize }) {
  box(0, -.024, 0, 31.9, .016, 27.9, ivory, group);
  // Floor inlays frame the stands and keep the shared east corridor open.
  for (const z of [-3, 5]) {
    box(-3, -.009, z, 20.4, .014, 4.8, '#cbd2d8', group);
    box(-3, .001, z + 2.45, 20.4, .008, .045, gold, group);
    box(-3, .001, z - 2.45, 20.4, .008, .045, gold, group);
  }
  for (const x of [-14, 10]) box(x, -.009, 0, .07, .014, 25.6, gold, group);
  displayWall(group, block);
  block(-15.65, 1.85, 0, .35, 3.7, 26.1, navy);
  for (const z of [-10, -5, 0, 5, 10]) {
    box(-15.44, 1.85, z, .06, 3.65, .065, gold, group);
  }
  for (const booth of booths) {
    const firstMesh = group.children.length;
    const { x, z } = booth;
    const exhibit = exhibits[booth.id];
    block(x, .55, z, kioskSize.width, 1.1, kioskSize.depth, navy);
    box(x, .065, z, 3.42, .13, 1.95, gold, group);
    box(x, 1.1, z, 3.48, .13, 1.97, ivory, group);
    boothNameplates(group, booth, exhibit.color, kioskSize);

    for (const side of [-1, 1]) {
      box(x + side * 1.58, 2, z - .8, .14, 1.76, .14, gold, group);
    }
    box(x, 2.85, z - .31, 3.48, .24, 1.34, ivory, group);
    box(x, 2.75, z + .37, 3.42, .045, .05, orange, group);
    box(x, 2.43, z - .6, 3.37, .57, .26, navy, group);
    sign(group, exhibit.label, x, 2.43, z - .459, 2.66, .58, exhibit.color);

    box(x, 1.26, z, 2.65, .17, .98, navy, group);
    addExhibit(group, booth, exhibit);
    booth.interaction.meshes = group.children.slice(firstMesh).filter(mesh => mesh.isMesh && mesh.visible);
  }
}
