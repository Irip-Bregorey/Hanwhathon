import * as THREE from 'three';

const palettes = ['#ffb279', '#ffd597', '#f585a4', '#bfa4ff', '#ffecbe'];
const burstSites = [
  { x: -29, y: 9.3, z: -11, size: 3.6, delay: 0 },
  { x: -35, y: 13.3, z: -3, size: 4.8, delay: 1.5 },
  { x: -28, y: 7.5, z: 4, size: 3.1, delay: 2.8 },
  { x: -38, y: 11.2, z: 14, size: 4.4, delay: 3.7 },
  { x: -26, y: 7.1, z: 19, size: 2.9, delay: 5.2 },
];

function addSkyDome(group) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(46, 40, 24), new THREE.ShaderMaterial({
    uniforms: {
      upperColor: { value: new THREE.Color('#15152e') },
      lowerColor: { value: new THREE.Color('#352349') },
      horizonColor: { value: new THREE.Color('#a15c74') },
    },
    vertexShader: `
      varying vec3 skyDirection;
      void main() {
        skyDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w * 0.9998;
      }
    `,
    fragmentShader: `
      varying vec3 skyDirection;
      uniform vec3 upperColor;
      uniform vec3 lowerColor;
      uniform vec3 horizonColor;
      void main() {
        float altitude = normalize(skyDirection).y;
        vec3 base = mix(lowerColor, upperColor, smoothstep(-0.1, 0.55, altitude));
        float dusk = 0.65 * exp(-14.0 * abs(altitude + 0.055));
        gl_FragColor = vec4(mix(base, horizonColor, dusk), 1.0);
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide, depthWrite: false,
  }));
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  mesh.name = 'roof-night-sky';
  group.add(mesh);
}

function addSkyline(group) {
  const geometry = new THREE.BoxGeometry();
  const buildings = [];
  const windows = [];
  for (let i = 0; i < 45; i++) {
    const row = i % 3;
    const x = -21 - row * 8 - (i * 7 % 5);
    const z = -39 + (i * 19 % 76);
    const height = 4.4 + (i * 11 % 16) * .51;
    const width = 1.45 + i % 4 * .28;
    buildings.push([x, -9.4 + height / 2, z, width, height, width]);
    for (let storey = 0; storey < Math.floor(height / .75); storey++) {
      const y = -9 + storey * .75;
      for (const side of [-1, 1]) {
        if ((i + storey * 7 + side) % 4) windows.push([x + width / 2 + .011, y, z + side * .27, .022, .14, .18]);
      }
    }
  }
  for (const [layout, color] of [[buildings, '#30263f'], [windows, '#de9c75']]) {
    const batch = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ color }), layout.length);
    const transform = new THREE.Matrix4();
    layout.forEach(([x, y, z, w, h, d], index) => {
      batch.setMatrixAt(index, transform.makeScale(w, h, d).setPosition(x, y, z));
    });
    group.add(batch);
  }
}

function createBurst(group, site, index) {
  const count = 92;
  const data = new Float32Array(count * 6);
  const directions = Array.from({ length: count }, (_, ray) => {
    const y = 1 - 2 * (ray + .5) / count;
    const radius = Math.sqrt(1 - y * y);
    const angle = 2.399963 * ray;
    const speed = site.size * (.65 + (ray * 13 % 19) / 47);
    return new THREE.Vector3(radius * Math.cos(angle) * speed, y * speed, radius * Math.sin(angle) * speed);
  });
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(data, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', positions);
  const material = new THREE.LineBasicMaterial({
    color: palettes[index], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const sparks = new THREE.LineSegments(geometry, material);
  sparks.name = 'roof-firework-' + index;
  sparks.frustumCulled = false;
  sparks.position.set(site.x, site.y, site.z);
  group.add(sparks);
  return (now, calm) => {
    const cycle = Math.floor((now + site.delay) / 5.9);
    const age = calm ? 1.24 + index * .12 : (now + site.delay) % 5.9;
    sparks.visible = age < 3.25;
    if (!sparks.visible) return;

    if (age < .72) {
      geometry.setDrawRange(0, 2);
      const height = -site.y * (1 - age / .72) ** 1.25;
      positions.setXYZ(0, 0, height - 1.05, 0);
      positions.setXYZ(1, 0, height, 0);
      material.opacity = .75;
    } else {
      geometry.setDrawRange(0, count * 2);
      const bloom = (age - .72) / 2.53;
      const spread = 1 - (1 - bloom) ** 2.3;
      const tail = Math.max(0, spread - (.13 + bloom * .1));
      material.opacity = (1 - bloom) ** 1.35 * .93;
      directions.forEach(({ x, y, z }, ray) => {
        positions.setXYZ(ray * 2, x * tail, y * tail - .85 * bloom ** 2, z * tail);
        positions.setXYZ(ray * 2 + 1, x * spread, y * spread - .59 * bloom ** 2, z * spread);
      });
    }
    material.color.set(palettes[(index + cycle) % palettes.length]);
    positions.needsUpdate = true;
  };
}

export function addNightSky(group) {
  addSkyDome(group);
  addSkyline(group);
  const bursts = burstSites.map((site, index) => createBurst(group, site, index));
  return (now, calm) => bursts.forEach(update => update(now + 1.9, calm));
}
