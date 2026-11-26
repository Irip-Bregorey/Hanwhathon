import * as THREE from 'three';
import { box, sign } from './floors/room.js';

const navy = '#172a43';
const orange = '#ff6a13';

export function addKioskInteraction(group, booth, { width, depth }, color, firstMesh) {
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
    meshes: group.children.slice(firstMesh).filter(mesh => mesh.isMesh && mesh.visible),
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
