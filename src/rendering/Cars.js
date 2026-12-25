import { box, poly } from './Sprites.js';

const DK = '#141522';
const GL = '#1c2548';

function ellipse(g, color, x, y, rx, ry, from = 0, to = Math.PI * 2) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, from, to);
  g.fill();
}

function wheels(g, x, w, h) {
  for (const s of [-1, 1]) {
    const left = s < 0 ? -x - w : x;
    box(g, DK, left, -h, w, h);
    box(g, '#383b54', left + w * 0.2, -h * 0.75, w * 0.6, h * 0.5);
  }
}

function lamps(g, color, x, y, w, h) {
  box(g, color, -x - w, y, w, h);
  box(g, color, x, y, w, h);
}

// Rear views, drawn about 232 units wide with the road at y = 0.
// L is the tail-lamp color, brighter while braking.
const DRAW = {
  muscle(g, L) {
    wheels(g,62,40,50);
    box(g,'#a82530',-108,-78,216,44);
    box(g,'#e63946',-100,-104,200,40);
    poly(g,'#f05560',-70,-104,-48,-150,48,-150,70,-104);
    poly(g,GL,-58,-108,-41,-142,41,-142,58,-108);
    box(g,'#fff6e9',-26,-104,14,40);
    box(g,'#fff6e9',12,-104,14,40);
    lamps(g,L,42,-92,48,18);
    ellipse(g,'#999',-60,-28,11,11);
    ellipse(g,'#999',60,-28,11,11);
  },
  formula(g, L) {
    wheels(g,68,48,72);
    box(g,DK,-70,-40,140,8);
    poly(g,'#1d6ff2',-42,-22,-24,-92,24,-92,42,-22);
    ellipse(g,'#ffd23f',0,-100,20,20);
    box(g,GL,-14,-106,28,9);
    box(g,DK,-6,-134,12,20);
    box(g,'#1552b8',-92,-142,184,18);
    box(g,DK,-92,-150,12,56);
    box(g,DK,80,-150,12,56);
    box(g,L,-9,-46,18,14);
  },
  supercar(g, L) {
    wheels(g,70,42,42);
    poly(g,'#c75f00',-116,-30,-108,-72,108,-72,116,-30);
    poly(g,'#ff7b00',-108,-72,-80,-96,80,-96,108,-72);
    poly(g,'#ff9a3d',-66,-96,-34,-124,34,-124,66,-96);
    poly(g,GL,-52,-98,-29,-118,29,-118,52,-98);
    box(g,DK,-92,-64,184,20);
    box(g,L,-86,-59,172,7);
    box(g,DK,-60,-38,120,14);
    ellipse(g,'#777',-16,-31,8,6);
    ellipse(g,'#777',16,-31,8,6);
  },
  buggy(g, L) {
    wheels(g,64,52,70);
    box(g,'#c99f18',-70,-76,140,36);
    box(g,'#ffd23f',-60,-96,120,26);
    g.strokeStyle='#e8e8ee';
    g.lineWidth=9;
    g.strokeRect(-48,-150,96,56);
    box(g,'#888',-30,-70,60,22);
    ellipse(g,DK,0,-108,27,27);
    ellipse(g,'#383b54',0,-108,12,12);
    lamps(g,L,36,-92,20,13);
    for (const x of [-36, -6, 24])ellipse(g,'#fff6a0',x+6,-156,8,8);
  },
  pickup(g, L) {
    wheels(g,60,42,54);
    box(g,DK,-104,-48,208,12);
    box(g,'#2a9d8f',-100,-104,200,60);
    box(g,'#1f766c',-84,-96,168,40);
    box(g,DK,-104,-112,208,10);
    poly(g,'#35b6a7',-74,-112,-64,-166,64,-166,74,-112);
    box(g,GL,-55,-156,110,34);
    lamps(g,L,86,-96,13,42);
    box(g,'#fff6e9',-30,-84,60,12);
    box(g,'#bbb',-70,-44,140,10);
  },
  beetle(g, L) {
    wheels(g,56,36,46);
    ellipse(g,'#6ba6c2',-78,-54,30,30);
    ellipse(g,'#6ba6c2',78,-54,30,30);
    ellipse(g,'#8ecae6',0,-58,80,108,Math.PI,0);
    box(g,'#8ecae6',-80,-60,160,24);
    ellipse(g,GL,0,-112,46,34,Math.PI,0);
    box(g,GL,-46,-113,92,8);
    for(let y=-92;
    y<-60;
    y+=9)box(g,'#6ba6c2',-30,y,60,4);
    ellipse(g,L,-76,-60,9,14);
    ellipse(g,L,76,-60,9,14);
    box(g,'#ccc',-92,-42,184,9);
  },
  van(g, L) {
    wheels(g,52,36,42);
    box(g,'#f4a261',-90,-106,180,74);
    ellipse(g,'#fff6e9',0,-140,90,40,Math.PI,0);
    box(g,'#fff6e9',-90,-142,180,38);
    box(g,GL,-66,-148,132,36);
    box(g,'#fff6e955',-48,-146,12,32);
    box(g,'#fff6e9',-90,-84,180,8);
    lamps(g,L,70,-70,14,26);
    box(g,'#ccc',-96,-40,192,10);
    box(g,'#e63946',-58,-194,116,9);
    box(g,'#1d6ff2',-48,-204,96,9);
  },
  offroad(g, L) {
    wheels(g,66,50,66);
    box(g,DK,-100,-60,200,14);
    box(g,'#5a7d3c',-92,-148,184,90);
    box(g,'#48662f',-92,-92,184,8);
    box(g,GL,-74,-138,148,34);
    ellipse(g,DK,0,-78,36,36);
    ellipse(g,'#999',0,-78,14,14);
    lamps(g,L,70,-92,16,30);
    box(g,DK,-84,-164,168,8);
    for(const x of[-70,-8,54])box(g,DK,x,-160,16,14);
  },
  cyber(g, L) {
    wheels(g,66,42,48);
    poly(g,'#8d96a5',-108,-34,-102,-92,102,-92,108,-34);
    poly(g,'#b8c0cc',-102,-92,0,-160,102,-92);
    poly(g,GL,-62,-101,0,-143,62,-101);
    box(g,L,-98,-84,196,8);
    box(g,DK,-108,-44,216,12);
    g.shadowColor='#4cf';
    g.shadowBlur=14;
    box(g,'#4cf',-80,-28,160,5);
    g.shadowBlur=0;
  },
  patrol(g, L) {
    wheels(g,60,40,48);
    box(g,'#20233a',-106,-82,212,48);
    box(g,'#fff6e9',-100,-106,200,32);
    poly(g,'#2d3150',-72,-106,-52,-150,52,-150,72,-106);
    poly(g,GL,-60,-110,-44,-142,44,-142,60,-110);
    box(g,DK,-46,-162,92,12);
    g.shadowBlur=18;
    g.shadowColor='#f33';
    box(g,'#ff3b3b',-42,-168,38,14);
    g.shadowColor='#38f';
    box(g,'#3b82ff',4,-168,38,14);
    g.shadowBlur=0;
    lamps(g,L,60,-96,36,15);
    box(g,'#20233a',-34,-66,68,16);
  },
};

