const ink = '#244147';
const teal = '#367f79';
const cyan = '#85e8cf';
const steel = '#aebfc4';
const sand = '#cdb58f';
const amber = '#ffbd70';

export const industryExteriors = {
  'hanwha-energy'({ box, drum, beam }) {
    box(0,.26,0,3.44,.52,1.96,ink);
    box(0,.57,0,3.42,.12,1.94,'#77846d');
    box(-1.03,.93,-.36,.83,.62,.54,'#a7b7b3');
    box(-1.03,1.25,-.36,.88,.08,.61,teal);
    for (const x of [-1.37,-.87]) drum(x,1.36,-.43,.076,.55,steel,'metal');
    for (const x of [-.30,.05,.40]) {
      box(x,.80,.35,.26,.31,.51,'#dedcca');
      box(x,.97,.35,.16,.024,.43,teal);
    }
    for (const [x,z,h] of [[.83,-.21,.43],[1.12,.29,.55],[1.42,-.19,.73],[.76,.47,.31]]) {
      box(x,.63+h/2,z,.18,h,.24,'#8b9ba2');
      box(x,.66+h*.75,z+.123,.115,.045,.015,amber,'glow');
    }
    const path = [[-1.03,.65,-.02],[-.77,.65,.17],[-.28,.65,.17],[.39,.65,.17],[.66,.65,.02],[1.42,.65,.02]];
    for (let i=1;i<path.length;i++) beam(path[i-1],path[i],.022,cyan,'glow');
    box(1.49,1.42,-.75,.078,1.56,.085,ink);
    box(1.49,2.21,-.75,.23,.07,.24,amber,'glow');
  },
  qcells({ box, beam }) {
    box(0,.085,0,3.42,.17,1.96,'#c6d4ce');
    for (const x of [-1.52,1.52]) {
      box(x,1.09,-.59,.11,1.99,.12,steel,'metal');
      box(x,.79,.64,.11,1.4,.13,steel,'metal');
    }
    box(0,1.77,0,3.42,.105,1.89,'#19314e').rotation.x=.43;
    for (let col=0;col<8;col++) for (let row=0;row<4;row++) {
      const z=(row-1.5)*.42;
      box((col-3.5)*.408,1.833-z*.458,z,.389,.018,.408,row%2?'#276997':'#214f81').rotation.x=.43;
    }
    beam([-1.67,1.41,.84],[1.67,1.41,.84],.023,'#b5e4ff','glow');
    box(0,.43,.22,.95,.49,.65,ink);
    for (const [i,color] of ['#70b6da','#e9e4cc','#304f78'].entries()) {
      box(0,.72+i*.055,.22,1.12,.052,.62,color);
    }
  },
  'hanwha-impact'({ box, ring }) {
    box(0,.16,0,3.32,.32,1.93,'#415353');
    for (const [i,color] of ['#334249','#375c65','#387a7e','#3a9692','#6ec9b9'].entries()) {
      const x=(i-2)*.58;
      const z=-.37+Math.abs(i-2)*.22;
      const h=2.68-Math.abs(i-2)*.30;
      const angle=(i-2)*.30;
      box(x,.32+h/2,z,.59,h,.075,color,'glass').rotation.y=angle;
      box(x,.37,z,.58,.071,.085,color).rotation.y=angle;
      box(x,.32+h,z,.58,.034,.065,color,'glow').rotation.y=angle;
    }
    ring(0,.343,0,.80,.025,cyan,'glow',Math.PI).rotation.x=-Math.PI/2;
  },
  'hanwha-power'({ box, ring, drum, beam }) {
    box(0,.13,0,3.38,.26,1.94,'#343b42');
    box(0,.41,0,1.65,.30,.93,ink);
    const yaw=.45;
    for (const z of [-.39,-.12,.17,.46]) {
      ring(z*.40,1.49,z,.73,.074,steel,'metal',Math.PI*1.5).rotation.set(0,yaw,.31);
    }
    drum(0,1.49,.02,.23,.99,'#677982','metal').rotation.set(Math.PI/2,0,-yaw);
    for (let i=0;i<12;i++) {
      const a=i*Math.PI/6;
      const blade=box(.18+Math.cos(a)*.44,1.49+Math.sin(a)*.44,.39-Math.cos(a)*.16,.42,.102,.25,'#cbd1ca','metal');
      blade.rotation.set(0,yaw,a+.29);
    }
    beam([-1.39,.39,.59],[-1.39,1.42,.59],.05,amber,'glow');
  },
  'hanwha-ocean'({ box, cone, beam }) {
    box(0,.10,0,3.46,.20,1.96,'#3a6775');
    for (const z of [-.85,.85]) box(0,.219,z,3.37,.022,.047,amber,'glow');
    box(0,.47,.28,2.18,.44,.61,'#234456');
    cone(1.18,.47,.28,.32,.95,'#234456').rotation.z=-Math.PI/2;
    box(-.56,.77,.29,1.12,.17,.58,'#c7dce0');
    box(-1.04,.98,.28,.52,.35,.48,'#ece7db');
    for (const x of [-1.40,1.40]) beam([x,.23,-.77],[x*.88,2.60,-.77],.047,'#c9814c','metal');
    beam([-1.22,2.60,-.77],[1.22,2.60,-.77],.063,'#c9814c','metal');
    beam([.47,2.60,-.77],[.47,1.65,-.77],.019,steel);
    box(.47,1.63,-.77,.17,.13,.16,amber);
  },
  'hanwha-engine'({ box, drum, beam }) {
    box(0,.16,0,3.43,.32,1.96,'#526870');
    box(0,.70,-.09,2.99,.62,1.00,ink);
    for (let i=0;i<6;i++) {
      const x=(i-2.5)*.48;
      drum(x,1.23,-.13,.167,.43,steel,'metal');
      drum(x,1.46,-.13,.204,.092,'#d2d9d5','metal');
      beam([x,.72,.39],[x,.90,.64],.041,'#c79c66','metal');
    }
    beam([-1.37,.90,.64],[1.37,.90,.64],.051,'#c79c66','metal');
    beam([-1.39,1.29,-.59],[1.39,1.29,-.59],.051,steel,'metal');
    for (const x of [-1.42,1.42]) {
      box(x,.40,-.10,.20,.15,1.53,amber,'glow');
      drum(x,.70,-.09,.35,.16,'#a9b6be','metal').rotation.z=Math.PI/2;
    }
  },
  'hanwha-advanced-materials'({ box, drum }) {
    box(0,.13,0,3.46,.26,1.96,'#a78d72');
    for (const [x,yaw,color] of [[-.97,.38,'#657477'],[0,0,'#b4abb6'],[.97,-.40,'#bb9066']]) {
      const panel=box(x,1.56,-.47,.92,2.50,.15,color,x===0?'metal':'');
      panel.rotation.y=yaw;
      if (x===0) {
        box(0,1.56,-.379,.045,2.32,.028,'#f1c799','glow');
        continue;
      }
      for (let row=0;row<6;row++) for (let col=0;col<4;col++) {
        const u=(col-1.5)*.16;
        const y=.74+row*.30;
        const px=x+u*Math.cos(yaw);
        const pz=-.37-u*Math.sin(yaw);
        if (x<0) {
          const weave=box(px,y,pz,.12,.13,.024,(row+col)%2?'#a3b6aa':'#394948');
          weave.rotation.y=yaw;
        } else {
          drum(px,y,pz,.052,.018,'#705b4b').rotation.x=Math.PI/2;
        }
      }
    }
    for (const [x,color] of [[-.94,'#657477'],[0,'#bfbdc9'],[.94,'#c99c76']]) {
      box(x,.37,.63,.66,.21,.46,ink);
      box(x,.52,.63,.53,.09,.39,color);
    }
  },
  'hanwha-totalenergies'({ box, drum, orb, ring, beam }) {
    box(0,.10,0,3.45,.20,1.94,'#a5c2c1');
    box(0,1.40,-.82,3.25,2.39,.19,'#dbe5d8');
    box(0,1.48,-.711,3.09,1.91,.03,'#ebead0','glow');
    const shelf=[[-1.37,.76,-.08],[-.56,.83,.41],[.49,.98,.39],[1.37,1.16,-.12]];
    for (let i=1;i<shelf.length;i++) beam(shelf[i-1],shelf[i],.081,teal);
    box(-.96,.84,.12,.91,.12,.63,ink).rotation.y=-.39;
    box(0,.91,.36,.81,.12,.60,ink);
    box(.94,1.08,.10,.86,.12,.57,ink).rotation.y=.39;
    drum(-.99,1.14,.12,.28,.49,'#93e3d7','glass');
    for (let i=0;i<9;i++) orb(-.99+Math.cos(i*2.4)*.19,1.03+i*.023,.12+Math.sin(i*2.4)*.16,.044,'#d3b47d');
    box(0,1.08,.36,.67,.11,.49,'#7cc7cc','glass').rotation.z=-.18;
    ring(.96,1.43,.09,.25,.09,'#459890').rotation.x=-.51;
  },
  'yeocheon-ncc'({ box, drum, beam }) {
    box(0,.12,0,3.47,.24,1.97,'#52656a');
    for (const [x,h] of [[-1.11,2.38],[-.43,1.87],[.24,2.67],[1.03,1.59]]) {
      drum(x,.24+h/2,-.54,.16,h,steel,'metal');
      for (let y=.63;y<h+.13;y+=.39) drum(x,y,-.54,.207,.044,'#839aa1','metal');
      drum(x,.26+h,-.54,.082,.092,amber,'glow');
    }
    for (const x of [-.90,.83]) {
      drum(x,.49,.39,.33,.49,steel,'metal');
      drum(x,.76,.39,.352,.075,'#8da4ab','metal');
    }
    for (const x of [-1.27,1.29]) beam([x,.24,.67],[x,1.06,.67],.038,ink);
    beam([-1.37,1.06,.67],[1.37,1.06,.67],.049,'#b78b5c','metal');
    beam([1.29,1.06,.67],[1.29,1.06,-.54],.04,amber,'glow');
  },
};
