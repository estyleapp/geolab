'use strict';

function initSandSimulation(kind) {
  const target = document.querySelector('#model-art')?.closest('.panel');
  if (!target) return () => {};

  const panel = document.createElement('section');
  panel.className = 'sand-simulation';
  const slopeControls = kind === 'slope'
    ? `<div class="row sand-sim-options">
        <label>Material
          <select data-sand-material>
            <option value="sand">Sand, trocken</option>
            <option value="round">Kies, gerundet</option>
            <option value="angular">Kies, kantig</option>
          </select>
        </label>
        <label>Schüttmenge
          <input data-sand-amount type="range" min="80" max="240" step="40" value="160">
          <output data-sand-amount-out>160 Körner</output>
        </label>
      </div>`
    : '';
  panel.innerHTML = `<h3>Sand im Experiment simulieren</h3>
    <canvas class="sand-canvas" width="720" height="340" role="img"
      aria-label="Zweidimensionale Sandsimulation für ${kind === 'fold' ? 'die Gebirgsfaltung' : kind === 'ripple' ? 'die Sandrippel' : 'den Schüttkegel'}"></canvas>
    ${slopeControls}
    <div class="row sand-sim-controls">
      <button type="button" data-sand-play>${kind === 'fold' ? 'Kompression starten' : kind === 'ripple' ? 'Wellen starten' : 'Sand aufschütten'}</button>
      <button type="button" class="ghost" data-sand-reset>Zurücksetzen</button>
    </div>
    <p class="sand-sim-status" role="status" aria-live="polite"></p>
    <p class="notice">Vereinfachtes 2D-Körnermodell mit Schwerkraft, Stößen und Reibung. Kornform und Wasserströmung sind stark vereinfacht; die Simulation liefert keine kalibrierten Messvorhersagen.</p>`;
  target.append(panel);

  const canvas = panel.querySelector('canvas');
  const context = canvas.getContext('2d');
  const play = panel.querySelector('[data-sand-play]');
  const reset = panel.querySelector('[data-sand-reset]');
  const status = panel.querySelector('.sand-sim-status');
  const bodies = [];
  const palette = ['#c99c67', '#dfbd87', '#ad8055', '#e6c993', '#bb8d5c', '#d9b47c'];
  if (!context) {
    status.textContent = 'Die Sandsimulation ist in diesem Browser nicht verfügbar.';
    play.disabled = true;
    reset.disabled = true;
    return () => panel.remove();
  }

  let seed = 731;
  let frameId = 0;
  let lastTime = 0;
  let elapsed = 0;
  let pistonX = 105;
  let playing = false;
  let pixelWidth = 0;
  let pixelHeight = 0;
  let spawnTimer = 0;
  let spawned = 0;
  let settledAt = null;
  const floorY = kind === 'ripple' ? 296 : 292;
  const materialSelect = panel.querySelector('[data-sand-material]');
  const amountInput = panel.querySelector('[data-sand-amount]');
  const amountOutput = panel.querySelector('[data-sand-amount-out]');

  function random() {
    seed = seed * 16807 % 2147483647;
    return (seed - 1) / 2147483646;
  }

  function material() {
    return materialSelect?.value || 'sand';
  }

  function materialProperties(name = material()) {
    if (name === 'round') return {radius: 5, friction: 0.2, color: '#bfa174'};
    if (name === 'angular') return {radius: 4.5, friction: 0.62, color: '#9f8461'};
    return {radius: 4.1, friction: 0.38, color: '#d2ad73'};
  }

  function addGrain(x, y, radius, color, layer = 0) {
    bodies.push({x, y, vx: 0, vy: 0, radius, color, layer});
  }

  function seedBed() {
    bodies.length = 0;
    if (kind === 'fold') {
      for (let row = 0; row < 13; row++) {
        for (let col = 0; col < 42; col++) {
          const stagger = row % 2 ? 6 : 0;
          addGrain(
            130 + col * 12.4 + stagger + (random() - 0.5) * 0.7,
            273 - row * 9.3 + (random() - 0.5) * 0.5,
            4.15,
            palette[Math.floor(row / 2) % palette.length],
            row
          );
        }
      }
    } else if (kind === 'ripple') {
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 52; col++) {
          const stagger = row % 2 ? 5.2 : 0;
          addGrain(
            87 + col * 10.3 + stagger + (random() - 0.5) * 0.7,
            286 - row * 8.8 + (random() - 0.5) * 0.5,
            4.25,
            row < 2 ? '#d9b47c' : '#c79e69',
            row
          );
        }
      }
    }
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

  function resolveWalls() {
    const left = kind === 'slope' ? 80 : kind === 'ripple' ? 56 : 40;
    const right = kind === 'slope' ? 640 : kind === 'ripple' ? 664 : 680;
    for (const body of bodies) {
      if (body.x - body.radius < left) {
        body.x = left + body.radius;
        body.vx = Math.max(0, body.vx) * 0.12;
      }
      if (body.x + body.radius > right) {
        body.x = right - body.radius;
        body.vx = Math.min(0, body.vx) * 0.12;
      }
      if (body.y + body.radius > floorY) {
        body.y = floorY - body.radius;
        body.vy = Math.min(0, body.vy) * 0.08;
        body.vx *= 0.985;
      }
      if (body.y - body.radius < 48) {
        body.y = 48 + body.radius;
        body.vy = Math.max(0, body.vy) * 0.1;
      }
      if (kind === 'fold' && body.y > 106 && body.x - body.radius < pistonX + 10) {
        body.x = pistonX + 10 + body.radius;
        body.vx = Math.max(0, body.vx) * 0.08;
      }
    }
  }

  function resolveContacts() {
    const cellSize = 11;
    const grid = new Map();
    for (let i = 0; i < bodies.length; i++) {
      const body = bodies[i];
      const cellX = Math.floor(body.x / cellSize);
      const cellY = Math.floor(body.y / cellSize);
      const key = `${cellX},${cellY}`;
      let bucket = grid.get(key);
      if (!bucket) grid.set(key, bucket = []);
      bucket.push(i);
    }

    const friction = materialProperties().friction;
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      const cellX = Math.floor(a.x / cellSize);
      const cellY = Math.floor(a.y / cellSize);
      for (let gy = cellY - 1; gy <= cellY + 1; gy++) {
        for (let gx = cellX - 1; gx <= cellX + 1; gx++) {
          const bucket = grid.get(`${gx},${gy}`);
          if (!bucket) continue;
          for (const j of bucket) {
            if (j <= i) continue;
            const b = bodies[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const minimum = a.radius + b.radius;
            const distanceSquared = dx * dx + dy * dy;
            if (distanceSquared >= minimum * minimum || distanceSquared < 0.0001) continue;

            const distance = Math.sqrt(distanceSquared);
            const nx = dx / distance;
            const ny = dy / distance;
            const overlap = (minimum - distance) * 0.52;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const relativeX = b.vx - a.vx;
            const relativeY = b.vy - a.vy;
            const normalSpeed = relativeX * nx + relativeY * ny;
            if (normalSpeed >= 0) continue;
            const massA = a.radius * a.radius;
            const massB = b.radius * b.radius;
            const inverseMass = 1 / massA + 1 / massB;
            const impulse = -(1.08 * normalSpeed) / inverseMass;
            a.vx -= impulse * nx / massA;
            a.vy -= impulse * ny / massA;
            b.vx += impulse * nx / massB;
            b.vy += impulse * ny / massB;

            const tangentSpeed = relativeX * -ny + relativeY * nx;
            const tangentImpulse = Math.max(-friction * impulse, Math.min(friction * impulse, -tangentSpeed / inverseMass));
            a.vx += tangentImpulse * ny / massA;
            a.vy -= tangentImpulse * nx / massA;
            b.vx -= tangentImpulse * ny / massB;
            b.vy += tangentImpulse * nx / massB;
          }
        }
      }
    }
  }

  function physicsStep(dt) {
    const gravity = kind === 'ripple' ? 720 : 820;
    const flowFrequency = Number(document.querySelector('#freq')?.value || 0.8);
    const flowHub = Number(document.querySelector('#hub')?.value || 30);
    const flowVelocity = Math.PI * flowFrequency * flowHub * 0.75 * Math.sin(elapsed * flowFrequency * Math.PI * 2);
    for (const body of bodies) {
      body.vy += gravity * dt;
      if (kind === 'ripple') {
        const depth = Math.exp(-Math.max(0, body.y - 230) / 32);
        const coupling = body.layer < 3 ? 2.1 : 0.65;
        body.vx += (flowVelocity - body.vx) * coupling * depth * dt;
        body.vy += Math.cos(elapsed * flowFrequency * Math.PI * 2) * Math.abs(flowVelocity) * 0.09 * depth * dt;
      }
      body.vx *= 0.999;
      body.vy *= 0.999;
      body.x += body.vx * dt;
      body.y += body.vy * dt;
    }
    for (let pass = 0; pass < 3; pass++) {
      resolveWalls();
      resolveContacts();
    }
    resolveWalls();
  }

  function background() {
    context.fillStyle = '#e8eee7';
    context.fillRect(0, 0, 720, 340);
  }

  function drawBodies() {
    for (const body of bodies) {
      context.beginPath();
      context.arc(body.x, body.y, body.radius, 0, Math.PI * 2);
      context.fillStyle = body.color;
      context.fill();
      context.strokeStyle = '#755e4380';
      context.lineWidth = 0.8;
      context.stroke();
      context.beginPath();
      context.arc(body.x - body.radius * 0.28, body.y - body.radius * 0.3, Math.max(0.7, body.radius * 0.2), 0, Math.PI * 2);
      context.fillStyle = '#fff8e4a0';
      context.fill();
    }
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

    context.fillStyle = '#284c43';
    context.fillRect(pistonX, 104, 11, 184);
    context.fillStyle = '#526961';
    context.font = '14px system-ui, sans-serif';
    context.fillText(`Schieber · ${Math.round((pistonX - 105) / 4)} mm`, 52, 28);
    drawBodies();
  }

  function drawRipple() {
    background();
    context.fillStyle = '#b9dce2';
    context.fillRect(52, 68, 616, 228);
    context.strokeStyle = '#6d9298';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(54, 48);
    context.lineTo(54, 296);
    context.lineTo(666, 296);
    context.lineTo(666, 48);
    context.stroke();

    const frequency = Number(document.querySelector('#freq')?.value || 0.8);
    const phase = elapsed * frequency * Math.PI * 2;
    context.strokeStyle = '#fffefa99';
    context.lineWidth = 2;
    for (let line = 0; line < 4; line++) {
      context.beginPath();
      for (let x = 60; x <= 660; x += 5) {
        const y = 103 + line * 27 + Math.sin(x * 0.018 - phase) * (playing ? 5 : 0);
        if (x === 60) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    }
    const motion = playing ? Math.sin(phase) : 0;
    const arrowX = 360 + motion * 100;
    context.strokeStyle = '#287b92';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(arrowX - 54, 174);
    context.lineTo(arrowX + 54, 174);
    context.lineTo(arrowX + 42, 167);
    context.moveTo(arrowX + 54, 174);
    context.lineTo(arrowX + 42, 181);
    context.stroke();

    context.fillStyle = '#526961';
    context.font = '14px system-ui, sans-serif';
    const hub = Number(document.querySelector('#hub')?.value || 30);
    context.fillText(`Wasserbewegung · Hub ${hub} mm · ${frequency.toFixed(1)} Hz`, 52, 28);
    drawBodies();
  }

  function slopeMeasurements() {
    if (!bodies.length) return null;
    const floor = floorY;
    const bottomArea = bodies.filter(body => body.y > floor - 45 && Math.abs(body.x - 360) < 270);
    if (!bottomArea.length) return null;
    const top = Math.min(...bodies.map(body => body.y - body.radius));
    const left = Math.min(...bottomArea.map(body => body.x - body.radius));
    const right = Math.max(...bottomArea.map(body => body.x + body.radius));
    const height = Math.max(1, floor - top);
    const width = Math.max(1, right - left);
    return {height, width, angle: Math.atan2(2 * height, width) * 180 / Math.PI};
  }

  function drawSlope() {
    background();
    context.fillStyle = '#fbfcf8';
    context.fillRect(44, 54, 632, 238);
    context.strokeStyle = '#284c43';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(70, floorY);
    context.lineTo(650, floorY);
    context.stroke();
    context.strokeStyle = '#849d91';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(334, 54);
    context.lineTo(334, 80);
    context.lineTo(386, 80);
    context.lineTo(386, 54);
    context.stroke();
    drawBodies();
    context.fillStyle = '#526961';
    context.font = '14px system-ui, sans-serif';
    const measurements = slopeMeasurements();
    context.fillText(measurements
      ? `2D-Modell · ${bodies.length} Körner · Winkel etwa ${measurements.angle.toFixed(0)}°`
      : '2D-Modell · noch kein Sand im Auffangbereich', 52, 28);
  }

  function updateStatus() {
    if (kind === 'fold') {
      status.textContent = playing
        ? 'Der Schieber bewegt sich; die Körner werden durch Kontakt und Reibung umgelagert.'
        : `Schieber steht bei etwa ${Math.round((pistonX - 105) / 4)} mm. Die farbigen Lagen zeigen die Kornbewegung.`;
    } else if (kind === 'ripple') {
      const frequency = Number(document.querySelector('#freq')?.value || 0.8);
      status.textContent = playing
        ? `Oszillierende Strömung · etwa ${Math.floor(elapsed * frequency)} Zyklen · ${bodies.length} Körner im Bett.`
        : `Wasser steht still · ${Math.floor(elapsed * frequency)} simulierte Zyklen. Starte die Strömung, um das Kornbett zu bewegen.`;
    } else {
      const measurements = slopeMeasurements();
      status.textContent = playing
        ? `Körner rieseln und lagern sich ab · ${bodies.length} Körner freigesetzt.`
        : measurements
          ? `Kornhaufen im 2D-Modell · berechneter Silhouettenwinkel etwa ${measurements.angle.toFixed(0)}°; nicht mit Messwerten gleichsetzen.`
          : 'Wähle Material und Schüttmenge und starte den Versuch.';
    }
  }

  function frame(time) {
    if (!panel.isConnected) return;
    sizeCanvas();
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.025) : 0;
    lastTime = time;

    if (playing && dt > 0) {
      elapsed += dt;
      if (kind === 'fold') {
        const targetX = 105 + Number(document.querySelector('#shorten')?.value || 0) * 4;
        const distance = targetX - pistonX;
        const travel = Math.sign(distance) * Math.min(Math.abs(distance), 145 * dt);
        pistonX += travel;
        physicsStep(dt);
        if (Math.abs(distance) < 1) {
          settledAt ??= elapsed;
          if (elapsed - settledAt > 0.9) playing = false;
        } else {
          settledAt = null;
        }
      } else if (kind === 'ripple') {
        physicsStep(dt);
      } else {
        const targetCount = Number(amountInput.value);
        spawnTimer += dt;
        while (spawnTimer >= 0.045 && spawned < targetCount) {
          spawnTimer -= 0.045;
          const properties = materialProperties();
          addGrain(360 + (random() - 0.5) * 5, 78, properties.radius, properties.color);
          spawned++;
        }
        physicsStep(dt);
        if (spawned >= targetCount && elapsed > 0.8 + targetCount * 0.045) playing = false;
      }
    }

    if (kind === 'fold') drawFold();
    else if (kind === 'ripple') drawRipple();
    else drawSlope();
    updateStatus();
    play.setAttribute('aria-pressed', String(playing));
    play.textContent = playing
      ? kind === 'fold' ? 'Simulation pausieren' : kind === 'ripple' ? 'Wellen pausieren' : 'Körner rieseln …'
      : kind === 'fold' ? 'Kompression fortsetzen' : kind === 'ripple' ? elapsed ? 'Wellen fortsetzen' : 'Wellen starten' : bodies.length ? 'Mehr Sand aufschütten' : 'Sand aufschütten';
    frameId = requestAnimationFrame(frame);
  }

  if (kind !== 'slope') seedBed();
  if (amountInput) {
    amountInput.addEventListener('input', () => {
      amountOutput.textContent = `${amountInput.value} Körner`;
    });
  }
  play.addEventListener('click', () => {
    if (kind === 'ripple') {
      playing = !playing;
    } else if (kind === 'fold') {
      playing = !playing;
      settledAt = null;
    } else {
      playing = true;
      elapsed = 0;
      spawnTimer = 0;
      spawned = 0;
    }
  });
  reset.addEventListener('click', () => {
    playing = false;
    elapsed = 0;
    spawnTimer = 0;
    spawned = 0;
    settledAt = null;
    if (kind === 'slope') bodies.length = 0;
    else seedBed();
    if (kind === 'fold') {
      pistonX = 105;
      const shortening = document.querySelector('#shorten');
      if (shortening && Number(shortening.value) !== 0) {
        shortening.value = '0';
        shortening.dispatchEvent(new Event('input', {bubbles: true}));
      }
    }
  });
  frameId = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(frameId);
    panel.remove();
  };
}
