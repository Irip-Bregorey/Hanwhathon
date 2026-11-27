import * as THREE from 'three';
import { box } from '../room.js';

const width = 38;
const riser = .17;
export const lobbyEdge = 10.4;
const tread = .55;
const checkpoint = 9.5;

export function addReceptionEntry(group) {
  const steps = [];
  const entryEnd = 16;
  for (let index = 0; index < 3; index++) {
    const start = lobbyEdge + index * tread;
    const end = index === 2 ? entryEnd : start + tread;
    const y = -(index + 1) * riser;
    steps.push(box(0, y - .31, (start + end) / 2, width, .62, end - start,
      index === 2 ? '#c8beb2' : '#d9c9b8', group));
    box(0, y + .002, start + .035, width - .2, .004, .06, '#b56333', group);
  }

  const barrier = box(0, .47, checkpoint, width, .94, .04, '#f6a471', group);
  barrier.material = new THREE.MeshBasicMaterial({
    color: '#f6a471', opacity: .18, transparent: true, depthWrite: false,
  });
  const edge = box(0, .942, checkpoint, width, .016, .042, '#db824b', group);

  let admitted = false;
  return {
    steps,
    heightAt(z) {
      if (z < lobbyEdge) return 0;
      if (z < lobbyEdge + tread) return -riser;
      if (z < lobbyEdge + 2 * tread) return -2 * riser;
      return -3 * riser;
    },
    canEnter(z, radius) { return admitted || z - radius >= checkpoint; },
    allowsInteraction(target) { return admitted || target.id === 'reception'; },
    setAdmitted(value) {
      admitted = value;
      barrier.visible = edge.visible = !value;
    },
  };
}