/** The cars the player can pick. `traffic` is the color other drivers avoid. */
export const CARS = [
  { id: 'muscle', name: 'Muscle car', traffic: '#e3132c' },
  { id: 'formula', name: 'Formula', traffic: '#2f6bff' },
  { id: 'supercar', name: 'Sports car', traffic: '#ff7a1a' },
  { id: 'buggy', name: 'Dune buggy', traffic: '#ffd23f' },
  { id: 'pickup', name: 'Pickup truck', traffic: '#2a9d8f' },
  { id: 'beetle', name: 'Retro beetle', traffic: '#8ecae6' },
  { id: 'van', name: 'Surf van', traffic: '#f4a261' },
  { id: 'offroad', name: 'Off-road 4x4', traffic: '#5a7d3c' },
  { id: 'cyber', name: 'Cyber wedge', traffic: '#b8c0cc' },
  { id: 'patrol', name: 'Night patrol', traffic: '#1b1b22' },
];

export function drawPlayerCar(g, cx, by, w, id, { brake = false, steerTilt = 0, speedRatio = 0 } = {}) {
  g.save();
  g.translate(cx, by);
  g.rotate(steerTilt * 0.065);
  g.scale(w / 200, w / 200);

  box(g, '#0005', -120, -6, 240, 14);
  (DRAW[id] || DRAW[CARS[0].id])(g, brake ? '#ff2a2a' : '#c2213d');

  if (speedRatio > 0.35) {
    box(g, '#ff9f1c', -40, -26, 16, 9);
    box(g, '#ff9f1c', 24, -26, 16, 9);
  }
  if (brake) {
    g.globalAlpha = 0.35;
    ellipse(g, '#ff2a2a', -62, -76, 34, 18);
    ellipse(g, '#ff2a2a', 62, -76, 34, 18);
  }
  g.restore();
}
