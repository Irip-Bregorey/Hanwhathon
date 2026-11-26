import * as THREE from 'three';
import { box, sign } from '../room.js';

const orange = '#ff6d22';
const charcoal = '#293632';

function plaques(group, booth, tone, y, width, depth, height) {
  const { x, z, name } = booth;
  return [
    [0, depth / 2, 0, width],
    [width / 2, 0, Math.PI / 2, depth],
    [0, -depth / 2, Math.PI, width],
    [-width / 2, 0, -Math.PI / 2, depth],
  ].map(([dx, dz, yaw, span]) => {
    const plaque = sign(group, name, x + dx, y, z + dz, span - .12, height, tone);
    plaque.rotation.y = yaw;
    return plaque;
  });
}

export function decorateBooth(group, booth, tone, { width, depth }) {
  const { x, z } = booth;
  plaques(group, booth, tone, .58, width + .03, depth + .03, .5);
  const top = 3.6;
  const innerBannerWidth = 3.9;
  const innerBannerDepth = 2;
  const banner = box(x, top, z, innerBannerWidth, .62, innerBannerDepth, charcoal, group);
  const bannerFaces = plaques(group, booth, tone, top, innerBannerWidth + .03, innerBannerDepth + .03, .54);
  const activeFaces = plaques(group, booth, '#ffe8d4', top, innerBannerWidth + .035, innerBannerDepth + .035, .54);
  const bannerBase = banner.material;
  const activeMaterial = new THREE.MeshBasicMaterial({ color: orange });
  for (const face of activeFaces) face.visible = false;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(2.13, 2.13, 4.85, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: orange, transparent: true, opacity: .12, side: THREE.DoubleSide, depthWrite: false }));
  col.position.set(x, 2.43, z);
  col.visible = false;
  group.add(col);
  let hovering = false;
  let nearby = false;
  const paint = () => {
    col.visible = hovering || nearby;
    banner.material = hovering ? activeMaterial : bannerBase;
    for (let i = 0; i < bannerFaces.length; i++) {
      bannerFaces[i].visible = !hovering;
      activeFaces[i].visible = hovering;
    }
  };
  booth.interaction = {
    bounds: new THREE.Box3(new THREE.Vector3(x - width / 2, 0, z - depth / 2),
      new THREE.Vector3(x + width / 2, top + .32, z + depth / 2)),
    setHovered(value) { hovering = value; paint(); },
    setNearby(value) { nearby = value; paint(); },
    update() {},
  };
}