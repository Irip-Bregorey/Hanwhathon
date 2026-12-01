import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const classic = new URL('./assets/avatars/hanwha-avatar-classic.glb', import.meta.url).href;
const bun = new URL('./assets/avatars/hanwha-avatar-bun.glb', import.meta.url).href;
const glasses = new URL('./assets/avatars/hanwha-avatar-glasses.glb', import.meta.url).href;
const wavy = new URL('./assets/avatars/hanwha-avatar-wavy.glb', import.meta.url).href;
const cap = new URL('./assets/avatars/hanwha-avatar-cap.glb', import.meta.url).href;

const sources = { classic, bun, glasses, wavy, cap };
export const avatarPresets = { classic: '클래식', bun: '번 헤어', glasses: '안경', wavy: '웨이브', cap: '볼캡' };
export const avatarHair = { classic: '클래식', bun: '번 헤어', wavy: '웨이브', glasses: '짧은 흑발' };
export const avatarColors = {
  '#ff6a13': '한화 오렌지', '#327ebb': '오션 블루', '#38846c': '포레스트 그린', '#8662a5': '바이올렛', '#a94e54': '로즈',
};

export function presetAppearance(preset, accent = '#ff6a13') {
  if (!Object.hasOwn(sources, preset)) preset = 'classic';
  return { preset, hair: preset === 'cap' ? 'glasses' : preset, glasses: preset === 'glasses', cap: preset === 'cap', accent };
}

export function normalizeAppearance(value) {
  const defaults = presetAppearance(value?.preset);
  return {
    ...defaults,
    hair: Object.hasOwn(avatarHair, value?.hair) ? value.hair : defaults.hair,
    glasses: typeof value?.glasses === 'boolean' ? value.glasses : defaults.glasses,
    cap: typeof value?.cap === 'boolean' ? value.cap : defaults.cap,
    accent: Object.hasOwn(avatarColors, value?.accent) ? value.accent : defaults.accent,
  };
}

const sourceCache = new Map();
const loader = new GLTFLoader();
function load(preset) {
  if (!sourceCache.has(preset)) {
    sourceCache.set(preset, loader.loadAsync(sources[preset]).then(({ scene }) => scene).catch(error => {
      sourceCache.delete(preset);
      throw error;
    }));
  }
  return sourceCache.get(preset);
}

const headName = 'Head_Joint';
const hairPart = /^(Hair|LeftPart|RightPart|SideHair|TopBun|BunTie|Wave)/;
const capPart = /^(BaseballCap|CapVisor|CapOrangeMark)/;
const glassesPart = /^Glasses/;
const accentPart = /^(HoodieZip|SideSeam|OrangeBadgeBase|BadgeSpark|ShoulderOrange|ShoeAccent|CapOrangeMark)/;
const pivots = ['Avatar_Root', headName, 'Arm_L', 'Arm_R', 'Leg_L', 'Leg_R'];
const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .76 });

// Bake the opaque parts by pivot so a crowd needs only six avatar draw calls per character.
function bake(model, accent) {
  const color = new THREE.Color(accent);
  const bounds = new THREE.Box3().setFromObject(model);
  for (const name of pivots) {
    const joint = model.getObjectByName(name);
    const geometries = [];
    for (const mesh of [...joint.children].filter(child => child.isMesh)) {
      mesh.updateMatrix();
      const source = mesh.geometry;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', source.getAttribute('position').clone());
      if (source.index) geometry.setIndex(source.index.clone());
      const normals = source.getAttribute('normal');
      if (normals) geometry.setAttribute('normal', normals.clone());
      else geometry.computeVertexNormals();
      geometry.applyMatrix4(mesh.matrix);
      const colors = new Float32Array(geometry.attributes.position.count * 3);
      const tint = accentPart.test(mesh.name) ? color : mesh.material.color;
      for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geometries.push(geometry);
      mesh.removeFromParent();
    }
    const geometry = mergeGeometries(geometries);
    if (!geometry) throw new Error('Invalid avatar pivot: ' + name);
    joint.add(new THREE.Mesh(geometry, material));
  }
  const visual = new THREE.Group();
  const scale = 1.42 / (bounds.max.y - bounds.min.y);
  visual.scale.setScalar(scale);
  visual.rotation.y = Math.PI; // Existing player/NPC transforms use local -Z as forward.
  model.position.y -= bounds.min.y;
  visual.add(model);
  return visual;
}

