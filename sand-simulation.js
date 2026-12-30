'use strict';

function initSandSimulation(kind) {
  const target = document.querySelector('#model-art')?.closest('.panel');
  if (!target) return () => {};

  const panel = document.createElement('section');
  panel.className = 'sand-simulation';
  panel.innerHTML = `<h3>Sand im Experiment simulieren</h3>
    <canvas class="sand-canvas" width="720" height="340" role="img"
      aria-label="Schematische Sandsimulation für ${kind === 'fold' ? 'die Gebirgsfaltung' : kind === 'ripple' ? 'die Sandrippel' : 'den Schüttkegel'}"></canvas>
    <div class="row sand-sim-controls">
      <button type="button" data-sand-play>${kind === 'fold' ? 'Verformung abspielen' : kind === 'ripple' ? 'Wellen starten' : 'Sand aufschütten'}</button>
      <button type="button" class="ghost" data-sand-reset>Zurücksetzen</button>
    </div>
    <p class="sand-sim-status" role="status" aria-live="polite"></p>
    <p class="notice">Schematische Teilchensimulation zum Vergleichen und Ausprobieren. Sie bildet reale Körner und Messwerte nicht maßstabsgetreu ab.</p>`;
  target.append(panel);

  const canvas = panel.querySelector('canvas');
  const context = canvas.getContext('2d');
  const play = panel.querySelector('[data-sand-play]');
  const reset = panel.querySelector('[data-sand-reset]');
  const status = panel.querySelector('.sand-sim-status');
  if (!context) {
    status.textContent = 'Die Sandsimulation ist in diesem Browser nicht verfügbar.';
    play.disabled = true;
    reset.disabled = true;
    return () => panel.remove();
  }

  let frameId = 0;
  let lastTime = 0;
  let elapsed = 0;
  let progress = kind === 'slope' ? 1 : 0;
  let playing = false;
  let pixelWidth = 0;
  let pixelHeight = 0;
  function random(seed) {
    const value = Math.sin((seed + 1) * 12.9898 + 78.233) * 43758.5453;
    return value - Math.floor(value);
  }

  function sizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(bounds.width * ratio));
    const height = Math.max(1, Math.round(bounds.height * ratio));
    if (width === pixelWidth && height === pixelHeight) return;
    pixelWidth = canvas.width = width;
    pixelHeight = canvas.height = height;
    context.setTransform(width / 720, 0, 0, height / 340, 0, 0);
  }

  function background() {
    context.fillStyle = '#e8eee7';
    context.fillRect(0, 0, 720, 340);
  }

  function grain(x, y, radius, shade) {
    context.beginPath();
    context.ellipse(x, y, radius, radius * 0.82, 0, 0, Math.PI * 2);
    context.fillStyle = shade;
    context.fill();
    context.strokeStyle = '#98794f55';
    context.lineWidth = 0.7;
    context.stroke();
  }

  function drawFold() {
    background();
    context.fillStyle = '#fbfcf8';
    context.fillRect(38, 42, 644, 252);
    context.strokeStyle = '#6d887c';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(40, 42);
    context.lineTo(40, 294);
    context.lineTo(680, 294);
    context.lineTo(680, 42);
    context.stroke();

    const requested = Number(document.querySelector('#shorten')?.value || 0);
    const compression = requested * progress;
    const left = 112 + compression * 1.35;
    const right = 645 - compression * 1.25;
    const shades = ['#c99c67', '#dfbd87', '#ad8055', '#e6c993', '#bb8d5c', '#d9b47c', '#c39763', '#e3c38d'];
    for (let row = 0; row < shades.length; row++) {
      for (let col = 0; col < 34; col++) {
        const seed = row * 34 + col;
        const u = (col + 0.5 + (row % 2) * 0.5) / 34;
        const x = left + u * (right - left);
        const fold = compression * 0.72 * Math.exp(-(((u - 0.55) / 0.17) ** 2));
        const y = 267 - row * 18 - fold + (random(seed) - 0.5) * 2.5;
        grain(x, y, 3.8 + random(seed + 300) * 1.3, shades[row]);
      }
    }

    const pusher = 75 + compression * 2.2;
    context.fillStyle = '#284c43';
    context.fillRect(pusher, 110, 12, 166);
    context.fillText('Schieber', pusher - 15, 102);
    context.fillStyle = '#526961';
    context.font = '14px system-ui, sans-serif';
    context.fillText(`Verkürzung: ${Math.round(compression)} mm`, 52, 28);
  }

  function drawRipple(time) {
    background();
    const frequency = Number(document.querySelector('#freq')?.value || 0.8);
    const hub = Number(document.querySelector('#hub')?.value || 30);
    const cycles = elapsed * frequency;
    const amplitude = Math.max(0, Math.min(1, (hub - 15) / 25)) * Math.min(1, cycles / 6) * 18;
    const phase = elapsed * frequency * Math.PI * 2;
    const motion = playing ? Math.sin(phase) : 0;

    context.fillStyle = '#b9dce2';
    context.fillRect(52, 72, 616, 204);
    context.strokeStyle = '#6d9298';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(52, 54);
    context.lineTo(52, 286);
    context.lineTo(668, 286);
    context.lineTo(668, 54);
    context.stroke();

    context.strokeStyle = '#fffefa99';
    context.lineWidth = 2;
    for (let line = 0; line < 4; line++) {
      context.beginPath();
      for (let x = 58; x <= 662; x += 5) {
        const y = 105 + line * 26 + Math.sin(x * 0.018 - phase) * motion * 4;
        if (x === 58) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    }

    const waves = [];
    for (let x = 60; x <= 660; x += 4) {
      const u = (x - 60) / 600;
      waves.push([x, 236 - amplitude * Math.sin(u * Math.PI * 10)]);
    }
    context.beginPath();
    context.moveTo(60, 286);
    context.lineTo(...waves[0]);
    for (let i = 1; i < waves.length; i++) context.lineTo(...waves[i]);
    context.lineTo(660, 286);
    context.closePath();
    context.fillStyle = '#d5b17d';
    context.fill();
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 70; col++) {
        const x = 64 + col * 8.5 + (row % 2) * 4;
        const u = (x - 60) / 600;
        const surface = 236 - amplitude * Math.sin(u * Math.PI * 10);
        const y = surface + 9 + row * 7 + random(row * 70 + col + 10000) * 2;
        if (y < 282) grain(x, y, 3.3, row % 2 ? '#c39763' : '#dfbd87');
      }
    }
    context.strokeStyle = '#98794f';
    context.lineWidth = 2;
    context.beginPath();
    waves.forEach(([x, y], i) => i ? context.lineTo(x, y) : context.moveTo(x, y));
    context.stroke();

    const arrowX = 360 + motion * 100;
    context.strokeStyle = '#287b92';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(arrowX - 54, 176);
    context.lineTo(arrowX + 54, 176);
    context.moveTo(arrowX + 42, 168);
    context.lineTo(arrowX + 54, 176);
    context.lineTo(arrowX + 42, 184);
    context.stroke();
    context.fillStyle = '#526961';
    context.font = '14px system-ui, sans-serif';
    context.fillText(`${Math.floor(cycles)} Taktzyklen · Hub ${hub} mm · ${frequency.toFixed(1)} Hz`, 52, 28);
  }

  function drawSlope() {
    background();
    const height = Number(document.querySelector('#height')?.value || 30);
    const diameter = Number(document.querySelector('#diam')?.value || 100);
    const radius = diameter / 150 * 220;
    const pileHeight = height / 60 * 128;
    const center = 360;
    const base = 284;
    context.fillStyle = '#fbfcf8';
    context.fillRect(44, 54, 632, 232);
    context.strokeStyle = '#284c43';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(44, base);
    context.lineTo(676, base);
    context.stroke();

    const points = [];
    const shades = ['#d5b17d', '#c99f6b', '#e2c48e', '#bd905e'];
    let seed = 20000;
    for (let y = base - 4; y >= base - pileHeight; y -= 7) {
      const fraction = (base - y) / pileHeight;
      const halfWidth = Math.max(0, radius * (1 - fraction));
      for (let x = center - halfWidth + 3; x < center + halfWidth; x += 8) {
        const grainSeed = seed++;
        if (random(grainSeed) > 0.09) points.push({
          x: x + (random(grainSeed + 30000) - 0.5) * 3,
          y: y + (random(grainSeed + 40000) - 0.5) * 2,
          radius: 3.2 + random(grainSeed + 50000) * 1.5,
          shade: shades[Math.floor(random(grainSeed + 60000) * shades.length)],
          order: fraction + random(grainSeed + 70000) * 0.06
        });
      }
    }
    points.sort((a, b) => a.order - b.order);
    const visible = Math.floor(points.length * progress);
    for (let i = 0; i < visible; i++) grain(points[i].x, points[i].y, points[i].radius, points[i].shade);

    if (playing && progress < 1) {
      const fallY = Math.max(66, base - pileHeight - 30 + progress * (pileHeight + 30));
      grain(center + Math.sin(elapsed * 18) * 4, fallY, 5, '#bd905e');
    }
    context.fillStyle = '#526961';
    context.font = '14px system-ui, sans-serif';
    context.fillText(`Zielprofil: h ${height} mm · D ${diameter} mm · α ${(Math.atan2(2 * height, diameter) * 180 / Math.PI).toFixed(1)}°`, 52, 28);
  }

  function updateStatus() {
    if (kind === 'ripple') {
      status.textContent = playing ? 'Wasser bewegt sich; die Rippel wachsen schematisch mit den Zyklen.' : 'Starte die Wasserbewegung, um ein vereinfachtes Rippelmuster wachsen zu sehen.';
    } else if (kind === 'slope') {
      status.textContent = progress >= 1 ? 'Schüttkegel aufgebaut. Höhe und Durchmesser kannst du oben verändern.' : 'Die Animation schüttet Körner auf; Höhe und Durchmesser kommen von den Reglern oben.';
    } else {
      status.textContent = progress >= 1 ? 'Schichten verformt. Stelle oben die gewünschte Verkürzung ein.' : playing ? 'Die Schichten bewegen sich zur eingestellten Verkürzung.' : 'Stelle oben die Verkürzung ein und spiele die Verformung ab.';
    }
  }

  function frame(time) {
    if (!panel.isConnected) return;
    sizeCanvas();
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    if (playing) {
      elapsed += delta;
      if (kind !== 'ripple') {
        progress = Math.min(1, progress + delta / (kind === 'slope' ? 3 : 2.5));
        if (progress >= 1) playing = false;
      }
    }
    if (kind === 'fold') drawFold();
    else if (kind === 'ripple') drawRipple(time);
    else drawSlope();
    updateStatus();
    play.setAttribute('aria-pressed', String(playing));
    play.textContent = kind === 'ripple'
      ? playing ? 'Wellen pausieren' : elapsed ? 'Wellen fortsetzen' : 'Wellen starten'
      : kind === 'slope' ? playing ? 'Schüttet Sand auf …' : progress >= 1 ? 'Nochmal aufschütten' : 'Sand aufschütten'
      : playing ? 'Verformt …' : progress >= 1 ? 'Verformung wiederholen' : 'Verformung abspielen';
    frameId = requestAnimationFrame(frame);
  }

  play.addEventListener('click', () => {
    if (kind === 'ripple') {
      playing = !playing;
    } else {
      elapsed = 0;
      progress = 0;
      playing = true;
    }
  });
  reset.addEventListener('click', () => {
    playing = false;
    elapsed = 0;
    progress = 0;
  });
  frameId = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(frameId);
    panel.remove();
  };
}
