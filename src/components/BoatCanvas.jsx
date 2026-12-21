import { useEffect, useRef } from 'react';

function createCrossing(canvas) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Le navigateur ne permet pas de dessiner la barque.');
  let width = 0;
  let height = 0;
  let ratio = 1;
  let last = 0;
  let progress = 0;
  let velocity = 0;
  let target = 0;
  let time = 0;
  let phase = 0;
  let effort = 0;
  let ripples = [];
  let paddle = false;
  let colors = {};
  let colorTime = -1e9;
  let visible = true;
  let lastPointer = null;
  let reducedMotion = false;
  let animationFrame = 0;
  let observer;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const smooth = (value) => {
    const bounded = clamp(value, 0, 1);
    return bounded * bounded * (3 - 2 * bounded);
  };
  const hash = (value) => {
    const number = Math.sin(value * 91.7) * 43758.5453;
    return number - Math.floor(number);
  };
  const wave = (x, t, depth) => (
    Math.sin(x * 0.012 + t * 0.0011 + depth * 7) * 3.2
    + Math.sin(x * 0.031 - t * 0.0017 + depth * 13) * 1.5
  ) * (0.35 + depth * 1.3);

  function updateColors(now) {
    if (now - colorTime < 300) return;
    colorTime = now;
    const style = getComputedStyle(document.documentElement);
    colors = {
      background: style.getPropertyValue('--noir').trim(),
      line: style.getPropertyValue('--os').trim(),
      gold: style.getPropertyValue('--vert').trim(),
      day: document.documentElement.dataset.theme === 'jour',
    };
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return false;
    const nextRatio = Math.min(2, window.devicePixelRatio || 1);
    if (width !== rect.width || height !== rect.height || ratio !== nextRatio) {
      ratio = nextRatio;
      width = rect.width;
      height = rect.height;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
    }
    return true;
  }

  function sky(now, horizon) {
    const c = context;
    c.strokeStyle = colors.line;
    c.lineWidth = 0.7;
    const moonX = width * 0.66;
    const moonY = horizon * 0.38;
    const moonRadius = Math.min(34, width * 0.045 + 8);
    for (let y = 5, row = 0; y < horizon - 4; y += 5.5, row += 1) {
      const depth = y / horizon;
      c.globalAlpha = 0.19 * (1 - depth) + 0.025;
      let x = -40 + hash(row) * 80;
      while (x < width) {
        const end = Math.min(width, x + 50 + hash(row * 31 + x) * 190);
        c.beginPath();
        for (let point = Math.max(0, x); point <= end; point += 12) {
          const radius = Math.hypot(point - moonX, y - moonY);
          const offset = radius < moonRadius * 2.5
            ? (1 - radius / (moonRadius * 2.5)) * (y < moonY ? -12 : 12)
            : 0;
          if (point === Math.max(0, x)) c.moveTo(point, y + offset);
          else c.lineTo(point, y + offset);
        }
        c.stroke();
        x = end + 10 + hash(row + x) * 46;
      }
    }
    for (let ring = 0; ring < 9; ring += 1) {
      c.globalAlpha = 0.26 * (1 - ring / 9);
      c.beginPath();
      const radius = moonRadius + 7 + ring * ring * 1.5 + ring * 5;
      const angle = now * 0.00003 * (ring & 1 ? 1 : -1) + ring;
      c.arc(moonX, moonY, radius, angle, angle + 2.2 + hash(ring) * 2);
      c.stroke();
      c.beginPath();
      c.arc(moonX, moonY, radius, angle + 3.6 + hash(ring), angle + 5.6);
      c.stroke();
    }
    c.globalAlpha = 1;
    c.fillStyle = colors.background;
    c.beginPath();
    c.arc(moonX, moonY, moonRadius, 0, Math.PI * 2);
    c.fill();
    c.save();
    c.clip();
    if (!colors.day) {
      c.fillStyle = colors.line;
      c.globalAlpha = 0.92;
      c.fillRect(moonX - moonRadius, moonY - moonRadius, moonRadius * 2, moonRadius * 2);
      c.strokeStyle = colors.background;
    }
    for (let index = -9; index < 10; index += 1) {
      c.globalAlpha = 0.1 + 0.6 * smooth((index + 2) / 11);
      c.beginPath();
      c.arc(moonX - moonRadius * 1.5, moonY, moonRadius * 1.5 + index * moonRadius / 9, -1.2, 1.2);
      c.stroke();
    }
    c.restore();
    c.globalAlpha = 1;
    c.strokeStyle = colors.line;
    c.beginPath();
    c.arc(moonX, moonY, moonRadius, 0, Math.PI * 2);
    c.stroke();
    return moonX;
  }

  function shore(now, horizon) {
    const c = context;
    c.fillStyle = colors.background;
    c.strokeStyle = colors.line;
    c.lineWidth = 0.8;
    const shoreline = (x) => horizon - 7 - 24 * (
      0.5 + 0.3 * Math.sin(x * 0.007 + 2) + 0.2 * Math.sin(x * 0.019 + 5)
    );
    c.beginPath();
    c.moveTo(0, horizon);
    for (let x = 0; x <= width + 6; x += 6) c.lineTo(x, shoreline(x));
    c.lineTo(width, horizon);
    c.fill();
    c.globalAlpha = 0.55;
    c.beginPath();
    for (let x = 0; x <= width + 6; x += 6) {
      if (x) c.lineTo(x, shoreline(x));
      else c.moveTo(x, shoreline(x));
    }
    c.stroke();
    c.globalAlpha = 0.2;
    for (let x = 2; x < width; x += 7) {
      c.beginPath();
      c.moveTo(x, shoreline(x) + 4);
      c.lineTo(x - 5, Math.min(horizon, shoreline(x) + 15 + hash(x) * 9));
      c.stroke();
    }
    const branch = (x, y, length, angle, depth, seed) => {
      if (!depth) return;
      const wind = Math.sin(now * 0.0006 + seed) * 0.014;
      const endX = x + Math.sin(angle + wind) * length;
      const endY = y - Math.cos(angle + wind) * length;
      c.lineWidth = depth * 0.55;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo((x + endX) / 2 + length * 0.08, (y + endY) / 2, endX, endY);
      c.stroke();
      branch(endX, endY, length * 0.72, angle - 0.32 - hash(seed) * 0.38, depth - 1, seed * 2 + 1);
      branch(endX, endY, length * 0.68, angle + 0.28 + hash(seed + 3) * 0.42, depth - 1, seed * 2 + 2);
    };
    c.globalAlpha = 0.75;
    branch(width * 0.08, horizon - 12, height * 0.13, 0.06, 6, 3);
    branch(width * 0.2, horizon - 9, height * 0.075, -0.1, 5, 7);
    branch(width * 0.51, horizon - 10, height * 0.065, 0.12, 5, 11);
    c.globalAlpha = 1;
    const gateX = width * 0.93;
    const opening = smooth((progress - 0.68) / 0.3);
    const scale = Math.min(1, width / 800) * 0.25 + 0.85;
    c.save();
    c.translate(gateX, horizon);
    c.scale(scale, scale);
    c.strokeStyle = colors.gold;
    for (let index = 0; index < 19; index += 1) {
      const angle = Math.PI + index * Math.PI / 18;
      const length = 52 + (20 + opening * 105) * (0.55 + 0.45 * Math.sin(now * 0.0012 + index * 2.3));
      c.globalAlpha = 0.14 + opening * 0.4;
      c.beginPath();
      c.moveTo(Math.cos(angle) * 44, -64 + Math.sin(angle) * 44);
      c.lineTo(Math.cos(angle) * length, -64 + Math.sin(angle) * length);
      c.stroke();
    }
    c.globalAlpha = 0.16 + opening * 0.8;
    c.fillStyle = colors.gold;
    c.beginPath();
    c.moveTo(-19, 0);
    c.lineTo(-19, -64);
    c.arc(0, -64, 19, Math.PI, 0);
    c.lineTo(19, 0);
    c.fill();
    c.globalAlpha = 1;
    c.fillStyle = colors.background;
    const door = 19 * (1 - opening);
    if (door > 0.5) {
      c.beginPath();
      c.rect(-19, -84, door, 84);
      c.rect(19 - door, -84, door, 84);
      c.fill();
    }
    c.strokeStyle = colors.line;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-19, 0);
    c.lineTo(-19, -64);
    c.arc(0, -64, 19, Math.PI, 0);
    c.lineTo(19, 0);
    c.moveTo(-31, 0);
    c.lineTo(-31, -64);
    c.arc(0, -64, 31, Math.PI, 0);
    c.lineTo(31, 0);
    c.stroke();
    c.restore();
    return gateX;
  }

  function water(now, horizon, moonX, gateX) {
    const c = context;
    let y = horizon + 2;
    let row = 0;
    while (y < height) {
      const depth = (y - horizon) / (height - horizon);
      let x = -120 + hash(row + 2) * 140 + ((now * (0.006 + depth * 0.018) * (row & 1 ? 1 : -1)) % 90);
      while (x < width) {
        const end = Math.min(width, x + 30 + hash(row * 17 + Math.floor((x + 999) / 200)) * (70 + depth * 150));
        const midpoint = (x + end) / 2;
        const moonLight = Math.max(0, 1 - Math.abs(midpoint - moonX) / (45 + depth * 190));
        const gateLight = Math.max(0, 1 - Math.abs(midpoint - gateX) / (40 + depth * 120))
          * (0.35 + smooth((progress - 0.68) / 0.3));
        c.strokeStyle = gateLight > 0.25 ? colors.gold : colors.line;
        c.lineWidth = 0.6 + depth * 0.8 + moonLight * 0.7;
        c.globalAlpha = Math.min(0.85, (0.13 + 0.1 * (1 - depth) + moonLight * 0.5 + gateLight * 0.5) * (1 - depth * 0.55));
        c.beginPath();
        for (let point = Math.max(0, x); point <= end; point += 10) {
          const lineY = y + wave(point, now, depth);
          if (point === Math.max(0, x)) c.moveTo(point, lineY);
          else c.lineTo(point, lineY);
        }
        c.stroke();
        x = end + 18 + hash(row + Math.floor((x + 999) / 90)) * (50 + depth * 90);
      }
      y += 3.6 + depth * 8.5;
      row += 1;
    }
    c.globalAlpha = 1;
  }

  function boat(now) {
    const c = context;
    const stroke = smooth(0.5 - 0.5 * Math.cos(phase));
    const tilt = 0.03 + 0.19 * stroke * effort + Math.sin(now * 0.0009) * 0.012;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const poleX = -60 + tilt * 48;
    const poleY = -80 + tilt * 18;
    const poleAngle = 1.91 + (stroke - 0.5) * 0.6 * effort;
    c.strokeStyle = colors.line;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(poleX - Math.cos(poleAngle) * 78, poleY - Math.sin(poleAngle) * 78);
    c.lineTo(poleX + Math.cos(poleAngle) * 104, poleY + Math.sin(poleAngle) * 104);
    c.stroke();
    c.save();
    c.translate(-74, -14);
    c.rotate(tilt);
    const fold = Math.sin(now * 0.0021) * 3 - effort * 5;
    c.beginPath();
    c.moveTo(-23 - fold, 4);
    c.bezierCurveTo(-27 - fold * 1.5, -32, -17, -64, -8, -82);
    c.bezierCurveTo(-11, -106, 15, -112, 23, -93);
    c.bezierCurveTo(29, -85, 28, -77, 22, -72);
    c.bezierCurveTo(28, -52, 27, -24, 25, 4);
    for (let index = 0; index < 7; index += 1) {
      const x = 25 - index * 7;
      c.lineTo(x - 3.5, -3 + Math.sin(now * 0.002 + index) * 2.5);
      c.lineTo(x - 7, 5);
    }
    c.closePath();
    c.fillStyle = colors.background;
    c.fill();
    c.strokeStyle = colors.line;
    c.lineWidth = 1.1;
    c.stroke();
    c.save();
    c.clip();
    c.lineWidth = 0.7;
    for (let index = 0; index < 17; index += 1) {
      c.globalAlpha = 0.5 - index * 0.022;
      c.beginPath();
      c.moveTo(27 - index * 2.7, -98);
      c.bezierCurveTo(34 - index * 3, -60, 31 - index * 3.3, -30, 28 - index * 3.6 - fold * 0.4, 6);
      c.stroke();
    }
    c.restore();
    c.globalAlpha = 1;
    c.fillStyle = colors.day ? colors.line : '#000';
    c.beginPath();
    c.ellipse(15, -86, 9, 13, 0.2, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = colors.gold;
    c.globalAlpha = 0.55 + 0.45 * Math.sin(now * 0.0014);
    if (Math.sin(now * 0.0007) < 0.985) {
      c.beginPath();
      c.arc(13, -89, 1.25, 0, Math.PI * 2);
      c.arc(19, -88, 1.25, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    c.fillStyle = colors.background;
    c.strokeStyle = colors.line;
    c.lineWidth = 1;
    [[14, -60], [19, -42]].forEach(([x, y]) => {
      c.beginPath();
      c.ellipse(x, y, 4.2, 5.5, -0.3, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    });
    c.restore();
    const soul = smooth(progress * 9);
    if (soul > 0.01) {
      c.save();
      c.globalAlpha = soul * 0.85;
      c.translate(18, -17 + Math.sin(now * 0.0019) * 2.5);
      c.strokeStyle = colors.line;
      c.lineWidth = 0.8;
      c.setLineDash([3, 4]);
      c.lineDashOffset = -now * 0.008;
      c.beginPath();
      c.moveTo(-19, 0);
      c.bezierCurveTo(-24, -27, -12, -39, -3, -42);
      c.bezierCurveTo(-12, -65, 17, -67, 11, -43);
      c.bezierCurveTo(24, -37, 28, -18, 27, 0);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = colors.gold;
      c.globalAlpha = soul;
      c.beginPath();
      c.arc(4, -24, 2.4 + Math.sin(now * 0.003) * 0.7, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    const hull = () => {
      c.beginPath();
      c.moveTo(-136, -44);
      c.bezierCurveTo(-114, -13, -60, -20, 0, -20);
      c.bezierCurveTo(60, -20, 110, -21, 137, -62);
      c.bezierCurveTo(141, -26, 118, 4, 79, 12);
      c.bezierCurveTo(30, 20, -40, 20, -86, 12);
      c.bezierCurveTo(-119, 4, -136, -17, -136, -44);
      c.closePath();
    };
    hull();
    c.fillStyle = colors.background;
    c.fill();
    c.save();
    c.clip();
    c.strokeStyle = colors.line;
    for (let index = 0; index < 8; index += 1) {
      const y = -14 + index * 4.6;
      c.globalAlpha = 0.62 - index * 0.055;
      c.lineWidth = 0.75;
      c.beginPath();
      c.moveTo(-138, y - 25);
      c.bezierCurveTo(-90, y + 4, 80, y + 6, 142, y - 40);
      c.stroke();
    }
    c.globalAlpha = 0.35;
    c.lineWidth = 0.6;
    for (let x = -126; x < 136; x += 6.5) {
      c.beginPath();
      c.moveTo(x, 3);
      c.lineTo(x - 9, 22);
      c.stroke();
    }
    c.restore();
    c.globalAlpha = 1;
    hull();
    c.strokeStyle = colors.line;
    c.lineWidth = 1.3;
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(115, -31);
    c.bezierCurveTo(118, -82, 122, -116, 151, -110);
    c.stroke();
    c.save();
    c.translate(151, -110);
    c.rotate(Math.sin(now * 0.0017) * 0.12 - clamp(velocity, -0.6, 0.6) * 0.55);
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, 12);
    c.stroke();
    const flame = 0.88 + 0.08 * Math.sin(now * 0.011) + 0.04 * Math.sin(now * 0.027);
    c.strokeStyle = colors.gold;
    for (let index = 0; index < 26; index += 1) {
      const angle = index * Math.PI * 2 / 26;
      const length = 30 + (16 + hash(index) * 34) * flame * (0.75 + 0.25 * Math.sin(now * 0.002 + index * 1.7));
      c.globalAlpha = 0.42;
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(Math.cos(angle) * 20, 27 + Math.sin(angle) * 20);
      c.lineTo(Math.cos(angle) * length, 27 + Math.sin(angle) * length);
      c.stroke();
    }
    c.globalAlpha = 1;
    c.fillStyle = colors.gold;
    c.fillRect(-7, 18, 14, 18);
    c.fillStyle = colors.background;
    c.beginPath();
    c.ellipse(0, 29, 2, 4.6 * flame, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = colors.background;
    c.strokeStyle = colors.line;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-11, 19);
    c.lineTo(0, 9);
    c.lineTo(11, 19);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeRect(-7, 18, 14, 18);
    c.beginPath();
    c.moveTo(0, 18);
    c.lineTo(0, 36);
    c.stroke();
    c.restore();
    return poleX + Math.cos(poleAngle) * 66;
  }

  function draw(now, delta) {
    const c = context;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, width, height);
    c.globalAlpha = 1;
    const horizon = height * 0.5;
    const moonX = sky(now, horizon);
    const gateX = shore(now, horizon);
    water(now, horizon, moonX, gateX);
    const scale = clamp(Math.min(width / 780, height / 330), 0.42, 1.05);
    const firstX = 155 * scale + 10;
    const lastX = width - 195 * scale - 30;
    const boatX = firstX + (lastX - firstX) * progress;
    const depth = 0.5;
    const baseY = horizon + (height - horizon) * depth;
    const boatY = baseY + wave(boatX, now, depth);
    const tilt = Math.atan2(
      wave(boatX + 90 * scale, now, depth) - wave(boatX - 90 * scale, now, depth),
      180 * scale,
    ) * 0.8 - clamp(velocity, -0.6, 0.6) * 0.05;
    for (let index = 0; index < 13; index += 1) {
      const y = boatY + (14 + index * 6.2) * scale;
      const lineWidth = (128 - index * 6.5) * scale;
      const offset = Math.sin(now * 0.002 + index * 1.3) * (4 + index) * scale;
      c.strokeStyle = index % 3 ? colors.line : colors.gold;
      c.globalAlpha = 0.42 * (1 - index / 13);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(boatX - lineWidth + offset, y);
      c.lineTo(boatX - lineWidth * 0.15 + offset, y);
      c.moveTo(boatX + lineWidth * 0.05 - offset, y + 2);
      c.lineTo(boatX + lineWidth - offset, y + 2);
      c.stroke();
    }
    ripples = ripples.filter((ripple) => {
      ripple.age += delta;
      return ripple.age < 3;
    });
    ripples.forEach((ripple) => {
      const age = ripple.age / 3;
      c.strokeStyle = colors.line;
      for (let ring = 0; ring < 3; ring += 1) {
        c.globalAlpha = 0.5 * (1 - age) ** 2 * (1 - ring * 0.28);
        c.lineWidth = 0.9;
        c.beginPath();
        c.ellipse(
          ripple.x * width,
          ripple.y * height,
          (8 + age * 130 + ring * 14) * scale,
          (2 + age * 22 + ring * 3) * scale,
          0,
          0,
          Math.PI * 2,
        );
        c.stroke();
      }
    });
    c.globalAlpha = 1;
    c.save();
    c.translate(boatX, boatY);
    c.rotate(tilt);
    c.scale(scale, scale);
    const pole = boat(now);
    c.restore();
    const strokePhase = Math.sin(phase);
    if (strokePhase > 0.9 && !paddle && effort > 0.15) {
      paddle = true;
      ripples.push({ x: (boatX + pole * scale) / width, y: (boatY + 10 * scale) / height, age: 0 });
    }
    if (strokePhase < 0) paddle = false;
    c.strokeStyle = colors.line;
    for (let index = 0; index < 26; index += 1) {
      const left = index < 15;
      const x = left ? hash(index) * width * 0.16 : width - hash(index) * width * 0.12;
      const length = 28 + hash(index + 5) * height * 0.26;
      const bend = Math.sin(now * 0.0009 + index) * 7;
      c.globalAlpha = 0.3 + hash(index + 9) * 0.45;
      c.lineWidth = 0.8 + hash(index + 2);
      c.beginPath();
      c.moveTo(x, height);
      c.quadraticCurveTo(x, height - length * 0.55, x + bend, height - length);
      c.stroke();
      if (index % 3 === 0) {
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(x + bend * 0.93, height - length + 5);
        c.lineTo(x + bend * 0.8, height - length + 20);
        c.stroke();
      }
    }
    c.fillStyle = colors.gold;
    for (let index = 0; index < 9; index += 1) {
      const x = (hash(index + 40) * width + Math.sin(now * 0.0003 + index * 2) * 50 + width) % width;
      const y = horizon - 10 + hash(index + 60) * (height - horizon) * 0.75 + Math.sin(now * 0.0007 + index) * 16;
      c.globalAlpha = Math.max(0, Math.sin(now * 0.0011 + index * 2.1)) * 0.85;
      c.beginPath();
      c.arc(x, y, 1.7, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha *= 0.18;
      c.beginPath();
      c.arc(x, y, 7, 0, Math.PI * 2);
      c.fill();
    }
    c.globalCompositeOperation = 'destination-in';
    c.globalAlpha = 1;
    let gradient = c.createLinearGradient(0, 0, width, 0);
    gradient.addColorStop(0, 'transparent');
    gradient.addColorStop(0.07, '#000');
    gradient.addColorStop(0.97, '#000');
    gradient.addColorStop(1, 'transparent');
    c.fillStyle = gradient;
    c.fillRect(0, 0, width, height);
    gradient = c.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, 'transparent');
    gradient.addColorStop(0.12, '#000');
    gradient.addColorStop(0.86, '#000');
    gradient.addColorStop(1, 'transparent');
    c.fillStyle = gradient;
    c.fillRect(0, 0, width, height);
    c.globalCompositeOperation = 'source-over';
  }

  function frame(now) {
    animationFrame = requestAnimationFrame(frame);
    const delta = Math.min(0.04, (now - last) / 1000 || 0.016);
    last = now;
    if (document.hidden || !visible || !resize()) return;
    updateColors(now);
    if (reducedMotion) {
      progress = target;
      velocity = 0;
    } else {
      time += delta * 1000;
      const stiffness = 4.2;
      for (let step = 0; step < 4; step += 1) {
        velocity += ((target - progress) * stiffness - velocity * 2 * Math.sqrt(stiffness)) * delta / 4;
        progress += velocity * delta / 4;
      }
      effort += (clamp(Math.abs(velocity) * 5, 0, 1) - effort) * (1 - Math.exp(-delta * 3.5));
      phase += delta * (0.9 + effort * 2.1);
    }
    draw(time, delta);
  }

  const ripple = (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    if (y < 0.52) return;
    ripples.push({ x, y, age: 0 });
    if (ripples.length > 30) ripples.shift();
  };
  const pointerMove = (event) => {
    if (lastPointer && Math.hypot(event.clientX - lastPointer[0], event.clientY - lastPointer[1]) < 70) return;
    lastPointer = [event.clientX, event.clientY];
    ripple(event);
  };
  canvas.addEventListener('pointerdown', ripple);
  canvas.addEventListener('pointermove', pointerMove);
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
    });
    observer.observe(canvas);
  }
  animationFrame = requestAnimationFrame(frame);

  return {
    setProgress(value) {
      target = clamp(value, 0, 1);
    },
    destroy() {
      cancelAnimationFrame(animationFrame);
      observer?.disconnect();
      canvas.removeEventListener('pointerdown', ripple);
      canvas.removeEventListener('pointermove', pointerMove);
    },
  };
}

export default function BoatCanvas({ progress }) {
  const canvasRef = useRef(null);
  const crossingRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return undefined;
    crossingRef.current = createCrossing(canvasRef.current);
    return () => crossingRef.current?.destroy();
  }, []);

  useEffect(() => {
    crossingRef.current?.setProgress(progress);
  }, [progress]);

  return (
    <canvas
      ref={canvasRef}
      className="boat-canvas"
      role="img"
      aria-label="Un passeur encapuchonné mène sa barque vers une porte éclairée"
    />
  );
}