const templates = new Map();
function loadAppearance(config) {
  const key = JSON.stringify(config);
  if (!templates.has(key)) {
    const request = Promise.all([load(config.preset), load(config.cap ? 'cap' : config.hair),
      config.glasses ? load('glasses') : null]).then(([base, hair, eyewear]) => {
      const model = base.clone();
      const head = model.getObjectByName(headName);
      for (const part of [...head.children]) {
        if (hairPart.test(part.name) || capPart.test(part.name) || glassesPart.test(part.name)) part.removeFromParent();
      }
      for (const part of hair.getObjectByName(headName).children) {
        if (hairPart.test(part.name) || config.cap && capPart.test(part.name)) head.add(part.clone());
      }
      for (const part of eyewear?.getObjectByName(headName).children ?? []) {
        if (glassesPart.test(part.name)) head.add(part.clone());
      }
      return bake(model, config.accent);
    }).catch(error => {
      if (templates.get(key) === request) templates.delete(key);
      throw error;
    });
    templates.set(key, request);
    if (templates.size > 32) templates.delete(templates.keys().next().value);
  }
  return templates.get(key);
}

export class AvatarVisual extends THREE.Group {
  #version = 0;
  #joints = [];
  #head;
  #model;

  constructor(fallback, limbs) {
    super();
    this.fallback = fallback;
    this.limbs = limbs;
    this.add(fallback);
  }

  async setAppearance(config) {
    if (!globalThis.document?.defaultView) return false;
    const version = ++this.#version;
    let template;
    let applied = true;
    try {
      template = await loadAppearance(config);
    } catch (error) {
      if (version !== this.#version) return;
      console.warn('Avatar asset failed to load', error);
      applied = false;
      try { template = await loadAppearance(presetAppearance('classic')); } catch { /* Keep the primitive fallback available. */ }
    }
    if (version !== this.#version) return;
    this.#model?.removeFromParent();
    this.#model = template?.clone();
    this.fallback.visible = !this.#model;
    this.#joints = [];
    this.#head = undefined;
    if (this.#model) {
      this.add(this.#model);
      this.#head = this.#model.getObjectByName(headName);
      this.#joints = ['R', 'L'].map(side => ({
        arm: this.#model.getObjectByName('Arm_' + side), leg: this.#model.getObjectByName('Leg_' + side),
      }));
    }
    this.dispatchEvent({ type: 'appearancechange' });
    return applied;
  }

  idle(time, enabled) {
    if (this.#head) this.#head.rotation.z = enabled ? Math.sin(time * .0017) * .023 : 0;
  }

  updateMatrixWorld(force) {
    for (const [index, { arm, leg }] of this.#joints.entries()) {
      const pose = this.limbs[index];
      arm.rotation.set(-pose.arm.rotation.x, pose.arm.rotation.y, -pose.arm.rotation.z);
      leg.rotation.set(-pose.leg.rotation.x, pose.leg.rotation.y, -pose.leg.rotation.z);
    }
    if (this.#model) {
      const hip = this.#joints[0].leg;
      const standingHipY = (hip.position.y + this.#model.children[0].position.y) * this.#model.scale.y;
      const [left, right] = this.limbs;
      const seatPose = Math.min(left.leg.rotation.x, right.leg.rotation.x);
      // Keep the chair contact point when the shorter GLB legs swing up.
      this.#model.position.y = (left.leg.position.y - standingHipY) *
        THREE.MathUtils.clamp(seatPose / (Math.PI / 2), 0, 1);
    }
    super.updateMatrixWorld(force);
  }
}
