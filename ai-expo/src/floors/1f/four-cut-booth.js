import * as THREE from 'three';
import { box, sign } from '../room.js';

const cream = '#fff1db';
const orange = '#ef632e';
const trim = '#a94029';
const curtain = '#683144';
const ink = '#3d292e';

export function addFourCutBooth(group, block, booth) {
  const { x, z } = booth;
  const firstMesh = group.children.length;
  const width = 3.8;
  const depth = 3.5;
  const height = 3.55;
  const front = depth / 2;
  // Face the lobby so visitors see the entrance as they enter the playground.
  const panel = (u, y, v, w, h, d, color) => box(x - v, y, z + u, d, h, w, color, group);
  const wall = (u, y, v, w, h, d, color) => block(x - v, y, z + u, d, h, w, color);
  function label(text, u, y, v, w, h, accent, background, textColor) {
    const face = sign(group, text, x - v, y, z + u, w, h, accent, background, textColor);
    face.rotation.y = -Math.PI / 2;
    return face;
  }

  panel(0, .03, 0, width, .06, depth, trim);
  panel(.45, .015, front + .55, 1.85, .022, 1.05, '#ddae96');
  wall(0, 1.58, -front + .10, width, 3.16, .20, cream);
  for (const side of [-1, 1]) {
    wall(side * (width / 2 - .10), 1.58, 0, .20, 3.16, depth, cream);
    panel(side * (width / 2 + .025), .22, 0, .06, .36, depth, orange);
  }
  panel(0, 3.45, 0, width + .16, .20, depth + .14, orange);
  panel(0, 2.98, front - .05, width, .75, .24, cream);
  panel(0, 2.58, front - .05, width, .07, .27, orange);

  wall(-1.17, 1.29, front - .05, 1.46, 2.58, .20, orange);
  const signFace = label('한화네컷', 0, 3.04, front + .08, 3.46, .49, orange, cream, ink);
  label('셀프 사진관', -1.17, .44, front + .062, 1.18, .25, cream, orange, cream);
  panel(-1.17, 1.48, front + .07, .90, 1.46, .055, cream);
  for (const [index, color] of ['#e58964', '#d68e92', '#8ba7af', '#b299bd'].entries()) {
    const y = 1.98 - index * .31;
    panel(-1.17, y, front + .106, .65, .245, .022, color);
    panel(-1.28, y + .024, front + .122, .13, .13, .015, '#fff3df');
    panel(-1.07, y - .025, front + .122, .16, .16, .015, '#fff3df');
  }

  const folds = ['#512134', '#703347', '#8b4051'];
  for (let index = 0; index < 13; index++) {
    panel(.60 + index * .098, 1.36, front - .22 + (index % 2) * .04,
      .105, 2.34, .10, folds[index % folds.length]);
  }
  panel(0, 2.48, front - .22, 3.52, .07, .09, trim);
  panel(.42, 2.78, -.33, 1.94, .055, .45, '#fff7df');
  wall(.70, .95, -front + .37, 1.22, 1.90, .34, ink);
  panel(.70, 1.48, -front + .56, .88, .54, .06, '#b5cbd0');
  panel(.70, 1.88, -front + .56, .23, .17, .08, '#261b22');

  const light = new THREE.PointLight('#ffcca9', 5, 4);
  light.position.set(x - front - .28, 3.05, z);
  light.visible = false;
  group.add(light);
  let hovered = false;
  let nearby = false;
  const refresh = () => { light.visible = hovered || nearby; };

  booth.interaction = {
    meshes: [signFace, ...group.children.slice(firstMesh).filter(mesh => mesh !== signFace && mesh.isMesh && mesh.position.y > .05)],
    bounds: new THREE.Box3(
      new THREE.Vector3(x - front, 0, z - width / 2),
      new THREE.Vector3(x + front, height, z + width / 2),
    ),
    setHovered(value) { hovered = value; refresh(); },
    setNearby(value) { nearby = value; refresh(); },
    update() {},
  };
}
