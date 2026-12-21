import { useEffect, useRef } from 'react';

const lerp = (start, end, amount) => start + (end - start) * amount;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const hash = (value) => {
  const number = Math.sin(value * 127.1) * 43758.5453;
  return number - Math.floor(number);
};

function createRavenDrawing() {
  const TAU = Math.PI * 2;

  function feather(context, x, y, angle, length, width, base, edge, rachis) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    const gradient = context.createLinearGradient(0, -width, 0, width);
    gradient.addColorStop(0, edge);
    gradient.addColorStop(0.45, base);
    gradient.addColorStop(1, '#030305');
    context.fillStyle = gradient;
    context.beginPath();
    context.moveTo(0, -width * 0.55);
    context.bezierCurveTo(length * 0.35, -width * 1.05, length * 0.8, -width * 0.85, length, -width * 0.05);
    context.bezierCurveTo(length * 0.92, width * 0.6, length * 0.4, width * 0.85, 0, width * 0.5);
    context.closePath();
    context.fill();
    if (rachis) {
      context.strokeStyle = rachis;
      context.lineWidth = 0.45;
      context.beginPath();
      context.moveTo(1, 0);
      context.quadraticCurveTo(length * 0.5, -width * 0.28, length * 0.93, -width * 0.08);
      context.stroke();
    }
    context.restore();
  }

  function leg(context, hipX, hipY, footX, footY, params, far, curl) {
    const color = far ? '#131318' : '#23232b';
    const kneeX = lerp(hipX, footX, 0.42) - 7 * (1 - params.fly);
    const kneeY = lerp(hipY, footY, 0.42);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = color;
    context.lineWidth = 3.1;
    context.beginPath();
    context.moveTo(hipX, hipY);
    context.quadraticCurveTo(kneeX, kneeY, footX, footY - 1.5);
    context.stroke();
    context.strokeStyle = far ? '#1f1f26' : '#4a4a55';
    context.lineWidth = 0.55;
    for (let index = 1; index < 6; index += 1) {
      const t = 0.45 + index * 0.1;
      const x = (1 - t) ** 2 * hipX + 2 * (1 - t) * t * kneeX + t ** 2 * footX;
      const y = (1 - t) ** 2 * hipY + 2 * (1 - t) * t * kneeY + t ** 2 * (footY - 1.5);
      context.beginPath();
      context.moveTo(x - 1.4, y);
      context.lineTo(x + 1.4, y - 0.5);
      context.stroke();
    }
    [[15, 0, 2.3], [12, 2.2, 2], [9, -1.2, 1.8], [-10, 0.8, 2.1]].forEach(([dx, dy, width]) => {
      const sign = Math.sign(dx);
      const endX = footX + dx * (1 - curl * 0.6);
      const endY = footY + dy + curl * 7;
      context.strokeStyle = color;
      context.lineWidth = width;
      context.beginPath();
      context.moveTo(footX, footY - 1);
      context.quadraticCurveTo(footX + dx * 0.55, footY - 3 + curl * 3, endX, endY);
      context.stroke();
      context.strokeStyle = far ? '#08080a' : '#0b0b0d';
      context.lineWidth = 1.15;
      context.beginPath();
      context.moveTo(endX, endY);
      context.quadraticCurveTo(endX + sign * 4, endY, endX + sign * 4.6, endY + 3.6);
      context.stroke();
    });
  }

  function wing(context, params, side, anchor) {
    const phase = params.phase;
    const amplitude = params.amp;
    const angle = lerp(0.12, Math.sin(phase) * 1.08 + 0.12, amplitude);
    const secondAngle = lerp(0.05, Math.sin(phase - 0.85) * 1.38 + 0.1, amplitude);
    const fold = amplitude * Math.max(0, Math.cos(phase)) * 0.45;
    const axisCos = Math.cos(params.axis);
    const axisSin = Math.sin(params.axis);
    const project = (x, y, z) => {
      const vertical = -y + z * side * 0.34;
      return [
        anchor[0] + x * axisCos - vertical * axisSin + z * side * 0.1,
        anchor[1] + x * axisSin + vertical * axisCos,
      ];
    };
    const radial = (distance, value) => [Math.sin(value) * distance, Math.cos(value) * distance];
    const [elbowY, elbowZ] = radial(34 * params.spread, angle);
    const elbow = [6, elbowY, elbowZ];
    const [wristY, wristZ] = radial(30 * params.spread, secondAngle);
    const wrist = [6 - 30 * params.spread * fold, elbowY + wristY, elbowZ + wristZ];
    const lightSide = side > 0;
    const featherBase = lightSide ? '#0b0c12' : '#06070a';
    const featherEdge = lightSide ? '#2b3350' : '#151a2a';
    const drawFeather = (base, x, y, z, length, width, color, edge) => {
      const start = project(...base);
      const end = project(base[0] + x * length, base[1] + y * length, base[2] + z * length);
      feather(
        context,
        start[0],
        start[1],
        Math.atan2(end[1] - start[1], end[0] - start[0]),
        Math.hypot(end[0] - start[0], end[1] - start[1]) + 1,
        width,
        color,
        edge,
        lightSide ? 'rgba(150,165,205,.22)' : null,
      );
    };
    for (let index = 10; index >= 0; index -= 1) {
      const t = index / 10;
      const base = [
        lerp(wrist[0], wrist[0] - 4, t),
        lerp(elbow[1], wrist[1], 0.55 + t * 0.45),
        lerp(elbow[2], wrist[2], 0.55 + t * 0.45),
      ];
      const fan = lerp(1.42, 0.24 + fold, t) * params.spread + (1 - params.spread) * 1.45;
      const lateral = Math.sin(Math.PI / 2 - fan);
      const back = -Math.cos(Math.PI / 2 - fan);
      const featherAngle = secondAngle + t * t * Math.sin(phase - 1.5) * 0.38 * amplitude;
      drawFeather(
        base,
        back,
        Math.sin(featherAngle) * lateral,
        Math.cos(featherAngle) * lateral,
        lerp(40, 56, Math.sin(t * 2.3)) * (0.75 + 0.25 * params.spread),
        lerp(5.4, 3.6, t),
        featherBase,
        featherEdge,
      );
    }
    for (let index = 0; index < 10; index += 1) {
      const t = index / 9;
      drawFeather([lerp(-4, 6, t), lerp(0, elbow[1], t), lerp(3, elbow[2], t)], -1, Math.sin(angle) * 0.12, 0.1 * t, lerp(34, 40, t), 5.6, featherBase, featherEdge);
    }
    for (let row = 0; row < 3; row += 1) {
      for (let index = 0; index < 9; index += 1) {
        const t = index / 8;
        const far = t * 1.55;
        const base = far < 1
          ? [lerp(0, 8, far) - row * 1.5, lerp(0, elbow[1], far), lerp(2, elbow[2], far)]
          : [lerp(8, wrist[0] + 3, far - 1) - row, lerp(elbow[1], wrist[1], far - 1), lerp(elbow[2], wrist[2], far - 1)];
        const lightColors = ['#0d0f17', '#11141f', '#151a29'];
        const darkColors = ['#08090d', '#08090d', '#08090d'];
        const lightEdges = ['#303a5c', '#3a4568', '#414d74'];
        drawFeather(
          base,
          -1,
          Math.sin(angle) * 0.1,
          0.16 * t,
          23 - row * 5.5,
          4.5 - row * 0.6,
          lightSide ? lightColors[row] : darkColors[row],
          lightSide ? lightEdges[row] : '#1a2032',
        );
      }
    }
    const start = project(0, 1, 0);
    const elbowPoint = project(...elbow);
    const wristPoint = project(...wrist);
    context.strokeStyle = lightSide ? 'rgba(16,18,28,.75)' : 'rgba(7,8,11,.75)';
    context.lineWidth = 2.4;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(...start);
    context.lineTo(...elbowPoint);
    context.lineTo(...wristPoint);
    context.stroke();
  }

  function tail(context, params) {
    for (let index = 0; index < 9; index += 1) {
      const featherIndex = index < 5 ? index : 8 - (index - 5);
      const t = featherIndex / 8 - 0.5;
      feather(
        context,
        -26,
        3,
        Math.PI - 0.02 + t * (0.22 + params.fan * 1.05) + params.queue,
        48 - Math.abs(t) * (14 - params.fan * 8),
        6.2,
        '#090a0f',
        '#242b42',
        'rgba(140,155,195,.2)',
      );
    }
  }

  function body(context, params) {
    context.save();
    context.scale(1, 1 + params.puff * 0.13);
    context.beginPath();
    context.moveTo(-32, -2);
    context.bezierCurveTo(-22, -19, 8, -25, 28, -19);
    context.bezierCurveTo(46, -13, 48, 8, 36, 17);
    context.bezierCurveTo(20, 28, -10, 25, -24, 13);
    context.bezierCurveTo(-31, 8, -35, 3, -32, -2);
    context.closePath();
    const gradient = context.createRadialGradient(8, -18, 2, 4, 0, 52);
    gradient.addColorStop(0, '#2a3048');
    gradient.addColorStop(0.3, '#12141d');
    gradient.addColorStop(0.72, '#08080c');
    gradient.addColorStop(1, '#030304');
    context.fillStyle = gradient;
    context.fill();
    context.save();
    context.clip();
    let index = 0;
    for (let y = -22; y < 28; y += 5.2) {
      for (let x = 44; x > -34; x -= 6.4) {
        index += 1;
        const px = x + hash(index) * 3.4 + ((y / 5.2) & 1) * 3;
        const py = y + hash(index + 9) * 2.6;
        const light = Math.max(0, 1 - (py + 22) / 40);
        context.strokeStyle = `rgba(${70 + (light * 70 | 0)},${82 + (light * 78 | 0)},${125 + (light * 95 | 0)},${(0.07 + light * 0.2 + hash(index + 3) * 0.08).toFixed(3)})`;
        context.lineWidth = 0.65;
        context.beginPath();
        context.moveTo(px, py - 3);
        context.quadraticCurveTo(px - 7, py - 1.5, px - 9, py + 1.2);
        context.stroke();
      }
    }
    const sheen = context.createLinearGradient(-20, -24, 30, 4);
    sheen.addColorStop(0, 'rgba(60,110,120,0)');
    sheen.addColorStop(0.45, 'rgba(78,92,170,.16)');
    sheen.addColorStop(0.7, 'rgba(70,140,135,.1)');
    sheen.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = sheen;
    context.fillRect(-40, -30, 95, 60);
    context.restore();
    context.restore();
  }

  function foldedWing(context, params) {
    context.save();
    context.translate(20, -9);
    context.rotate(params.puff * 0.05);
    for (let index = 0; index < 8; index += 1) {
      const t = index / 7;
      feather(context, -20 - t * 6, 4 + t * 7, Math.PI - 0.14 - t * 0.06, lerp(58, 36, t), 5.2, '#07080c', '#252c45', 'rgba(140,155,200,.25)');
    }
    for (let index = 0; index < 8; index += 1) {
      const t = index / 7;
      feather(context, -6 - t * 5, -1 + t * 14, Math.PI - 0.12 + t * 0.04, lerp(38, 27, t), 6, '#0b0d14', '#313a5c', 'rgba(150,165,210,.22)');
    }
    for (let row = 2; row >= 0; row -= 1) {
      for (let index = 0; index < 6; index += 1) {
        const t = index / 5;
        feather(context, 8 - row * 9 - t * 4, -5 + t * (15 + row * 2), Math.PI - 0.3 + t * 0.3, 18, 4.8, ['#0f1119', '#0c0e16', '#0a0b11'][row], ['#414e78', '#364063', '#2b3350'][row], 'rgba(160,175,220,.16)');
      }
    }
    context.restore();
  }

  function head(context, params) {
    context.save();
    for (let index = 0; index < 13; index += 1) {
      const t = index / 12;
      feather(context, lerp(-4, 17, t), lerp(-9, 6, t), lerp(2.55, 1.55, t) + Math.sin(params.time * 0.0013 + index) * 0.02 + params.beak * 0.18, lerp(17, 23, hash(index)), 3.3, '#0a0b11', '#2e3652', 'rgba(150,165,210,.2)');
    }
    context.beginPath();
    context.moveTo(-10, 2);
    context.bezierCurveTo(-13, -17, 6, -25, 19, -17);
    context.bezierCurveTo(29, -11, 31, 0, 25, 9);
    context.bezierCurveTo(15, 19, -6, 19, -10, 2);
    context.closePath();
    const gradient = context.createRadialGradient(8, -15, 1, 6, -2, 32);
    gradient.addColorStop(0, '#313957');
    gradient.addColorStop(0.35, '#14161f');
    gradient.addColorStop(1, '#050507');
    context.fillStyle = gradient;
    context.fill();
    context.save();
    context.clip();
    for (let index = 0; index < 70; index += 1) {
      const x = -10 + hash(index) * 38;
      const y = -20 + hash(index + 50) * 36;
      const light = Math.max(0, 1 - (y + 20) / 28);
      context.strokeStyle = `rgba(125,142,200,${(0.07 + light * 0.2).toFixed(3)})`;
      context.lineWidth = 0.5;
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(x - 3, y + 0.6, x - 5.5, y + 2);
      context.stroke();
    }
    context.restore();
    context.save();
    context.translate(23, 4);
    context.rotate(params.beak * 0.42);
    if (params.beak > 0.08) {
      context.fillStyle = '#3a1418';
      context.beginPath();
      context.moveTo(0, -2);
      context.lineTo(24, -0.5);
      context.lineTo(0, 3);
      context.fill();
    }
    let beakGradient = context.createLinearGradient(0, -1, 0, 8);
    beakGradient.addColorStop(0, '#2b2c31');
    beakGradient.addColorStop(1, '#060607');
    context.fillStyle = beakGradient;
    context.beginPath();
    context.moveTo(-2, -1);
    context.bezierCurveTo(9, 0, 20, 0.5, 30, 0.5);
    context.bezierCurveTo(22, 6.5, 10, 8.5, -1, 7);
    context.closePath();
    context.fill();
    context.restore();
    context.save();
    context.translate(22, -2);
    context.rotate(-params.beak * 0.1);
    beakGradient = context.createLinearGradient(8, -9, 12, 7);
    beakGradient.addColorStop(0, '#5b5d66');
    beakGradient.addColorStop(0.28, '#25262b');
    beakGradient.addColorStop(1, '#050506');
    context.fillStyle = beakGradient;
    context.beginPath();
    context.moveTo(-3, -9);
    context.bezierCurveTo(12, -12, 27, -6, 35, 7.5);
    context.bezierCurveTo(35.6, 10.5, 33.5, 10.5, 32, 8);
    context.bezierCurveTo(23, 5.5, 10, 6.5, -1, 6);
    context.closePath();
    context.fill();
    context.strokeStyle = 'rgba(205,210,225,.38)';
    context.lineWidth = 0.8;
    context.beginPath();
    context.moveTo(5, -8.2);
    context.bezierCurveTo(16, -8, 25, -3.5, 31.5, 4);
    context.stroke();
    context.strokeStyle = 'rgba(0,0,0,.7)';
    context.lineWidth = 0.6;
    context.beginPath();
    context.moveTo(1, 3);
    context.bezierCurveTo(12, 3, 23, 3, 31, 6.5);
    context.stroke();
    for (let index = 0; index < 12; index += 1) {
      const t = index / 11;
      context.strokeStyle = index % 3 ? '#08080b' : '#1d2130';
      context.lineWidth = 0.8;
      context.beginPath();
      context.moveTo(-5, -8 + t * 9);
      context.quadraticCurveTo(5, -9 + t * 8, 11 + hash(index + 7) * 7, -6.5 + t * 7.5);
      context.stroke();
    }
    context.restore();
    const eyeX = 13;
    const eyeY = -6.5;
    context.beginPath();
    context.arc(eyeX, eyeY, 4.3, 0, TAU);
    context.fillStyle = '#020203';
    context.fill();
    const iris = context.createRadialGradient(eyeX - 0.6, eyeY - 0.6, 0.3, eyeX, eyeY, 3.5);
    iris.addColorStop(0, '#4a3020');
    iris.addColorStop(0.6, '#1d100a');
    iris.addColorStop(1, '#050302');
    context.beginPath();
    context.arc(eyeX, eyeY, 3.35, 0, TAU);
    context.fillStyle = iris;
    context.fill();
    context.beginPath();
    context.arc(eyeX + params.eye * 0.7, eyeY, 1.75, 0, TAU);
    context.fillStyle = '#000';
    context.fill();
    context.beginPath();
    context.arc(eyeX + 1.25, eyeY - 1.35, 0.95, 0, TAU);
    context.fillStyle = 'rgba(235,240,255,.92)';
    context.fill();
    context.beginPath();
    context.arc(eyeX - 1.3, eyeY + 1.3, 0.45, 0, TAU);
    context.fillStyle = 'rgba(235,240,255,.35)';
    context.fill();
    if (params.blink > 0.01) {
      context.save();
      context.beginPath();
      context.arc(eyeX, eyeY, 4.35, 0, TAU);
      context.clip();
      context.fillStyle = params.sleep > 0.5 ? '#1b1c24' : 'rgba(168,176,190,.9)';
      context.fillRect(eyeX - 5, eyeY - 5, 10, 10 * params.blink);
      context.restore();
    }
    context.restore();
  }

  function draw(context, params) {
    const flight = params.fly;
    const axis = lerp(-0.66, -0.07, flight) + params.pitch;
    const headX = 0;
    const headY = lerp(-37 + params.crouch * 9, -37, flight);
    const cosine = Math.cos(axis);
    const sine = Math.sin(axis);
    const world = (x, y) => [headX + x * cosine - y * sine, headY + x * sine + y * cosine];
    const shoulder = world(12, -10);
    const wingOpen = Math.min(1, params.open);
    if (wingOpen > 0.01) {
      context.save();
      context.globalAlpha = wingOpen;
      wing(context, { ...params, axis, spread: 0.35 + 0.65 * wingOpen }, -1, [shoulder[0] + 3, shoulder[1] - 2]);
      context.restore();
    }
    const drawLeg = (offset, far) => {
      const anchor = world(offset, 15);
      const footX = lerp(offset * 0.5 + (far ? 6 : -3), anchor[0] - 13, flight);
      const footY = lerp(far ? -1.5 : 0, anchor[1] + 9, flight) - (far ? params.stepB : params.stepA);
      leg(context, anchor[0], anchor[1], footX, footY, params, far, Math.max(flight, (far ? params.stepB : params.stepA) / 12));
    };
    drawLeg(5, true);
    context.save();
    context.translate(headX, headY);
    context.rotate(axis);
    tail(context, params);
    context.restore();
    drawLeg(-1, false);
    context.save();
    context.translate(headX, headY);
    context.rotate(axis);
    body(context, params);
    if (wingOpen < 0.99) {
      context.save();
      context.globalAlpha = 1 - wingOpen;
      foldedWing(context, params);
      context.restore();
    }
    context.translate(lerp(30, 37, flight) - params.tuck * 9, lerp(-12, -7, flight) + params.tuck * 7);
    context.rotate(-axis * lerp(1, 0.55, flight) + params.head);
    context.scale(0.88, 0.88);
    head(context, params);
    context.restore();
    if (wingOpen > 0.01) {
      context.save();
      context.globalAlpha = wingOpen;
      wing(context, { ...params, axis, spread: 0.35 + 0.65 * wingOpen }, 1, shoulder);
      context.restore();
    }
  }

  return draw;
}

