'use strict';

function initSandSimulation(kind) {
  const target = document.querySelector('#model-art')?.closest('.panel');
  if (!target) return () => {};

  const panel = document.createElement('section');
  panel.className = 'sand-simulation';
  const simulationControls = `<div class="row sand-sim-options">
      ${kind === 'ripple' ? `<label>Umgebung
        <select data-sand-environment>
          <option value="tank">Wasserbecken</option>
          <option value="beach">Flacher Strand</option>
        </select>
      </label>` : ''}
      <label>Korngröße
        <select data-grain-size>
          <option value="fine">Feiner Sand</option>
          <option value="medium">Mittlere Körner</option>
          <option value="coarse">Grobe Körner</option>
        </select>
      </label>
      <label>Simulationsgeschwindigkeit
        <select data-sim-speed>
          <option value="1">1×</option>
          <option value="2">2×</option>
          <option value="4">4×</option>
        </select>
      </label>
      ${kind === 'slope' ? '' : `<button type="button" class="ghost" data-add-sand>${kind === 'fold' ? 'Neue Sandschicht oben aufschütten' : 'Sandbett oben ergänzen'}</button>`}
      ${kind === 'slope' ? `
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
      </label>` : ''}
    </div>`;
  panel.innerHTML = `<h3>Sand im Experiment simulieren</h3>
    <canvas class="sand-canvas" width="720" height="340" role="img"
      aria-label="Zweidimensionale Sandsimulation für ${kind === 'fold' ? 'die Gebirgsfaltung' : kind === 'ripple' ? 'die Sandrippel' : 'den Schüttkegel'}"></canvas>
    ${simulationControls}
    <div class="row sand-sim-controls">
      <button type="button" data-sand-play>${kind === 'fold' ? 'Kompression starten' : kind === 'ripple' ? 'Wellen starten' : 'Sand aufschütten'}</button>
      <button type="button" class="ghost" data-sand-fullscreen aria-expanded="false">Vollbild öffnen</button>
      <button type="button" class="ghost" data-sand-reset>Zurücksetzen</button>
    </div>
    <p class="sand-sim-status" role="status" aria-live="polite"></p>
    <p class="sand-fullscreen-status" data-fullscreen-status role="status" hidden></p>
    <p class="notice">Korngröße und Geschwindigkeit lassen sich auch während der Simulation ändern. Neue Sandschichten übernehmen die ausgewählte Korngröße; vorhandene Körner behalten ihre Größe.</p>
    <p class="notice">${kind === 'ripple' ? 'Die Bettform wird an der Oberfläche dargestellt. Im Wasserbecken und am flachen Strand setzt Korntransport erst oberhalb einer geschätzten Shields-Schwelle ein; Wasserströmung und Bettform bleiben vereinfacht und unkalibriert.' : 'Vereinfachtes 2D-Körnermodell mit Schwerkraft, Stößen und Reibung.'} Die farbige Füllung zwischen den Kreisen zeigt den zusammenhängenden Sandkörper; Porenräume werden nicht berechnet. Die Simulation ist nicht kalibriert und liefert keine Messvorhersagen.</p>`;
  target.append(panel);

  const canvas = panel.querySelector('canvas');
  const context = canvas.getContext('2d');
  const play = panel.querySelector('[data-sand-play]');
  const reset = panel.querySelector('[data-sand-reset]');
  const addSand = panel.querySelector('[data-add-sand]');
  const fullscreenButton = panel.querySelector('[data-sand-fullscreen]');
  const fullscreenStatus = panel.querySelector('[data-fullscreen-status]');
  const status = panel.querySelector('.sand-sim-status');
  const beatButton = document.querySelector('#beat');
  const bodies = [];
  const BEACH_LEFT = 56;
  const BEACH_RIGHT = 664;
  const BEACH_SHORE_Y = 206;
  const BEACH_RISE = 90;
  const BEACH_MEAN_WATER_Y = 232;
  const WATER_DENSITY = 1000;
  const SAND_DENSITY = 2650;
  const KINEMATIC_VISCOSITY = 1e-6;
  const WAVE_FRICTION_FACTOR = 0.04;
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
  let accumulator = 0;
  const fixedStep = 1 / 60;
  const maxStepsPerFrame = 8;
  let rippleAmplitude = 0;
  let pistonX = 105;
  let playing = false;
  let pixelWidth = 0;
  let pixelHeight = 0;
  let spawnTimer = 0;
  let spawned = 0;
  let settledAt = null;
  let addedLayers = 0;
  let fallbackBodyOverflow = '';
  let focusBeforeFullscreen = null;
  const floorY = kind === 'ripple' ? 296 : 292;
  const environmentSelect = panel.querySelector('[data-sand-environment]');
  const materialSelect = panel.querySelector('[data-sand-material]');
  const grainSizeSelect = panel.querySelector('[data-grain-size]');
  const speedSelect = panel.querySelector('[data-sim-speed]');
  const amountInput = panel.querySelector('[data-sand-amount]');
  const amountOutput = panel.querySelector('[data-sand-amount-out]');
  const syncRipplePlayback = event => {
    playing = event.detail.playing;
    if (!playing) accumulator = 0;
  };
  if (kind === 'ripple') window.addEventListener('geolab:ripple-playback', syncRipplePlayback);

  function random() {
    seed = seed * 16807 % 2147483647;
    return (seed - 1) / 2147483646;
  }

  function material() {
    return materialSelect?.value || 'sand';
  }

  function grainRadius() {
    return grainSizeSelect.value === 'coarse' ? 4.6 : grainSizeSelect.value === 'medium' ? 3.4 : 2.3;
  }

  function grainDiameterMm(body) {
    return body.grainType === 'coarse' ? 2 : body.grainType === 'medium' ? 0.8 : 0.3;
  }

  function isBeach() {
    return kind === 'ripple' && environmentSelect?.value === 'beach';
  }

  function floorHeightAt(x) {
    if (!isBeach()) return floorY;
    const position = Math.max(0, Math.min(1, (x - BEACH_LEFT) / (BEACH_RIGHT - BEACH_LEFT)));
    return BEACH_SHORE_Y + BEACH_RISE * position;
  }

  function floorSlopeAt(x) {
    return isBeach() && x >= BEACH_LEFT && x <= BEACH_RIGHT
      ? BEACH_RISE / (BEACH_RIGHT - BEACH_LEFT)
      : 0;
  }

  function waterLevelAt(phase) {
    if (!isBeach()) return 68;
    const hub = Number(document.querySelector('#hub')?.value || 30);
    return BEACH_MEAN_WATER_Y - Math.min(20, hub * 0.4) * Math.sin(phase);
  }

  function localWavePhase(x, phase, frequency) {
    if (!isBeach()) return phase;
    const depthMetres = Math.max(0.01, (floorY - BEACH_MEAN_WATER_Y) / 1000);
    const shallowWaterSpeed = Math.sqrt(9.81 * depthMetres);
    const waveNumberPerPixel = (Math.PI * 2 * frequency / shallowWaterSpeed) / 1000;
    return phase - (x - 270) * waveNumberPerPixel;
  }

  function isWet(body, phase) {
    return body.y - body.radius > waterLevelAt(phase);
  }

  function criticalShields(body) {
    const diameter = grainDiameterMm(body) / 1000;
    const relativeDensity = SAND_DENSITY / WATER_DENSITY - 1;
    const dimensionlessDiameter = diameter
      * (relativeDensity * 9.81 / (KINEMATIC_VISCOSITY ** 2)) ** (1 / 3);
    return 0.3 / (1 + 1.2 * dimensionlessDiameter)
      + 0.055 * (1 - Math.exp(-0.02 * dimensionlessDiameter));
  }

  function floorClearance(body) {
    const slope = floorSlopeAt(body.x);
    const normalLength = Math.hypot(slope, 1);
    return (floorHeightAt(body.x) - body.y) / normalLength - body.radius;
  }

  function materialProperties(name = material()) {
    if (name === 'round') return {friction: 0.2, color: '#bfa174'};
    if (name === 'angular') return {friction: 0.62, color: '#9f8461'};
    return {friction: 0.38, color: '#d2ad73'};
  }

  function addGrain(x, y, radius, color, layer = 0, grainType = grainSizeSelect.value) {
    const materialType = material();
    bodies.push({
      x, y, vx: 0, vy: 0, radius, color, layer, grainType, materialType,
      friction: materialProperties(materialType).friction
    });
  }

  function seedBed() {
    bodies.length = 0;
    addedLayers = 0;
    accumulator = 0;
    rippleAmplitude = 0;
    const radius = grainRadius();
    if (kind === 'fold') {
      const spacing = radius * Math.sqrt(3);
      const columns = Math.min(112, Math.floor(520 / (radius * 2)));
      const rows = Math.min(16, Math.floor(124 / spacing));
      const columnSpacing = 520 / columns;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
          const stagger = row % 2 ? columnSpacing / 2 : 0;
          addGrain(
            130 + col * columnSpacing + stagger + (random() - 0.5) * 0.05,
            280 - row * spacing + (random() - 0.5) * 0.05,
            radius,
            palette[Math.floor(row / 2) % palette.length],
            row
          );
        }
      }
    } else if (kind === 'ripple') {
      const spacing = radius * Math.sqrt(3);
      const columns = Math.min(116, Math.floor(536 / (radius * 2)));
      const rows = Math.min(10, Math.floor(58 / spacing));
      const columnSpacing = 536 / columns;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
          const stagger = row % 2 ? columnSpacing / 2 : 0;
          const x = 85 + col * columnSpacing + stagger;
          const seedJitter = isBeach() ? 0.005 : 0.05;
          const seedWave = row === rows - 1 && !isBeach()
            ? 0.9 * Math.sin(col * 0.13) + 0.45 * Math.sin(col * 0.29)
            : 0;
          addGrain(
            x + (random() - 0.5) * seedJitter,
            floorHeightAt(x) - radius - row * spacing + seedWave + (random() - 0.5) * seedJitter,
            radius,
            row >= rows - 2 ? '#d9b47c' : '#c79e69',
            rows - row - 1
          );
        }
      }
    }
    canvas.dataset.seedVoidRatio = maxNearestVoidRatio().toFixed(3);
  }

  function maxNearestVoidRatio() {
    const cellSize = 12;
    const grid = new Map();
    for (let index = 0; index < bodies.length; index++) {
      const body = bodies[index];
      const key = `${Math.floor(body.x / cellSize)},${Math.floor(body.y / cellSize)}`;
      let bucket = grid.get(key);
      if (!bucket) grid.set(key, bucket = []);
      bucket.push(index);
    }
    let maximum = 0;
    for (let index = 0; index < bodies.length; index++) {
      const body = bodies[index];
      const cellX = Math.floor(body.x / cellSize);
      const cellY = Math.floor(body.y / cellSize);
      let nearestGap = Infinity;
      for (let y = cellY - 1; y <= cellY + 1; y++) {
        for (let x = cellX - 1; x <= cellX + 1; x++) {
          for (const neighborIndex of grid.get(`${x},${y}`) || []) {
            if (neighborIndex === index) continue;
            const neighbor = bodies[neighborIndex];
            const gap = Math.hypot(neighbor.x - body.x, neighbor.y - body.y) - body.radius - neighbor.radius;
            nearestGap = Math.min(nearestGap, Math.max(0, gap));
          }
        }
      }
      if (Number.isFinite(nearestGap)) maximum = Math.max(maximum, nearestGap / (2 * body.radius));
    }
    return maximum;
  }

  function addSandLayer() {
    if (!bodies.length) return;
    const radius = grainRadius();
    const left = kind === 'ripple' ? 86 : 132;
    const right = kind === 'ripple' ? 654 : 652;
    const spacing = radius * 2;
    const layer = kind === 'ripple' ? addedLayers : bodies.reduce((highest, body) => Math.max(highest, body.layer), 0) + 1;
    const rowOffset = (kind === 'ripple' ? addedLayers : layer) % 2 ? radius : 0;
    const availableWidth = right - left - radius * 2 - rowOffset;
    const columns = Math.max(1, Math.floor(availableWidth / spacing) + 1);
    const occupiedWidth = (columns - 1) * spacing;
    const offset = (availableWidth - occupiedWidth) / 2;
    const top = bodies.reduce((highest, body) => {
      const y = kind === 'ripple' ? rippleY(body) : body.y;
      return Math.min(highest, y - body.radius);
    }, floorY);
    const startY = top - radius * 2.2;
    const color = grainSizeSelect.value === 'fine' ? '#eed7a7'
      : grainSizeSelect.value === 'medium' ? '#c69b65' : '#8f6845';
    for (let index = 0; index < columns; index++) {
      addGrain(left + radius + rowOffset + offset + index * spacing, startY, radius, color,
        kind === 'ripple' ? 0 : layer, grainSizeSelect.value);
    }
    addedLayers++;
    if (!playing) accumulator = 0;
    playing = true;
    settledAt = null;
    if (kind === 'ripple' && !beatButton?.textContent.includes('stoppen')) {
      if (beatButton) beatButton.click();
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

  function resolveWalls(dt) {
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
      if (body.y - body.radius < 48) {
        body.y = 48 + body.radius;
        body.vy = Math.max(0, body.vy) * 0.1;
      }
      const slope = floorSlopeAt(body.x);
      const normalLength = Math.hypot(slope, 1);
      const normalX = slope / normalLength;
      const normalY = -1 / normalLength;
      let clearance = floorClearance(body);
      if (clearance < 0) {
        body.x -= normalX * clearance;
        body.y -= normalY * clearance;
      }
      if (body.x - body.radius < left) {
        body.x = left + body.radius;
        body.vx = Math.max(0, body.vx) * 0.12;
      } else if (body.x + body.radius > right) {
        body.x = right - body.radius;
        body.vx = Math.min(0, body.vx) * 0.12;
      }
      clearance = floorClearance(body);
      if (clearance < 0) {
        const adjustedSlope = floorSlopeAt(body.x);
        body.y = floorHeightAt(body.x) - body.radius * Math.hypot(adjustedSlope, 1);
      }
      clearance = floorClearance(body);
      if (clearance < 0.75) {
        const normalSpeed = body.vx * normalX + body.vy * normalY;
        if (normalSpeed < 0) {
          const impulse = -(1 + 0.08) * normalSpeed;
          body.vx += impulse * normalX;
          body.vy += impulse * normalY;
        }
        const tangentX = 1 / normalLength;
        const tangentY = slope / normalLength;
        let tangentSpeed = body.vx * tangentX + body.vy * tangentY;
        const wavePhase = elapsed * Number(document.querySelector('#freq')?.value || 0.8)
          * Math.PI * 2;
        const effectiveGravity = 980 * (isWet(body, wavePhase)
          ? 1 - WATER_DENSITY / SAND_DENSITY
          : 1);
        const normalGravity = effectiveGravity * Math.abs(normalY);
        const tangentGravity = effectiveGravity * tangentY;
        if (Math.abs(tangentSpeed) < 2 && Math.abs(tangentGravity) <= body.friction * normalGravity) {
          tangentSpeed = 0;
        } else if (tangentSpeed !== 0) {
          tangentSpeed = Math.sign(tangentSpeed) * Math.max(
            0, Math.abs(tangentSpeed) - body.friction * normalGravity * dt
          );
        }
        const remainingNormalSpeed = body.vx * normalX + body.vy * normalY;
        body.vx = tangentSpeed * tangentX + remainingNormalSpeed * normalX;
        body.vy = tangentSpeed * tangentY + remainingNormalSpeed * normalY;
      }
      if (kind === 'fold' && body.y > 106 && body.x - body.radius < pistonX + 10) {
        body.x = pistonX + 10 + body.radius;
        body.vx = Math.max(0, body.vx) * 0.08;
      }
      body.x = Math.max(left + body.radius, Math.min(right - body.radius, body.x));
      body.y = Math.max(48 + body.radius, body.y);
      const finalSlope = floorSlopeAt(body.x);
      const finalNormalLength = Math.hypot(finalSlope, 1);
      if (floorClearance(body) < 0) {
        body.y = floorHeightAt(body.x) - body.radius * finalNormalLength;
        const finalNormalX = finalSlope / finalNormalLength;
        const finalNormalY = -1 / finalNormalLength;
        const inwardSpeed = body.vx * finalNormalX + body.vy * finalNormalY;
        if (inwardSpeed < 0) {
          body.vx -= inwardSpeed * finalNormalX;
          body.vy -= inwardSpeed * finalNormalY;
        }
      }
    }
  }

  function resolveContacts() {
    const cellSize = 12;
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
            const relativeX = b.vx - a.vx;
            const relativeY = b.vy - a.vy;
            const normalSpeed = relativeX * nx + relativeY * ny;
            const massA = a.radius * a.radius;
            const massB = b.radius * b.radius;
            const inverseMass = 1 / massA + 1 / massB;
            const correction = Math.max(0, minimum - distance - 0.01) * 0.8 / inverseMass;
            a.x -= nx * correction / massA;
            a.y -= ny * correction / massA;
            b.x += nx * correction / massB;
            b.y += ny * correction / massB;

            if (normalSpeed < 0) {
              const impulse = -(1 + 0.08) * normalSpeed / inverseMass;
              a.vx -= impulse * nx / massA;
              a.vy -= impulse * ny / massA;
              b.vx += impulse * nx / massB;
              b.vy += impulse * ny / massB;

              const tangentSpeed = relativeX * -ny + relativeY * nx;
              const friction = (a.friction + b.friction) / 2;
              const tangentImpulse = Math.max(
                -friction * impulse,
                Math.min(friction * impulse, -tangentSpeed / inverseMass)
              );
              a.vx += tangentImpulse * ny / massA;
              a.vy -= tangentImpulse * nx / massA;
              b.vx -= tangentImpulse * ny / massB;
              b.vy += tangentImpulse * nx / massB;
            }
          }
        }
      }
    }
  }

  function physicsStep(dt) {
    const gravity = kind === 'ripple' ? 900 : 980;
    const flowFrequency = Number(document.querySelector('#freq')?.value || 0.8);
    const flowHub = Number(document.querySelector('#hub')?.value || 30);
    const phase = elapsed * flowFrequency * Math.PI * 2;
    const surface = kind === 'ripple' ? rippleSurface() : null;
    for (const body of bodies) {
      const wavePhase = elapsed * flowFrequency * Math.PI * 2;
      const wet = kind === 'ripple' && isWet(body, wavePhase);
      const effectiveGravity = gravity * (wet ? 1 - WATER_DENSITY / SAND_DENSITY : 1);
      body.vy += effectiveGravity * dt;
      if (kind === 'ripple') {
        const localPhase = localWavePhase(body.x, phase, flowFrequency);
        const flowVelocity = Math.PI * flowFrequency * flowHub / 1000 * Math.sin(localPhase);
        const velocityMetresPerSecond = flowVelocity;
        const shearStress = 0.5 * WATER_DENSITY * WAVE_FRICTION_FACTOR
          * velocityMetresPerSecond * velocityMetresPerSecond;
        const grainDiameterMetres = grainDiameterMm(body) / 1000;
        const shields = shearStress
          / ((SAND_DENSITY - WATER_DENSITY) * 9.81 * grainDiameterMetres);
        const mobility = Math.max(0, Math.min(1, shields / criticalShields(body) - 1));
        const index = Math.max(0, Math.min(surface.values.length - 1, Math.floor((body.x - 76) / 12)));
        const distanceFromSurface = Math.max(0, rippleY(body) - body.radius - surface.values[index]);
        const depth = Math.exp(-distanceFromSurface / 10);
        const wetFactor = wet ? 1 : 0;
        body.vx += Math.sign(flowVelocity) * mobility * 180 * depth * wetFactor * dt;
        const liftAcceleration = Math.min(effectiveGravity * 0.18, mobility * 90) * depth * wetFactor;
        body.vy -= liftAcceleration * dt;
      }
      body.vx *= 0.999;
      body.vy *= 0.999;
      body.x += body.vx * dt;
      body.y += body.vy * dt;
    }
    for (let pass = 0; pass < 3; pass++) {
      resolveWalls(dt / 4);
      resolveContacts();
    }
    resolveWalls(dt / 4);
  }

  function rippleTransport(phase) {
    const topGrains = bodies.filter(body => body.layer <= 1);
    if (!topGrains.length) return {shields: 0, mobility: 0};
    const frequency = Number(document.querySelector('#freq')?.value || 0.8);
    const hub = Number(document.querySelector('#hub')?.value || 30);
    let shieldsTotal = 0;
    let mobilityTotal = 0;
    for (const body of topGrains) {
      const localPhase = localWavePhase(body.x, phase, frequency);
      const velocity = Math.PI * frequency * hub / 1000 * Math.sin(localPhase);
      const shearStress = 0.5 * WATER_DENSITY * WAVE_FRICTION_FACTOR * velocity * velocity;
      const diameter = grainDiameterMm(body) / 1000;
      const shields = shearStress / ((SAND_DENSITY - WATER_DENSITY) * 9.81 * diameter);
      const wet = isWet(body, phase) ? 1 : 0;
      shieldsTotal += shields;
      mobilityTotal += Math.max(0, Math.min(1, shields / criticalShields(body) - 1)) * wet;
    }
    return {
      shields: shieldsTotal / topGrains.length,
      mobility: mobilityTotal / topGrains.length
    };
  }

  function growRippleBed(dt) {
    const frequency = Number(document.querySelector('#freq')?.value || 0.8);
    const surfaceRadius = grainRadius();
    const mobility = rippleTransport(elapsed * frequency * Math.PI * 2).mobility;
    const growthRate = surfaceRadius * 0.7 * frequency * mobility;
    const maximumAmplitude = surfaceRadius * 5;
    rippleAmplitude = Math.min(maximumAmplitude, rippleAmplitude + growthRate * dt);
  }

  function rippleY(body) {
    return Math.max(48 + body.radius, Math.min(floorHeightAt(body.x) - body.radius, body.y));
  }

  function background() {
    context.fillStyle = '#e8eee7';
    context.fillRect(0, 0, 720, 340);
  }

  function drawBodies() {
    for (const body of bodies) {
      const y = kind === 'ripple' ? rippleY(body) : body.y;
      context.beginPath();
      context.arc(body.x, y, body.radius, 0, Math.PI * 2);
      context.fillStyle = body.color;
      context.fill();
      context.strokeStyle = '#755e4380';
      context.lineWidth = 0.8;
      context.stroke();
      context.beginPath();
      context.arc(body.x - body.radius * 0.28, y - body.radius * 0.3, Math.max(0.7, body.radius * 0.2), 0, Math.PI * 2);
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
    fillGranularSurface(grainBedSurface(112, 656, 32, body => body.y), '#d5b887');
    drawBodies();
    const bands = foldBands();
    context.lineWidth = 1.5;
    for (let band = 0; band < bands.length; band++) {
      context.beginPath();
      let started = false;
      for (let column = 0; column < bands[band].length; column++) {
        const points = bands[band][column];
        if (!points.length) continue;
        const y = points.reduce((sum, value) => sum + value, 0) / points.length;
        const x = 120 + column * 17;
        if (!started) context.moveTo(x, y);
        else context.lineTo(x, y);
        started = true;
      }
      context.strokeStyle = palette[band % palette.length];
      context.stroke();
    }
  }

  function foldBands() {
    const bands = Array.from({length: 7}, () => Array.from({length: 32}, () => []));
    for (const body of bodies) {
      const band = Math.floor(body.layer / 2);
      const column = Math.floor((body.x - 112) / 17);
      if (bands[band] && column >= 0 && column < 32) bands[band][column].push(body.y);
    }
    return bands;
  }

  function foldRelief() {
    let relief = 0;
    for (const bins of foldBands()) {
      const means = bins.filter(points => points.length).map(points => points.reduce((sum, value) => sum + value, 0) / points.length);
      if (means.length > 1) relief = Math.max(relief, Math.max(...means) - Math.min(...means));
    }
    return relief;
  }

  function drawRipple() {
    background();
    const frequency = Number(document.querySelector('#freq')?.value || 0.8);
    const phase = elapsed * frequency * Math.PI * 2;
    const waterLevel = waterLevelAt(phase);
    let shoreX = BEACH_LEFT;
    if (isBeach()) {
      shoreX = BEACH_LEFT + (waterLevel - BEACH_SHORE_Y)
        * (BEACH_RIGHT - BEACH_LEFT) / BEACH_RISE;
      shoreX = Math.max(BEACH_LEFT, Math.min(BEACH_RIGHT, shoreX));
      context.fillStyle = '#b9dce2';
      context.beginPath();
      context.moveTo(shoreX, waterLevel);
      context.lineTo(BEACH_RIGHT, waterLevel);
      context.lineTo(BEACH_RIGHT, floorY);
      for (let x = BEACH_RIGHT; x >= shoreX; x -= 12) {
        context.lineTo(x, floorHeightAt(x));
      }
      context.lineTo(shoreX, waterLevel);
      context.closePath();
      context.fill();
    } else {
      context.fillStyle = '#b9dce2';
      context.fillRect(52, 68, 616, 228);
    }
    context.strokeStyle = '#6d9298';
    context.lineWidth = 5;
    context.beginPath();
    if (isBeach()) {
      context.moveTo(BEACH_LEFT, floorHeightAt(BEACH_LEFT));
      context.lineTo(BEACH_RIGHT, floorHeightAt(BEACH_RIGHT));
    } else {
      context.moveTo(54, 48);
      context.lineTo(54, 296);
      context.lineTo(666, 296);
      context.lineTo(666, 48);
    }
    context.stroke();

    context.strokeStyle = '#fffefa99';
    context.lineWidth = 2;
    for (let line = 0; line < 4; line++) {
      context.beginPath();
      let started = false;
      for (let x = 60; x <= 660; x += 5) {
        if (isBeach() && x < shoreX) continue;
        const wavePhase = localWavePhase(x, phase, frequency);
        const y = (isBeach() ? waterLevel - 22 : 103) + line * 27
          + Math.sin(wavePhase) * (playing ? 5 : 0);
        if (!started) {
          context.moveTo(x, y);
          started = true;
        }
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
    context.fillText(
      `${isBeach() ? 'Flacher Strand' : 'Wasserbecken'} · Bewegung ${hub} mm · ${frequency.toFixed(1)} Hz`,
      52, 28
    );
    context.save();
    context.beginPath();
    context.rect(57, 50, 606, floorY - 52);
    context.clip();
    const surface = rippleSurface();
    fillGranularSurface(surface, '#d2ad73');
    drawBodies();
    if (surface.length) {
      context.strokeStyle = '#8e7049';
      context.lineWidth = 1.5;
      context.beginPath();
      surface.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
      context.stroke();
    }
    context.restore();
  }

  function rippleSurface() {
    const count = 48;
    const bins = Array(count).fill(floorY);
    for (const body of bodies) {
      const index = Math.floor((body.x - 76) / 12);
      if (index >= 0 && index < count) {
        bins[index] = Math.min(bins[index], rippleY(body) - body.radius);
      }
    }
    for (let i = 0; i < count; i++) {
      const x = 82 + i * 12;
      if (bins[i] === floorY) bins[i] = i ? bins[i - 1] : floorHeightAt(x) - 55;
    }
    const smooth = bins.map((value, index) => {
      const start = Math.max(0, index - 1);
      const end = Math.min(count, index + 2);
      return bins.slice(start, end).reduce((sum, y) => sum + y, 0) / (end - start);
    });
    const wavelength = Math.max(
      72,
      Number(document.querySelector('#hub')?.value || 30) * 3.1,
      grainDiameterMm({grainType: grainSizeSelect.value}) * 30
    );
    const values = smooth.map((height, index) => {
      const x = 82 + index * 12;
      const phase = elapsed * Number(document.querySelector('#freq')?.value || 0.8) * Math.PI * 2;
      const waterDepth = waterLevelAt(phase) - height;
      const wetFactor = isBeach() ? Math.max(0, Math.min(1, -waterDepth / 16)) : 1;
      const bedform = rippleAmplitude * wetFactor
        * Math.sin((x - 85) * Math.PI * 2 / wavelength);
      return Math.max(50, Math.min(floorHeightAt(x) - 2, height - bedform));
    });
    const relief = isBeach()
      ? Math.max(...values.map((value, index) => {
        const x = 82 + index * 12;
        const depth = waterLevelAt(elapsed * Number(document.querySelector('#freq')?.value || 0.8)
          * Math.PI * 2) - smooth[index];
        return Math.max(0, Math.min(1, -depth / 16)) * rippleAmplitude * 2;
      }))
      : rippleAmplitude * 2;
    return Object.assign(values.map((y, index) => [82 + index * 12, y]), {relief, values});
  }

  function grainBedSurface(left, right, count, grainTop) {
    const cellWidth = (right - left) / count;
    const heights = Array(count).fill(floorY);
    const occupied = Array(count).fill(false);
    for (const body of bodies) {
      const index = Math.floor((body.x - left) / cellWidth);
      if (index < 0 || index >= count) continue;
      heights[index] = Math.min(heights[index], grainTop(body) - body.radius);
      occupied[index] = true;
    }
    const first = occupied.indexOf(true);
    const last = occupied.lastIndexOf(true);
    if (first < 0 || last <= first) return [];
    for (let index = first; index <= last; index++) {
      if (occupied[index]) continue;
      let before = index - 1;
      let after = index + 1;
      while (before >= first && !occupied[before]) before--;
      while (after <= last && !occupied[after]) after++;
      const progress = (index - before) / (after - before);
      heights[index] = heights[before] + (heights[after] - heights[before]) * progress;
    }
    const smoothed = heights.map((height, index) => {
      if (index <= first || index >= last) return height;
      return (heights[index - 1] + 2 * height + heights[index + 1]) / 4;
    });
    return smoothed.slice(first, last + 1).map((height, offset) => [
      left + (first + offset + 0.5) * cellWidth,
      height
    ]);
  }

  function fillGranularSurface(surface, color) {
    if (surface.length < 2) return;
    context.beginPath();
    context.moveTo(surface[0][0], surface[0][1]);
    for (let index = 1; index < surface.length; index++) {
      context.lineTo(surface[index][0], surface[index][1]);
    }
    context.lineTo(surface[surface.length - 1][0], floorHeightAt(surface[surface.length - 1][0]));
    for (let index = surface.length - 1; index >= 0; index--) {
      context.lineTo(surface[index][0], floorHeightAt(surface[index][0]));
    }
    context.closePath();
    context.fillStyle = color;
    context.fill();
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
    fillGranularSurface(grainBedSurface(80, 640, 48, body => body.y), '#d2ad73');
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
        ? `Der Schieber bewegt sich · ${elapsed.toFixed(1)} simulierte Sekunden · ${speedSelect.value}×.`
        : `Schieber steht bei etwa ${Math.round((pistonX - 105) / 4)} mm. Die farbigen Lagen zeigen die Kornbewegung.`;
    } else if (kind === 'ripple') {
      const frequency = Number(document.querySelector('#freq')?.value || 0.8);
      const relief = rippleSurface().relief;
      const transport = rippleTransport(elapsed * frequency * Math.PI * 2);
      status.textContent = playing
        ? relief > 8
          ? `Rippelbildung im Kornbett sichtbar · etwa ${Math.floor(elapsed * frequency)} Zyklen · ${speedSelect.value}×.`
          : transport.mobility === 0
            ? `Strömung unter der geschätzten Transportgrenze · Shields ${transport.shields.toFixed(3)} · ${speedSelect.value}×.`
            : `Korntransport setzt ein · etwa ${Math.floor(elapsed * frequency)} Zyklen · ${speedSelect.value}×.`
        : `${isBeach() ? 'Strand' : 'Becken'} steht still · ${Math.floor(elapsed * frequency)} simulierte Zyklen.`;
    } else {
      const measurements = slopeMeasurements();
      status.textContent = playing
        ? `Körner rieseln und lagern sich ab · ${bodies.length} Körner · ${elapsed.toFixed(1)} simulierte Sekunden · ${speedSelect.value}×.`
        : measurements
          ? `Kornhaufen im 2D-Modell · berechneter Silhouettenwinkel etwa ${measurements.angle.toFixed(0)}°; nicht mit Messwerten gleichsetzen.`
          : 'Wähle Material und Schüttmenge und starte den Versuch.';
    }
  }

  function frame(time) {
    if (!panel.isConnected) return;
    sizeCanvas();
    const realDelta = lastTime ? Math.max(0, (time - lastTime) / 1000) : 0;
    lastTime = time;

    if (playing && realDelta > 0) {
      accumulator = Math.min(
        accumulator + Math.min(realDelta, 0.1) * Number(speedSelect.value),
        fixedStep * maxStepsPerFrame
      );
      let steps = 0;
      while (accumulator >= fixedStep && steps < maxStepsPerFrame && playing) {
        elapsed += fixedStep;
        if (kind === 'fold') {
          const targetX = 105 + Number(document.querySelector('#shorten')?.value || 0) * 4;
          const distance = targetX - pistonX;
          const travel = Math.sign(distance) * Math.min(Math.abs(distance), 145 * fixedStep);
          pistonX += travel;
          physicsStep(fixedStep);
          if (Math.abs(distance) < 1) {
            settledAt ??= elapsed;
            if (elapsed - settledAt > 0.9) playing = false;
          } else {
            settledAt = null;
          }
        } else if (kind === 'ripple') {
          growRippleBed(fixedStep);
          physicsStep(fixedStep);
        } else {
          const targetCount = Number(amountInput.value);
          spawnTimer += fixedStep;
          while (spawnTimer >= 0.045 && spawned < targetCount) {
            spawnTimer -= 0.045;
            const properties = materialProperties();
            addGrain(360 + (random() - 0.5) * 5, 78, grainRadius(), properties.color);
            spawned++;
          }
          physicsStep(fixedStep);
          if (spawned >= targetCount && elapsed > 0.8 + targetCount * 0.045) playing = false;
        }
        accumulator -= fixedStep;
        steps++;
      }
    } else {
      accumulator = 0;
    }

    if (kind === 'fold') drawFold();
    else if (kind === 'ripple') drawRipple();
    else drawSlope();
    canvas.dataset.currentGrain = grainSizeSelect.value;
    canvas.dataset.grainCount = String(bodies.length);
    canvas.dataset.simulationSpeed = speedSelect.value;
    canvas.dataset.simulationTime = elapsed.toFixed(2);
    for (const grainType of ['fine', 'medium', 'coarse']) {
      const suffix = grainType[0].toUpperCase() + grainType.slice(1);
      canvas.dataset[`grainCount${suffix}`] = String(bodies.filter(body => body.grainType === grainType).length);
    }
    if (kind === 'fold') canvas.dataset.foldRelief = foldRelief().toFixed(1);
    else if (kind === 'ripple') {
      canvas.dataset.rippleRelief = rippleSurface().relief.toFixed(1);
      canvas.dataset.rippleCycles = String(Math.floor(elapsed * Number(document.querySelector('#freq')?.value || 0.8)));
      canvas.dataset.rippleEnvironment = environmentSelect.value;
      canvas.dataset.rippleShields = rippleTransport(
        elapsed * Number(document.querySelector('#freq')?.value || 0.8) * Math.PI * 2
      ).shields.toFixed(4);
      canvas.dataset.rippleBounds = bodies.every(body =>
        body.x - body.radius >= 56 &&
        body.x + body.radius <= 664 &&
        body.y - body.radius >= 48 &&
        floorClearance(body) >= -0.05
      ) ? 'inside' : 'outside';
    }
    updateStatus();
    play.setAttribute('aria-pressed', String(playing));
    play.textContent = playing
      ? kind === 'fold' ? 'Simulation pausieren' : kind === 'ripple' ? 'Wellen pausieren' : 'Körner rieseln …'
      : kind === 'fold' ? 'Kompression fortsetzen' : kind === 'ripple' ? elapsed ? 'Wellen fortsetzen' : 'Wellen starten' : bodies.length ? 'Mehr Sand aufschütten' : 'Sand aufschütten';
    frameId = requestAnimationFrame(frame);
  }

  if (kind !== 'slope') seedBed();
  environmentSelect?.addEventListener('change', () => {
    if (beatButton?.textContent === 'Taktgeber stoppen') beatButton.click();
    playing = false;
    elapsed = 0;
    accumulator = 0;
    rippleAmplitude = 0;
    seedBed();
  });
  if (amountInput) {
    amountInput.addEventListener('input', () => {
      amountOutput.textContent = `${amountInput.value} Körner`;
    });
  }
  function syncFullscreenButton() {
    const expanded = document.fullscreenElement === panel || panel.classList.contains('is-expanded');
    fullscreenButton.setAttribute('aria-expanded', String(expanded));
    fullscreenButton.textContent = expanded ? 'Vollbild schließen' : 'Vollbild öffnen';
  }
  function closeFallbackFullscreen() {
    panel.classList.remove('is-expanded');
    panel.removeAttribute('role');
    panel.removeAttribute('aria-modal');
    panel.removeAttribute('aria-label');
    document.body.style.overflow = fallbackBodyOverflow;
    fullscreenStatus.hidden = true;
    syncFullscreenButton();
    if (focusBeforeFullscreen instanceof HTMLElement && focusBeforeFullscreen.isConnected) {
      focusBeforeFullscreen.focus();
    }
  }
  function openFallbackFullscreen(error) {
    focusBeforeFullscreen = document.activeElement;
    fallbackBodyOverflow = document.body.style.overflow;
    panel.classList.add('is-expanded');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'GeoLab-Simulation im Vollbild');
    panel.tabIndex = -1;
    document.body.style.overflow = 'hidden';
    fullscreenStatus.textContent = error
      ? `Browser-Vollbild nicht verfügbar (${error.message}). Die erweiterte Vollbildansicht wurde geöffnet.`
      : 'Browser-Vollbild nicht verfügbar. Die erweiterte Vollbildansicht wurde geöffnet.';
    fullscreenStatus.hidden = false;
    syncFullscreenButton();
    fullscreenButton.focus();
  }
  async function toggleFullscreen() {
    if (panel.classList.contains('is-expanded')) {
      closeFallbackFullscreen();
      return;
    }
    if (document.fullscreenElement === panel) {
      try {
        await document.exitFullscreen();
      } catch (error) {
        fullscreenStatus.textContent = `Vollbild konnte nicht beendet werden: ${error.message}`;
        fullscreenStatus.hidden = false;
      }
      return;
    }
    if (typeof panel.requestFullscreen !== 'function') {
      openFallbackFullscreen();
      return;
    }
    try {
      await panel.requestFullscreen();
    } catch (error) {
      openFallbackFullscreen(error);
    }
  }
  function onFullscreenKeydown(event) {
    if (event.key === 'Escape' && panel.classList.contains('is-expanded')) {
      closeFallbackFullscreen();
    }
  }
  fullscreenButton.addEventListener('click', () => { void toggleFullscreen(); });
  document.addEventListener('fullscreenchange', syncFullscreenButton);
  document.addEventListener('keydown', onFullscreenKeydown);
  play.addEventListener('click', () => {
    if (kind === 'ripple') {
      if (beatButton) beatButton.click();
      else playing = !playing;
    } else if (kind === 'fold') {
      playing = !playing;
      accumulator = 0;
      settledAt = null;
    } else {
      playing = true;
      accumulator = 0;
      elapsed = 0;
      spawnTimer = 0;
      spawned = 0;
    }
  });
  addSand?.addEventListener('click', addSandLayer);
  reset.addEventListener('click', () => {
    if (kind === 'ripple' && beatButton?.textContent === 'Taktgeber stoppen') beatButton.click();
    playing = false;
    elapsed = 0;
    accumulator = 0;
    rippleAmplitude = 0;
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
    if (panel.classList.contains('is-expanded')) closeFallbackFullscreen();
    document.removeEventListener('fullscreenchange', syncFullscreenButton);
    document.removeEventListener('keydown', onFullscreenKeydown);
    if (kind === 'ripple') window.removeEventListener('geolab:ripple-playback', syncRipplePlayback);
    panel.remove();
  };
}
