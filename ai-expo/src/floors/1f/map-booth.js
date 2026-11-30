import * as THREE from 'three';
import { box, sign } from '../room.js';
import { lobbyElevator } from '../../layout.js';

const [elevatorX, , elevatorZ] = lobbyElevator.anchor;
// A brochure rack immediately to the right of the elevator's right-hand attendant.
export const floorMapBooth = {
  id: 'floor-map-guide',
  name: '층별 안내도',
  x: elevatorX + lobbyElevator.doorWidth / 2 + .55 + 1.7,
  z: elevatorZ + .73,
  standing: true,
  openOnClick: true,
  openLabel: '안내도 보기',
  content: '엘리베이터 옆에서 층별 부스 위치와 현재 위치를 확인하는 안내도입니다.',
};

export function addFloorMapStand(parent, block, booth) {
  const scale = 1.15;
  const group = new THREE.Group();
  group.position.set(booth.x, 0, booth.z); group.scale.setScalar(scale); parent.add(group);
  const x = 0, z = 0;
  const width = .7, depth = .5, height = 1.7;
  const firstMesh = group.children.length;
  const orange = '#f16e30', navy = '#243449', paper = '#fffaf1';
  block(booth.x, .07 * scale, booth.z, width * scale, .14 * scale, depth * scale, navy);
  box(x, .62, z - .13, .09, 1.1, .09, navy, group);
  box(x, .91, z - .17, .58, .94, .05, '#ded7cd', group);
  for (const [row, y] of [.43, .75, 1.07].entries()) {
    box(x, y, z, .6, .045, .32, navy, group);
    box(x, y + .055, z + .145, .6, .12, .035, orange, group);
    for (const offset of [-.18, 0, .18]) {
      box(x + offset, y + .17, z + .04, .15, .23, .035, paper, group);
      box(x + offset, y + .23, z + .061, .11, .045, .008, orange, group);
      box(x + offset, y + .15, z + .061, .012, .085, .008, '#829bab', group);
      box(x + offset, y + .16, z + .067, .09, .012, .008, '#829bab', group);
    }
    if (row === 2) sign(group, 'FLOOR MAP', x, y + .057, z + .165, .55, .1, paper, orange, paper);
  }
  box(x, 1.51, z - .13, .84, .29, .05, orange, group);
  const front = sign(group, '층별 안내도', x, 1.51, z - .098, .82, .27, paper, orange, paper);
  const back = front.clone(); back.position.z = z - .162; back.rotation.y = Math.PI; group.add(back);
  const action = sign(group, '클릭해서 보기', x, .21, z + .255, .66, .13, orange, navy, paper);
  // Treat gaps between pamphlets as part of the same small clickable rack.
  const hitbox = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hitbox.position.set(x, height / 2, z); group.add(hitbox);
  const light = new THREE.PointLight(orange, 2.2, 1.8); light.position.set(x, 1.1, z + .35); light.visible = false; group.add(light);
  let hovered = false, nearby = false;
  const refresh = () => { light.visible = hovered || nearby; };
  booth.interaction = {
    meshes: [front, action, ...group.children.slice(firstMesh).filter(mesh => mesh.isMesh && mesh !== front && mesh !== action)],
    bounds: new THREE.Box3(new THREE.Vector3(booth.x - width * scale / 2, 0, booth.z - depth * scale / 2), new THREE.Vector3(booth.x + width * scale / 2, height * scale, booth.z + depth * scale / 2)),
    setHovered(value) { hovered = value; refresh(); },
    setNearby(value) { nearby = value; refresh(); },
    update() {},
  };
}