function defaultParams() {
  return {
    fly: 0,
    open: 0,
    amp: 0,
    phase: 0,
    pitch: 0,
    crouch: 0,
    head: 0,
    beak: 0,
    blink: 0,
    sleep: 0,
    tuck: 0,
    puff: 0,
    fan: 0,
    queue: 0,
    stepA: 0,
    stepB: 0,
    eye: 0,
    time: 0,
  };
}

export default function Raven({ enabled }) {
  const rootRef = useRef(null);
  const bubbleRef = useRef(null);

  useEffect(() => {
    if (!enabled || !rootRef.current) return undefined;
    const root = rootRef.current;
    const canvas = root.querySelector('canvas');
    const zone = root.querySelector('button');
    const context = canvas.getContext('2d');
    const drawBird = createRavenDrawing();
    const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    const width = 300;
    const height = 290;
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const position = { x: window.innerWidth + 200, y: Math.min(190, window.innerHeight / 3) };
    const target = { x: position.x, y: position.y };
    const pointer = { x: -999, y: -999 };
    const params = defaultParams();
    const sayings = [
      'Kraa. Je veille sur le charnier.',
      'Une clé privée ne se prête pas.',
      'Glisse-moi où tu veux. Je reviendrai.',
      'Les pierres du fond ont eu le temps.',
    ];
    let active = true;
    let dragging = false;
    let moved = false;
    let dragOrigin = null;
    let flightStart = 0;
    let nextFlight = performance.now() + 7000;
    let bubbleTimeout = 0;
    let initialFlightTimeout = 0;
    let animationFrame = 0;
    let messageIndex = 0;
    let facing = -1;

    function findTarget(initial = false) {
      const candidates = [];
      const addTargets = (selector, xRatio, yOffset, weight) => {
        document.querySelectorAll(selector).forEach((element) => {
          const rect = element.getBoundingClientRect();
          const x = rect.left + rect.width * xRatio;
          const y = rect.top + (typeof yOffset === 'function' ? yOffset(rect) : yOffset);
          if (rect.width && y > 84 && y < window.innerHeight - 4 && x > 34 && x < window.innerWidth - 34) {
            candidates.push({ x, y, weight, selector });
          }
        });
      };
      addTargets('.logo', 0.3, 9, 2);
      addTargets('header.main-header nav a', 0.5, 2, 1.2);
      const stones = [...document.querySelectorAll('.topic-stone .stone')];
      for (let index = 0; index < Math.min(7, stones.length); index += 1) {
        const stone = stones[Math.floor(Math.random() * stones.length)];
        const rect = stone.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + 6;
        if (rect.width && y > 84 && y < window.innerHeight - 4) {
          candidates.push({ x, y, weight: 2.2, selector: '.topic-stone .stone' });
        }
      }
      addTargets('.mur img', 0.112, (rect) => rect.height * 0.256, 4);
      if (!candidates.length) {
        candidates.push({
          x: 70 + Math.random() * (window.innerWidth - 140),
          y: window.innerHeight - 3,
          weight: 0.5,
        });
      }
      let candidate;
      if (initial) {
        candidate = candidates.find(({ selector }) => selector === '.topic-stone .stone')
          || candidates.find(({ selector }) => selector === 'header.main-header nav a')
          || candidates.find(({ selector }) => selector === '.logo');
      }
      if (!candidate) {
        let weight = Math.random() * candidates.reduce((total, item) => total + item.weight, 0);
        candidate = candidates.find((item) => {
          weight -= item.weight;
          return weight <= 0;
        }) || candidates[0];
      }
      position.startX = position.x;
      position.startY = position.y;
      flightStart = performance.now();
      target.x = clamp(candidate.x, 34, window.innerWidth - 34);
      target.y = clamp(candidate.y, 0, window.innerHeight - 4);
      if (target.x !== position.x) facing = target.x > position.x ? 1 : -1;
    }

    function speak(text) {
      const bubble = bubbleRef.current;
      bubble.textContent = text;
      bubble.classList.add('visible');
      window.clearTimeout(bubbleTimeout);
      bubbleTimeout = window.setTimeout(() => bubble.classList.remove('visible'), 4000);
      messageIndex = (messageIndex + 1) % sayings.length;
    }

    function frame(now) {
      if (!active) return;
      animationFrame = requestAnimationFrame(frame);
      const delta = Math.min(0.033, Math.max(0.004, (now - (params.time || now)) / 1000 || 0.016));
      const elapsed = now - flightStart;
      const distance = Math.hypot(target.x - position.x, target.y - position.y);
      const flying = distance > 12 && !dragging;
      if (!dragging && now > nextFlight && !flying) {
        findTarget();
        nextFlight = now + 6500 + Math.random() * 7000;
      }
      if (flying) {
        if (reduced) {
          position.x = target.x;
          position.y = target.y;
          nextFlight = now + 6000;
        } else {
          const progress = clamp(elapsed / clamp(900 + distance / 2, 1050, 2600), 0, 1);
          const eased = progress * progress * (3 - 2 * progress);
          const startX = position.startX ?? position.x;
          const startY = position.startY ?? position.y;
          position.startX = startX;
          position.startY = startY;
          position.x = lerp(startX, target.x, eased);
          position.y = lerp(startY, target.y, eased) - Math.sin(progress * Math.PI) * Math.min(190, distance * 0.32 + 55);
          if (progress >= 1) {
            position.x = target.x;
            position.y = target.y;
            position.startX = target.x;
            position.startY = target.y;
          }
        }
      } else {
        position.x = lerp(position.x, target.x, 1 - Math.exp(-delta * 20));
        position.y = lerp(position.y, target.y, 1 - Math.exp(-delta * 20));
      }
      const headX = position.x + facing * 22;
      const headY = position.y - 62;
      const lookDistance = Math.hypot(pointer.x - headX, pointer.y - headY);
      params.head = lookDistance < 460
        ? clamp(Math.atan2(pointer.y - headY, Math.max(30, (pointer.x - headX) * facing)) * 0.75, -0.6, 0.75)
        : Math.sin(now / 1700) * 0.12;
      params.fly = lerp(params.fly, flying ? 1 : 0, 1 - Math.exp(-delta * 7));
      params.open = lerp(params.open, flying ? 1 : 0, 1 - Math.exp(-delta * 12));
      params.amp = lerp(params.amp, flying ? 1 : 0, 1 - Math.exp(-delta * 8));
      params.pitch = lerp(params.pitch, flying ? -0.35 : 0, 1 - Math.exp(-delta * 6));
      params.phase += delta * (flying ? 11 : 4) * Math.PI * 2;
      params.puff = 0.12 + 0.1 * Math.sin(now / 460);
      params.blink = Math.sin(now / 2600) > 0.995 ? 1 : 0;
      params.beak = params.beak * Math.exp(-delta * 5);
      params.time = now;
      root.style.transform = `translate3d(${position.x.toFixed(2)}px,${position.y.toFixed(2)}px,0) scaleX(${facing})`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, width, height);
      context.translate(150, 205);
      context.save();
      context.globalAlpha = flying ? 0.15 : 0.8;
      context.scale(1, 0.16);
      const shadow = context.createRadialGradient(0, 0, 0, 0, 0, 42);
      shadow.addColorStop(0, 'rgba(0,0,0,.55)');
      shadow.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = shadow;
      context.beginPath();
      context.arc(0, 0, 42, 0, Math.PI * 2);
      context.fill();
      context.restore();
      context.translate(0, Math.sin(params.phase) * 2.2 * params.fly);
      context.scale(facing * 0.72, 0.72);
      drawBird(context, params);
      const bubble = bubbleRef.current;
      if (bubble.classList.contains('visible')) {
        bubble.style.transform = `translate(${clamp(position.x - 110, 8, window.innerWidth - 238)}px,${Math.max(8, position.y - 112)}px)`;
      }
    }

    function pointerDown(event) {
      if (event.button !== 0) return;
      zone.setPointerCapture(event.pointerId);
      dragging = true;
      moved = false;
      dragOrigin = { x: event.clientX, y: event.clientY };
    }

    function pointerMove(event) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (!dragging) return;
      if (!moved && Math.hypot(event.clientX - dragOrigin.x, event.clientY - dragOrigin.y) > 6) {
        moved = true;
        speak('Kraa ! Lâche-moi !');
      }
      if (moved) {
        position.x = event.clientX;
        position.y = event.clientY + 42;
        target.x = position.x;
        target.y = position.y;
      }
    }

    function pointerUp(event) {
      if (!dragging) return;
      dragging = false;
      if (moved) {
        findTarget();
        nextFlight = performance.now() + 500;
      } else {
        speak(sayings[messageIndex]);
        params.beak = 0.8;
      }
      if (zone.hasPointerCapture(event.pointerId)) zone.releasePointerCapture(event.pointerId);
    }

    function pointerOver(event) {
      const hit = event.target.closest?.('.topic-stone');
      if (hit && Math.random() > 0.7) speak('Je garde un œil sur cette pierre.');
    }

    zone.addEventListener('pointerdown', pointerDown);
    zone.addEventListener('pointermove', pointerMove);
    zone.addEventListener('pointerup', pointerUp);
    zone.addEventListener('pointercancel', pointerUp);
    document.addEventListener('pointermove', pointerMove, { passive: true });
    document.addEventListener('pointerover', pointerOver);
    initialFlightTimeout = window.setTimeout(() => findTarget(true), 900);
    animationFrame = requestAnimationFrame(frame);

    return () => {
      active = false;
      cancelAnimationFrame(animationFrame);
      window.clearTimeout(bubbleTimeout);
      window.clearTimeout(initialFlightTimeout);
      zone.removeEventListener('pointerdown', pointerDown);
      zone.removeEventListener('pointermove', pointerMove);
      zone.removeEventListener('pointerup', pointerUp);
      zone.removeEventListener('pointercancel', pointerUp);
      document.removeEventListener('pointermove', pointerMove);
      document.removeEventListener('pointerover', pointerOver);
    };
  }, [enabled]);

  return (
    <>
      <div ref={rootRef} className="raven" hidden={!enabled}>
        <canvas aria-hidden="true" />
        <button
          type="button"
          className="raven-zone"
          aria-label="Le corbeau : clique pour l’écouter, glisse pour le déplacer"
        />
      </div>
      {/* La bulle est hors du conteneur du corbeau : celui-ci est déplacé et retourné (scaleX),
          ce qui décalait la bulle et écrivait son texte à l'envers. */}
      <div ref={bubbleRef} className="raven-bubble" role="status" />
    </>
  );
}
