const graphite = '#323941';
const orange = '#ff8138';
const steel = '#b9ccd4';
const navy = '#112740';
const cyan = '#69dbff';
const glass = '#579cba';

export const aerospaceExteriors = {
  'aerospace-ls'({ box, beam }) {
    box(0, .15, 0, 3.44, .30, 1.96, graphite);
    for (const [i, color] of ['#514640', '#65554a', '#847357', '#a89a72'].entries()) {
      box(-i * .16, .33 + i * .16, -.07 - i * .10, 3.19 - i * .35, .16, 1.73 - i * .31, color);
    }
    const path = [[-1.45,.42,.55],[-.72,.59,.40],[-.26,.75,.23],[.12,.91,.06],[.82,.91,-.11]];
    for (let i = 1; i < path.length; i++) beam(path[i - 1], path[i], .027, orange, 'glow');
    beam([-1.58,.30,-.85],[-1.45,2.62,-.85], .068, graphite, 'metal');
    beam([-1.45,2.62,-.85],[1.55,1.62,-.85], .067, orange);
    beam([1.55,1.62,-.85],[1.55,.31,-.85], .062, graphite);
  },
  'aerospace-pgm'({ box, ring, orb }) {
    box(0, .14, 0, 3.23, .28, 1.95, graphite);
    for (const [i, z] of [-.73, -.05, .69].entries()) {
      ring(0, 1.54, z, .96, .098, i === 2 ? orange : graphite, 'metal');
      box(-.65, .49, z, .24, .47, .13, graphite);
      box(.65, .49, z, .24, .47, .13, graphite);
    }
    box(0, .75, -.04, .52, .94, .47, graphite);
    const piece = box(0, 1.50, -.04, .53, .53, .53, steel, 'metal');
    piece.rotation.set(.48,.55,.66);
    orb(0, 1.50, -.04, .25, '#adcce1', 'metal');
    box(0, .32, -.04, 2.85, .023, .038, orange, 'glow');
  },
  'aerospace-mro'({ box, ring, drum, beam }) {
    box(0, .095, 0, 3.46, .19, 1.96, graphite);
    for (const side of [-1, 1]) {
      box(side * 1.59, 1.25, -.26, .23, 2.31, 1.39, graphite);
      box(side * 1.58, 2.48, -.18, .1, .10, 1.36, '#fff1cc', 'glow');
    }
    box(0, 2.59, -.27, 3.43, .22, 1.37, orange);
    box(0, .52, 0, 2.38, .3, .93, graphite);
    for (const z of [-.47, -.11, .25, .61]) {
      ring(0, 1.38, z, .66, .078, steel, 'metal', Math.PI);
    }
    drum(0, 1.16, -.1, .31, 1.53, '#8199a9', 'metal').rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) beam([side*.66,1.38,-.56], [side*.66,1.38,.68], .052, steel, 'metal');
  },
  'aerospace-air-space'({ box, drum, cone, ring }) {
    drum(0, .12, 0, .94, .24, graphite);
    drum(0, .26, 0, .78, .06, orange);
    drum(-.21, 1.18, .14, .28, 1.65, '#dce6ea', 'metal');
    drum(-.21, 1.91, .14, .286, .13, orange);
    cone(-.21, 2.21, .14, .28, .46, '#f0efea');
    for (const x of [-.53,.11]) box(x, .50,.14,.18,.47,.30, graphite);
    box(.79, 1.43, -.80, .31, 2.68, .16, graphite);
    ring(.32, 1.48, -.65, .97, .045, orange, 'glow', Math.PI * 1.45).rotation.z = -.9;
  },
  'systems-de'({ box, beam, label }) {
    box(0, .12, 0, 3.31, .24, 1.95, navy);
    const circuits = [
      [[-1.12,.76],[-.58,.76],[-.58,1.37],[-.18,1.37]],
      [[-.18,1.37],[.28,1.37],[.28,1.93],[.61,1.93]],
      [[.61,1.93],[.91,1.93],[.91,2.24],[1.15,2.24]],
    ];
    for (const [i,z] of [-.63,0,.62].entries()) {
      box((i - 1)*.25,1.42,z,2.80,2.32,.035,glass,'glass');
      box((i - 1)*.25,.34,z,2.80,.15,.075,navy);
      const points = circuits[i].map(([x,y]) => [x,y,z + .033]);
      for (let j = 1; j < points.length; j++) beam(points[j - 1],points[j],.024,cyan,'glow');
    }
    box(1.57,1.55,-.53,.21,2.75,.25,navy);
    box(1.57,1.55,-.394,.054,2.27,.02,cyan,'glow');
    label(1.685,2.35,-.49,.68,.47,cyan,navy,'DE 사업부').rotation.y=Math.PI/2;
  },
  'systems-space'({ box, drum, dome, ring }) {
    drum(0,.15,0,.96,.30,navy);
    dome(0,.39,0,.79,'#376887');
    for (const [x,y,z,s] of [[-.32,.80,.32,.28],[.35,.76,.42,.25],[.08,1.01,.24,.23]]) {
      box(x,y,z,s,.08,s,'#79c8af').rotation.z=.37;
    }
    ring(0,1.05,0,1.12,.029,cyan,'glow').rotation.set(1.13,.15,.42);
    box(.97,1.78,-.12,.44,.34,.31,steel,'metal').rotation.z = -.22;
    for (const side of [-1,1]) {
      box(.97 + side*.43,1.77,-.12,.40,.06,.41,'#274f88').rotation.z = -.18;
      for (const offset of [-.12,0,.12]) box(.97 + side*.43,1.815,-.12 + offset,.35,.012,.016,cyan,'glow');
    }
  },
  'systems-air'({ box, beam }) {
    box(0,.13,0,3.44,.26,1.96,navy);
    for (const [i,x] of [-1.04,0,1.04].entries()) {
      const z = -.46 + Math.abs(i - 1)*.20;
      const yaw = (1-i)*.24;
      box(x,.68,z,1.01,.58,.73,navy).rotation.y = yaw;
      box(x,1.44,z,1.00,.79,.13,navy).rotation.y = yaw;
      box(x,1.57,z+.083,.89,.41,.025,'#70bae5','glow').rotation.y = yaw;
      box(x,1.32,z+.086,.89,.085,.024,'#d7f2f4','glow').rotation.y = yaw;
      box(x,1.22,z+.083,.89,.112,.023,'#4c797c').rotation.y = yaw;
      beam([x-.25,.97,z+.33],[x+.23,.97,z+.33],.025,cyan,'glow');
    }
    for (const x of [-1.45,1.45]) box(x,1.55,-.78,.075,2.42,.09,navy);
    box(0,2.78,-.38,3.39,.09,.76,steel).rotation.x = -.13;
    box(0,2.73,.003,3.33,.024,.04,cyan,'glow');
  },
  'systems-naval'({ box, beam }) {
    box(0,.14,0,3.44,.28,1.95,navy);
    box(0,.64,-.52,3.27,.55,.76,navy);
    box(0,.93,-.48,3.22,.09,.78,steel).rotation.x=.09;
    box(0,1.76,-.72,3.27,1.23,.10,'#426c93');
    box(0,1.99,-.661,3.17,.62,.024,'#89bcd9','glow');
    box(0,1.66,-.643,3.17,.035,.025,'#d4eff3','glow');
    box(0,1.43,-.656,3.17,.41,.025,'#47788e');
    for (const x of [-1.63,-.55,.55,1.63]) beam([x,1.06,-.62],[x-.11,2.40,-.75],.052,navy);
    box(0,2.40,-.61,3.41,.13,.37,navy);
    box(0,2.35,-.406,3.31,.023,.028,cyan,'glow');
  },
  'systems-mro'({ box }) {
    box(0,.10,0,3.46,.20,1.96,navy);
    for (const [x,h] of [[-1.22,2.78],[-.48,2.26]]) {
      box(x,h/2,-.57,.63,h,.6,navy);
      for (let y=.35;y<h-.08;y+=.24) {
        box(x,y,-.251,.54,.19,.06,'#354a5b');
        box(x-.05,y,-.21,.20,.028,.033,steel,'metal');
        box(x+.17,y,-.211,.036,.034,.025,cyan,'glow');
      }
    }
    box(1.02,.56,.07,1.22,.91,.72,navy);
    box(1.02,1.05,.07,1.26,.10,.76,steel);
    box(.97,1.29,.06,.73,.35,.40,'#576c77','metal');
    for (const x of [.72,.88,1.04,1.20]) box(x,1.49,.06,.045,.06,.37,cyan,'glow');
  },
};
