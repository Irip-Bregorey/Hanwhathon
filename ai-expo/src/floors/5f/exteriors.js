const ink = '#203344';
const ivory = '#f4eee2';
const lime = '#90a68a';
const orange = '#ff9c5c';
const wood = '#a9774d';
const cyan = '#81d7dc';

export const techExteriors = {
  'hanwha-semitech'({ box }) {
    box(0,.11,0,3.45,.22,1.96,'#c9d0d1');
    box(-.51,1.24,-.71,2.15,2.12,.15,ivory);
    box(-.51,2.31,-.17,2.17,.22,1.28,ivory);
    for (const x of [-1.50,.48]) box(x,1.22,-.18,.21,2.13,1.28,ivory);
    box(-.51,.47,-.13,1.99,.45,1.15,'#97a4aa');
    box(-.51,.79,-.12,1.53,.17,.82,'#526570');
    for (let row=0;row<3;row++) for (let col=0;col<6;col++) {
      box(-1.10+col*.212,.908,.16-row*.209,.135,.058,.13,'#9bd6d8','glow');
    }
    box(-.51,1.73,-.53,1.73,.09,.14,'#9daab2','metal');
    box(-.46,1.42,-.39,.31,.53,.27,'#8e9da7','metal');
    box(-.45,1.11,-.38,.095,.13,.097,orange,'glow');
    box(-.51,2.20,.477,1.96,.043,.025,orange,'glow');
    box(-.51,2.16,.38,1.80,.025,.085,'#fff7e3','glow');
    box(1.10,.57,.26,.88,.69,.67,'#465d6a');
    for (const [i,c] of ['#70839c','#c6a174','#497985','#a3d7ce'].entries()) {
      box(1.10,1.10+i*.066,.27,.73,.061,.58,c).rotation.x=.21;
    }
  },
  'hanwha-vision'({ box, drum, beam }) {
    box(0,.085,0,3.46,.17,1.96,'#6a9a94');
    box(.02,1.76,-.83,3.37,1.93,.17,ink);
    box(.02,1.79,-.732,3.13,1.65,.024,'#486c87','glow');
    box(.02,1.21,-.714,3.13,.46,.024,'#375b69');
    for (const [i,h] of [.16,.37,.57,.28,.46,.31,.61,.23].entries()) {
      const x=-1.25+i*.34;
      box(x,1.36+h/2,-.714,.24,h,.026,i%2?'#88bcc4':'#a6d2d1');
      box(x,1.41+h*.72,-.691,.105,.027,.02,'#d1ebd9','glow');
    }
    for (const x of [-1.42,1.46]) box(x,1.77,-.69,.033,1.58,.025,cyan,'glow');
    box(.60,.34,.36,1.72,.29,.91,'#cad9cd');
    for (const [i,h] of [.38,.53,.69,.31,.49,.60].entries()) {
      const x=(i%3)*.41+.14;
      const z=i<3?.18:.63;
      box(x,.49+h/2,z,.295,h,.27,['#5a7c89','#9caea5','#88a7a9'][i%3]);
    }
    box(-1.37,1.12,.55,.14,1.96,.16,ink);
    beam([-1.36,1.96,.55],[-1.09,1.97,.54],.072,ink);
    box(-1.04,1.94,.51,.46,.29,.36,ivory).rotation.set(0,.19,-.34);
    drum(-.84,1.85,.49,.124,.135,ink).rotation.z=1.22;
  },
  'hanwha-robotics'({ box, drum, orb, beam }) {
    box(0,.081,0,3.46,.162,1.96,'#596974');
    box(0,.39,0,3.18,.46,1.56,ink);
    box(0,.64,0,3.24,.08,1.61,'#a6b8bf','metal');
    box(0,.696,.80,3.23,.023,.026,orange,'glow');
    drum(-1.02,.77,-.22,.37,.19,ink);
    const joints=[[-1.02,.85,-.22],[-.89,1.58,-.19],[-.45,2.36,-.16],[.38,2.14,.08],[.78,1.65,.24]];
    for (let i=0;i<joints.length;i++) {
      const point=joints[i];
      orb(...point,i===0?.145:.173,'#394859','metal');
      if (i>0) beam(joints[i-1],point,.095,i%2?'#f99159':'#cad2d1','metal');
    }
    beam([.78,1.65,.24],[.79,1.36,.27],.068,ink);
    for (const dx of [-.13,.13]) box(.79+dx,1.30,.27,.076,.21,.24,'#c7cdd0','metal');
    for (const x of [.17,.82,1.39]) {
      box(x,.78,.26,.41,.18,.44,x===.82?'#81cbbe':'#bd956e');
    }
  },
  'hanwha-hotels-resorts'({ box, orb, label }) {
    box(0,.081,0,3.46,.162,1.96,'#b99069');
    for (const x of [-1.59,1.59]) for (const z of [-.82,.78]) {
      box(x,1.37,z,.12,2.46,.15,wood);
    }
    for (const z of [-.87,.80]) box(0,2.55,z,3.44,.16,.13,wood);
    label(0,2.55,.875,2.56,.14,orange,'#5c3c2d');
    for (let i=0;i<9;i++) {
      box((i-4)*.39,2.67,0,.11,.12,1.91,'#c5a077');
    }
    box(0,1.41,-.833,3.25,1.55,.065,'#86bfd1','glow');
    box(0,1.04,-.793,3.19,.68,.024,'#508b9a');
    box(0,1.39,-.775,3.19,.032,.020,'#e5ecd8','glow');
    orb(.82,1.79,-.786,.18,'#f1c38b','glow').scale.z=.015;
    box(0,2.42,.72,3.25,.023,.03,'#ffd5a1','glow');
    for (const [x,yaw] of [[-.67,.23],[.67,-.23]]) {
      box(x,.34,.21,.64,.15,1.03,'#a47759').rotation.y=yaw;
      box(x,.44,.15,.55,.10,.89,ivory).rotation.y=yaw;
      box(x+Math.sin(yaw)*.29,.61,.15+Math.cos(yaw)*.29,.56,.10,.43,ivory).rotation.set(.58,yaw,0);
    }
    for (const x of [-1.38,1.38]) {
      box(x,.24,.16,.49,.27,1.19,'#9b775c');
      for (const z of [-.22,.14,.49]) orb(x,.42,z,.158,lime);
    }
  },
};
