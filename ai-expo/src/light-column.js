import * as THREE from 'three';

export function addLightColumn(group, x, z) {
  const height = 7.4;
  const material = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, power: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float time; uniform float power; varying vec2 vUv;
      void main() {
        float pillars = pow(.5 + .5 * cos(vUv.x * 150.8 + time * 1.3), 12.0);
        float edge = exp(-vUv.y * 26.0) + .5 * exp(-(1.0 - vUv.y) * 26.0);
        float alpha = .32 * edge + pillars * (.15 + .26 * (1.0 - vUv.y));
        gl_FragColor = vec4(1.0, .30 + .26 * edge, .035, alpha * power);
      }`,
    side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const column = new THREE.Mesh(new THREE.CylinderGeometry(2.26, 2.26, height, 64, 1, true), material);
  column.position.set(x, height / 2 + .025, z);
  group.add(column);
  return column;
}
