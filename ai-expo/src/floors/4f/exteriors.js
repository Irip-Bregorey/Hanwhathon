const oak = '#b18057';
const cream = '#eee0c8';
const navy = '#243750';
const sage = '#96ad91';
const brass = '#e0b47e';
const mint = '#aacdd4';

function chair(box, x, z, color, yaw) {
  box(x,.43,z,.53,.16,.48,color).rotation.y=yaw;
  box(x+Math.sin(yaw)*.20,.67,z+Math.cos(yaw)*.20,.52,.43,.095,color).rotation.y=yaw;
  box(x,.22,z,.12,.33,.12,oak);
}

export const financeExteriors = {
  'hanwha-life'({ box, ring, drum, orb }) {
    box(0,.08,0,3.46,.16,1.96,'#c9a47d');
    for (const side of [-1,1]) {
      box(side*1.39,.69,-.48,.18,1.23,.26,oak);
    }
    ring(0,1.26,-.48,1.39,.095,oak,'',Math.PI);
    box(0,1.74,-.86,2.23,.94,.14,'#d8c5ac');
    for (const [i,x] of [-.72,0,.72].entries()) {
      orb(x,1.91,-.77,.082+i*.016,['#d68f65','#a36954','#77614f'][i]);
      box(x,1.68,-.77,.16+i*.026,.28,.08,['#d68f65','#a36954','#77614f'][i]);
    }
    box(0,1.50,-.76,1.73,.023,.026,brass,'glow');
    for (const [x,z,yaw] of [[-.80,-.01,.70],[0,-.30,0],[.80,-.01,-.70]]) {
      box(x,.37,z,.86,.27,.51,'#b56e55').rotation.y=yaw;
      box(x-.13*Math.sin(yaw),.56,z-.18*Math.cos(yaw),.86,.35,.10,'#a95d51').rotation.y=yaw;
    }
    drum(0,.37,.52,.075,.44,oak);
    drum(0,.62,.52,.36,.08,cream);
  },
  'hanwha-general-insurance'({ box, beam, drum, label }) {
    box(0,.08,0,3.46,.16,1.96,'#c3af90');
    box(0,.91,-.84,3.33,1.68,.13,'#dfcdb0');
    box(-1.58,.91,-.12,.13,1.68,1.55,'#d5bb98');
    for (const side of [-1,1]) {
      const peak=[0,2.65,-.63];
      beam([side*1.61,1.76,-.63],peak,.074,oak);
      beam([side*1.61,1.76,.64],[0,2.65,.64],.074,oak);
      beam([side*1.61,1.76,-.63],[side*1.61,1.76,.64],.045,oak);
    }
    beam([0,2.65,-.75],[0,2.65,.67],.061,oak);
    box(-.74,.33,-.15,1.09,.34,.49,'#9fae99');
    box(-.74,.58,-.35,1.09,.28,.14,'#8b9d89');
    box(-.57,1.22,-.757,.58,.52,.025,'#9fc6d6','glow');
    box(-.57,1.22,-.739,.025,.53,.015,cream);
    box(-.57,1.22,-.739,.59,.026,.015,cream);
    box(.81,.34,.32,.84,.30,.40,'#9c593e');
    box(.71,.55,.32,.48,.17,.38,'#ccc19f');
    for (const x of [.58,1.08]) for (const z of [.13,.51]) drum(x,.22,z,.10,.06,navy).rotation.x=Math.PI/2;
    box(1.21,.63,.73,.13,.93,.12,oak);
    box(1.21,1.04,.74,.88,.24,.13,oak);
    label(1.21,1.04,.81,.85,.21,brass,navy);
  },
  'hanwha-life-financial-service'({ box, beam }) {
    box(0,.072,0,3.45,.144,1.96,'#d4ddd5');
    const panels=[[-1.31,-.17,.83],[-.90,-.61,.49],[0,-.85,0],[.90,-.61,-.49],[1.31,-.17,-.83]];
    for (const [x,z,yaw] of panels) {
      box(x,1.14,z,.71,2.09,.073,mint,'glass').rotation.y=yaw;
      box(x,.13,z,.7,.08,.106,'#bdc9c3').rotation.y=yaw;
      box(x,2.19,z,.69,.027,.047,'#cce9e9','glow').rotation.y=yaw;
    }
    chair(box,-.81,.23,'#849e9e',-Math.PI/2);
    chair(box,.81,.16,'#849e9e',Math.PI/2);
    box(0,.65,.24,.68,.09,.80,cream);
    box(0,.38,.24,.10,.47,.12,oak);
    box(.02,1.04,.15,.035,.59,.51,'#62818f');
    beam([.04,1.08,-.03],[.04,1.08,.34],.016,'#d4f1ee','glow');
  },
  'hanwha-investment-securities'({ box, beam }) {
    box(0,.074,0,3.45,.148,1.96,navy);
    box(0,1.43,-.84,3.44,2.54,.16,'#152a4c');
    box(-1.62,1.43,-.20,.16,2.54,1.37,'#152a4c');
    for (const y of [.83,1.20,1.57,1.94,2.31]) {
      box(0,y,-.747,3.21,.013,.024,'#37526a');
      box(-1.526,y,-.19,.019,.012,1.23,'#37526a');
    }
    const points=[[-1.52,.95,.41],[-1.52,1.43,.04],[-1.52,1.31,-.43],[-1.52,1.74,-.73],[-.98,1.28,-.73],[-.39,1.73,-.73],[.25,1.62,-.73],[.76,2.02,-.73],[1.51,2.24,-.73]];
    for (let i=1;i<points.length;i++) beam(points[i-1],points[i],.024,'#6ce3d8','glow');
    for (const [i,h] of [.24,.43,.32,.55,.49].entries()) {
      box(.20+i*.26,.60+h/2,-.735,.13,h,.026,i%2?'#f0c187':'#577ba2');
    }
    box(.66,.57,.40,.15,.98,.21,navy);
    box(.66,1.13,.40,.92,.11,.46,'#657689').rotation.x=-.15;
  },
  'hanwha-asset-management'({ box, drum, ring, sector }) {
    box(0,.079,0,3.43,.158,1.97,'#c1b8c7');
    for (const radius of [.48,.79,1.08]) ring(0,1.60,-.82,radius,.025,'#75628c');
    drum(0,.31,.06,.58,.46,'#554961');
    drum(0,.55,.06,.86,.10,'#746780');
    for (const [i,color] of ['#8b7cae','#618f9d','#9cb499','#e1b48e','#d4ccd9'].entries()) {
      const h=.13+i*.073;
      sector(0,.60+h/2,.06,.90,h,i*Math.PI*2/5,Math.PI*2/5-.07,color);
    }
    box(0,.19,-.81,2.21,.10,.11,'#c08761');
  },
  'hanwha-savings-bank'({ box, drum }) {
    box(0,.084,0,3.47,.168,1.96,'#caaa80');
    const steps=[.87,.77,.65,.51,.36];
    for (const [i,r] of steps.entries()) {
      drum(-.66,.38+i*.405,-.07,r,.40,i%2?'#b4cda3':sage);
      drum(-.66,.57+i*.405,-.07,r+.009,.055,'#d9bf98');
    }
    box(.91,.48,.33,1.22,.68,.80,'#cba57a');
    box(.91,.87,.33,1.29,.12,.86,cream);
    box(.98,1.17,.17,.62,.48,.07,'#a8bb9f','glass');
    box(.98,.98,.17,.65,.065,.11,sage);
  },
};
