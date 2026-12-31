'use strict';

function initSandSimulation(kind) {
  const target = document.querySelector('#model-art')?.closest('.panel');
  if (!target) return () => {};

  const panel = document.createElement('section');
  panel.className = `sand-simulation sand-simulation-${kind}`;
  const simulationControls = `<div class="row sand-sim-options">
      ${kind === 'ripple' ? `<label>Umgebung
        <select data-sand-environment>
          <option value="tank">Wasserbecken</option>
          <option value="beach">Flacher Strand</option>
          <option value="sea">Offenes Meer</option>
        </select>
      </label>` : ''}
      <label>Sand- und Kiesart
        <select data-sand-material>
          <option value="quartz">Quarzsand</option>
          <option value="shell">Muschel- / Kalksand</option>
          <option value="volcanic">Vulkansand / Basalt</option>
          <option value="round">Rundkies</option>
          <option value="angular">Kantkies</option>
        </select>
      </label>
      ${kind === 'ripple' ? `<div class="row" data-sea-controls hidden>
        <label>Wellenhöhe
          <select data-sea-wave-height>
            <option value="0.3">0,3 m</option>
            <option value="0.6" selected>0,6 m</option>
            <option value="1">1,0 m</option>
          </select>
        </label>
        <label>Wassertiefe
          <select data-sea-depth>
            <option value="2">2 m</option>
            <option value="4" selected>4 m</option>
            <option value="8">8 m</option>
          </select>
        </label>
        <label>Wellenperiode
          <select data-sea-period>
            <option value="4">4 s</option>
            <option value="6" selected>6 s</option>
            <option value="8">8 s</option>
            <option value="10">10 s</option>
          </select>
        </label>
      </div>` : ''}
      <label>Korngröße
        <select data-grain-size>
          <option value="fine">Feiner Sand</option>
          <option value="medium">Mittlere Körner</option>
          <option value="coarse">Grobe Körner</option>
        </select>
        ${kind === 'ripple' ? '<small>Für ein neues Sandbett: Korngröße wählen und zurücksetzen. Für eine neue Schicht: Sandbett ergänzen.</small>' : ''}
      </label>
      <label>Simulationsgeschwindigkeit
        <select data-sim-speed>
          <option value="1" ${kind !== 'ripple' ? 'selected' : ''}>1×</option>
          <option value="2">2×</option>
          <option value="4">4×</option>
          ${kind === 'ripple' ? '<option value="8" selected>8×</option>' : ''}
        </select>
      </label>
      ${kind === 'slope' ? '' : `<button type="button" class="ghost" data-add-sand>${kind === 'fold' ? 'Neue Sandschicht oben aufschütten' : 'Sandbett oben ergänzen'}</button>`}
      ${kind === 'slope' ? `
      <label>Schüttmenge
        <input data-sand-amount type="range" min="80" max="240" step="40" value="160">
        <output data-sand-amount-out>160 Körner</output>
      </label>` : ''}
    </div>`;
  panel.innerHTML = `<div class="sand-sim-heading">
      <span class="sand-sim-icon" aria-hidden="true">🏖️</span>
      <div><span class="sand-sim-kicker">GeoLab · Sand-Labor</span><h3>Sand in Bewegung!</h3>
      <p>Mische, probiere aus und entdecke, was die Körner erzählen.</p></div>
    </div>
    ${kind === 'ripple' ? `<div class="mode ripple-view-mode" role="group" aria-label="Ansicht der Sandsimulation">
      <button type="button" data-ripple-view="model" aria-pressed="true">Rippelmodell</button>
      <button type="button" data-ripple-view="grains" aria-pressed="false">Körneransicht</button>
    </div>
    <p class="ripple-view-description" data-ripple-view-description>Rippelmodell: schematische Sandoberfläche mit sichtbar dargestellten Körnern.</p>
    <p class="ripple-guidance" data-ripple-guidance role="status" aria-live="polite"></p>` : ''}
    <canvas class="sand-canvas" width="720" height="${kind === 'ripple' ? 420 : 340}" role="img"
      aria-label="Zweidimensionale Sandsimulation für ${kind === 'fold' ? 'die Gebirgsfaltung' : kind === 'ripple' ? 'die Sandrippel' : 'den Schüttkegel'}"></canvas>
    ${kind === 'ripple' ? `<section class="ripple-model" aria-labelledby="ripple-model-title">
      <h4 id="ripple-model-title">🔍 Rippel-Lupe: So kann ein Muster wachsen</h4>
      <p>Hier siehst du das Rippelmodell und eine Auswahl seiner Körner vergrößert. Es zeigt nicht die Oberfläche der Körneransicht.</p>
      <canvas class="ripple-profile" width="720" height="200" role="img"
        aria-label="Schematisches Modell einer Sandoberfläche; Körner und Höhe sind zur besseren Sichtbarkeit vergrößert"></canvas>
      <p class="ripple-profile-status"></p>
      <p class="ripple-model-note">Kleine Unebenheiten können bei genügend Strömung wachsen. Das Modell ist schematisch und nicht maßstabsgetreu; es sagt keine echten Rippelhöhen vorher.</p>
    </section>` : ''}
    ${simulationControls}
    <aside class="sand-learning" aria-live="polite" aria-atomic="true">
      <span class="sand-learning-icon" aria-hidden="true">🔎</span>
      <div><span class="sand-learning-label">Forscher-Fakt</span>
      <p data-sand-material-fact></p></div>
    </aside>
    <div class="row sand-sim-controls">
      <button type="button" data-sand-play>${kind === 'fold' ? 'Kompression starten' : kind === 'ripple' ? 'Wellen starten' : 'Sand aufschütten'}</button>
      <button type="button" class="ghost" data-sand-fullscreen aria-expanded="false">Vollbild öffnen</button>
      <button type="button" class="ghost" data-sand-reset>Zurücksetzen</button>
    </div>
    <p class="sand-sim-status" role="status" aria-live="polite"></p>
    <p class="sand-fullscreen-status" data-fullscreen-status role="status" hidden></p>
    <p class="notice">Korngröße und Geschwindigkeit lassen sich auch während der Simulation ändern. Neue Sandschichten übernehmen ausgewählte Korngröße und Sandart; vorhandene Körner behalten ihre Eigenschaften. ${kind === 'ripple' ? 'Mit „Zurücksetzen“ beginnt ein neues Sandbett mit der ausgewählten Korngröße und Sandart. ' : ''}Zu jeder Sandart gibt es einen Lernimpuls.</p>
    <p class="notice">${kind === 'ripple' ? 'Im offenen Meer wird die bodennahe Wellenbewegung aus linearer Wellentheorie abgeschätzt. In Becken und Strand wird die bewegte Schale angenähert. Rippelmodell und Rippel-Lupe zeigen dasselbe schematische Bettmodell. Dafür werden die Körner zur Veranschaulichung auf das Rippelbett übertragen; ihre dargestellten Positionen sind nicht ihre berechneten Positionen. Die Körneransicht zeigt die getrennt berechneten Partikel; das Bettmodell wirkt nicht auf sie zurück.' : 'Vereinfachtes 2D-Körnermodell mit Schwerkraft, Stößen und Reibung.'} Die farbige Füllung zwischen den Kreisen zeigt den zusammenhängenden Sandkörper; Porenräume werden nicht berechnet. Die Simulation ist nicht kalibriert und liefert keine Messvorhersagen.</p>`;
  target.append(panel);

  const canvas = panel.querySelector('canvas');
  const context = canvas.getContext('2d');
  const profileCanvas = panel.querySelector('.ripple-profile');
  const profileContext = profileCanvas?.getContext('2d');
  const profileStatus = panel.querySelector('.ripple-profile-status');
  const rippleViewDescription = panel.querySelector('[data-ripple-view-description]');
  const rippleGuidance = panel.querySelector('[data-ripple-guidance]');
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
  const BEACH_SHORE_Y = kind === 'ripple' ? 286 : 206;
  const BEACH_RISE = 90;
  const BEACH_MEAN_WATER_Y = kind === 'ripple' ? 312 : 232;
  const canvasHeight = kind === 'ripple' ? 420 : 340;
  const WATER_DENSITY = 1000;
  const KINEMATIC_VISCOSITY = 1e-6;
  const WAVE_FRICTION_FACTOR = 0.04;
  const palette = ['#c99c67', '#dfbd87', '#ad8055', '#e6c993', '#bb8d5c', '#d9b47c'];
  if (!context) {
    status.textContent = 'Die Sandsimulation ist in diesem Browser nicht verfügbar.';
    play.disabled = true;
    reset.disabled = true;
    return () => panel.remove();
  }
  if (profileCanvas && !profileContext) {
    const message = document.createElement('p');
    message.textContent = 'Die Rippel-Lupe ist in diesem Browser nicht verfügbar.';
    profileCanvas.replaceWith(message);
  }

  let seed = 731;
  let frameId = 0;
  let lastTime = 0;
  let elapsed = 0;
  let waveCycles = 0;
  let accumulator = 0;
  const fixedStep = 1 / 60;
  const maxStepsPerFrame = kind === 'ripple' ? 16 : 8;
  let pistonX = 105;
  let playing = false;
  let pixelWidth = 0;
  let pixelHeight = 0;
  let spawnTimer = 0;
  let spawned = 0;
  let settledAt = null;
  let addedLayers = 0;
  let periodicWrapCount = 0;
  let fallbackBodyOverflow = '';
  let focusBeforeFullscreen = null;
  const profileCount = 64;
  const profileHeights = [];
  let profileWidth = 0;
  let profileHeight = 0;
  let profileForcingKey = '';
  let profileForcingChangedAt = 0;
  let profileLastTransportCycle = null;
  let rippleView = 'model';
  const floorY = kind === 'ripple' ? 376 : 292;
  const environmentSelect = panel.querySelector('[data-sand-environment]');
  const seaControls = panel.querySelector('[data-sea-controls]');
  const seaWaveHeight = panel.querySelector('[data-sea-wave-height]');
  const seaDepth = panel.querySelector('[data-sea-depth]');
  const seaPeriod = panel.querySelector('[data-sea-period]');
  const materialSelect = panel.querySelector('[data-sand-material]');
  const materialFact = panel.querySelector('[data-sand-material-fact]');
  const grainSizeSelect = panel.querySelector('[data-grain-size]');
  const speedSelect = panel.querySelector('[data-sim-speed]');
  const amountInput = panel.querySelector('[data-sand-amount]');
  const amountOutput = panel.querySelector('[data-sand-amount-out]');
  const beatRow = beatButton?.parentElement;
  const beatCount = document.querySelector('#beat-count');
  const tempo = document.querySelector('#tempo');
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
    return materialSelect?.value || 'quartz';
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

  function isOpenSea() {
    return kind === 'ripple' && environmentSelect?.value === 'sea';
  }

  function activeWaveFrequency() {
    return isOpenSea()
      ? 1 / Number(seaPeriod.value)
      : Number(document.querySelector('#freq')?.value || 0.8);
  }

  function currentWavePhase() {
    return (waveCycles % 1) * Math.PI * 2;
  }

  function syncWaveControls() {
    const hidden = isOpenSea();
    for (const element of [beatRow, beatCount, tempo]) {
      if (!element) continue;
      element.hidden = hidden;
      element.style.display = hidden ? 'none' : '';
    }
  }

  function rippleBounds() {
    return {left: BEACH_LEFT, right: BEACH_RIGHT, width: BEACH_RIGHT - BEACH_LEFT};
  }

  function seaWaveNumber(frequency, depth) {
    const omega = 2 * Math.PI * frequency;
    let waveNumber = Math.max(1e-6, omega * omega / 9.81);
    for (let iteration = 0; iteration < 12; iteration++) {
      const kh = waveNumber * depth;
      const tanh = Math.tanh(kh);
      const sechSquared = 1 - tanh * tanh;
      const residual = 9.81 * waveNumber * tanh - omega * omega;
      const derivative = 9.81 * (tanh + kh * sechSquared);
      waveNumber = Math.max(1e-6, waveNumber - residual / derivative);
    }
    return waveNumber;
  }

  function seaOrbitalVelocityAmplitude(frequency) {
    const height = Number(seaWaveHeight.value);
    const depth = Number(seaDepth.value);
    const omega = 2 * Math.PI * frequency;
    const waveNumber = seaWaveNumber(frequency, depth);
    return height * omega * 0.5 / Math.sinh(waveNumber * depth);
  }

  function orbitalVelocity(body, phase, frequency) {
    if (!isOpenSea()) {
      const stroke = Number(document.querySelector('#hub')?.value || 30) / 1000;
      return Math.PI * frequency * stroke * Math.sin(localWavePhase(body.x, phase, frequency));
    }
    const waveNumber = seaWaveNumber(frequency, Number(seaDepth.value));
    const grainElevation = grainDiameterMm(body) / 2000;
    const localPhase = phase - waveNumber * ((body.x - BEACH_LEFT) / 100);
    return seaOrbitalVelocityAmplitude(frequency) * Math.cosh(waveNumber * grainElevation)
      * Math.cos(localPhase);
  }

  function waveFrictionFactor(body, frequency) {
    if (!isOpenSea()) return WAVE_FRICTION_FACTOR;
    const omega = 2 * Math.PI * frequency;
    const velocityAmplitude = seaOrbitalVelocityAmplitude(frequency);
    const excursion = velocityAmplitude / Math.max(omega, 1e-6);
    const roughness = Math.max(2.5 * grainDiameterMm(body) / 1000, 1e-5);
    const relativeExcursion = excursion / roughness;
    return relativeExcursion <= 1.57
      ? 0.3
      : Math.max(0.002, Math.exp(5.213 * relativeExcursion ** -0.194 - 5.977));
  }

  function waveShear(body, phase, frequency) {
    const velocity = orbitalVelocity(body, phase, frequency);
    const friction = waveFrictionFactor(body, frequency);
    const diameter = grainDiameterMm(body) / 1000;
    const stress = 0.5 * WATER_DENSITY * friction * velocity * velocity;
    const shields = stress
      / ((body.density - WATER_DENSITY) * 9.81 * diameter);
    const mobility = Math.max(0, Math.min(1, shields / criticalShields(body) - 1));
    const relativeVelocity = velocity - body.vx / 100;
    const reynolds = Math.abs(relativeVelocity) * diameter / KINEMATIC_VISCOSITY;
    const dragCoefficient = reynolds < 1000
      ? 24 / Math.max(reynolds, 0.01) * (1 + 0.15 * reynolds ** 0.687)
      : 0.44;
    const dragAcceleration = 0.75 * WATER_DENSITY / body.density
      * dragCoefficient * relativeVelocity * Math.abs(relativeVelocity) / diameter;
    return {velocity, shields, mobility, dragAcceleration};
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
    if (isOpenSea()) {
      return 100 - Math.min(20, Number(seaWaveHeight.value) * 16)
        * Math.cos(phase);
    }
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
    const relativeDensity = body.density / WATER_DENSITY - 1;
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
    if (name === 'shell') return {friction: 0.42, density: 2700, color: '#e7d5ad'};
    if (name === 'volcanic') return {friction: 0.56, density: 3000, color: '#514d4a'};
    if (name === 'round') return {friction: 0.2, density: 2650, color: '#bfa174'};
    if (name === 'angular') return {friction: 0.62, density: 2650, color: '#9f8461'};
    return {friction: 0.38, density: 2650, color: '#d2ad73'};
  }

  function addGrain(x, y, radius, color, layer = 0, grainType = grainSizeSelect.value) {
    const materialType = material();
    const properties = materialProperties(materialType);
    bodies.push({
      x, y, initialX: x, initialY: y, vx: 0, vy: 0, radius,
      color: color || properties.color, layer, grainType, materialType,
      density: properties.density, friction: properties.friction
    });
  }

  function updateMaterialFact() {
    const facts = {
      quartz: 'Quarzsand: Quarz ist hart und verwittert langsam. Entdeckst du helle, durchscheinende oder gemischte Körner?',
      shell: 'Muschel- und Kalksand kann aus Schalenresten bestehen. Kalk reagiert auf Säure. Welche Formen erkennst du in dieser Sandsorte?',
      volcanic: 'Vulkansand kann dunkle Basalt- und Mineralbruchstücke enthalten. Vergleiche: Bewegen sie sich bei gleicher Welle so leicht wie Quarzsand?',
      round: 'Rundkies wird durch Stöße und Reibung beim Transport abgerundet. Rollen runde Körner leichter als kantige?',
      angular: 'Kantkies hat Ecken, die sich verhaken können. Was passiert mit der Bewegung, wenn die Körner kantig statt rund sind?'
    };
    materialFact.textContent = `Lernimpuls: ${facts[material()]}`;
  }

  function setRippleView(view) {
    rippleView = view;
    for (const button of panel.querySelectorAll('button[data-ripple-view]')) {
      button.setAttribute('aria-pressed', String(button.dataset.rippleView === view));
    }
    rippleViewDescription.textContent = view === 'model'
      ? 'Rippelmodell: schematische Sandoberfläche mit zur Anschauung übertragenen Körnern.'
      : 'Körneransicht: getrennt berechnete Körner und Sandschichten; sie bilden nicht das Rippelmodell ab.';
    canvas.setAttribute('aria-label', view === 'model'
      ? 'Schematisches Rippelmodell im Wasser mit zur Anschauung dargestellten Sandkörnern'
      : 'Zweidimensionale Körnersimulation für die Sandrippel');
    canvas.dataset.rippleView = view;
  }

  function rippleGrainTravel() {
    let maximum = 0;
    for (const body of bodies) {
      if (body.layer > 1) continue;
      let dx = body.x - body.initialX;
      if (isOpenSea()) {
        const width = BEACH_RIGHT - BEACH_LEFT;
        if (dx > width / 2) dx -= width;
        else if (dx < -width / 2) dx += width;
      }
      maximum = Math.max(maximum, Math.hypot(dx, body.y - body.initialY));
    }
    return maximum;
  }

  function seedBed() {
    bodies.length = 0;
    addedLayers = 0;
    accumulator = 0;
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
      const rows = Math.min(12, Math.floor(72 / spacing));
      const columnSpacing = 536 / columns;
      const bedColor = material() === 'quartz' ? null : materialProperties().color;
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
            bedColor || (row >= rows - 2 ? '#d9b47c' : '#c79e69'),
            rows - row - 1
          );
        }
      }
    }
    canvas.dataset.seedVoidRatio = maxNearestVoidRatio().toFixed(3);
    if (kind === 'ripple') resetRippleProfile();
  }

  function resetRippleProfile() {
    let profileSeed = 731;
    profileHeights.length = 0;
    for (let index = 0; index < profileCount; index++) {
      profileSeed = profileSeed * 16807 % 2147483647;
      profileHeights.push((profileSeed / 2147483647 - 0.5) * 0.8);
    }
    const mean = profileHeights.reduce((sum, height) => sum + height, 0) / profileCount;
    for (let index = 0; index < profileCount; index++) profileHeights[index] -= mean;
    profileForcingKey = '';
    profileForcingChangedAt = waveCycles;
    profileLastTransportCycle = null;
  }

  function updateProfileForcing() {
    const key = [
      environmentSelect.value, activeWaveFrequency(),
      document.querySelector('#hub')?.value,
      seaWaveHeight.value, seaDepth.value
    ].join('|');
    if (key !== profileForcingKey) {
      profileForcingKey = key;
      profileForcingChangedAt = waveCycles;
      profileLastTransportCycle = null;
    }
  }

  function stepRippleProfile(dt, phase, frequency) {
    if (!profileContext) return;
    const {left, width} = rippleBounds();
    const surfaceGrains = Array(profileCount).fill(null);
    for (const body of bodies) {
      const index = Math.max(0, Math.min(profileCount - 1,
        Math.floor((body.x - left) / width * profileCount)));
      const current = surfaceGrains[index];
      if (!current || body.y - body.radius < current.y - current.radius) surfaceGrains[index] = body;
    }
    const mobility = surfaceGrains.map((body, index) => {
      if (!body) {
        let nearest = 1;
        while (nearest < profileCount && !surfaceGrains[index - nearest] && !surfaceGrains[index + nearest]) nearest++;
        body = surfaceGrains[index - nearest] || surfaceGrains[index + nearest];
      }
      if (!body) return 0;
      const sample = {...body, x: left + (index + 0.5) * width / profileCount};
      return isWet(sample, phase) ? waveShear(sample, phase, frequency).mobility : 0;
    });
    if (mobility.some(value => value > 0)) profileLastTransportCycle = waveCycles;

    // Conservative illustrative bed evolution: destabilization, smoothing and nonlinear saturation.
    for (let substep = 0; substep < 4; substep++) {
      const at = index => isOpenSea()
        ? profileHeights[(index + profileCount) % profileCount]
        : profileHeights[Math.max(0, Math.min(profileCount - 1, index))];
      const laplacian = profileHeights.map((height, index) => at(index - 1) - 2 * height + at(index + 1));
      const changes = Array(profileCount).fill(0);
      const faces = isOpenSea() ? profileCount : profileCount - 1;
      for (let index = 0; index < faces; index++) {
        const next = (index + 1) % profileCount;
        const a = profileHeights[index];
        const b = profileHeights[next];
        const flux = Math.min(mobility[index], mobility[next]) * (
          12 * (b - a) + 20 * (laplacian[next] - laplacian[index]) - 0.12 * (b ** 3 - a ** 3)
        );
        const transfer = flux * dt / 4;
        changes[index] -= transfer;
        changes[next] += transfer;
      }
      for (let index = 0; index < profileCount; index++) profileHeights[index] += changes[index];
    }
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
    const color = materialProperties().color;
    for (let index = 0; index < columns; index++) {
      addGrain(left + radius + rowOffset + offset + index * spacing, startY, radius, color,
        kind === 'ripple' ? 0 : layer, grainSizeSelect.value);
    }
    addedLayers++;
    if (kind === 'ripple') profileForcingKey = '';
    if (!playing) accumulator = 0;
    playing = true;
    settledAt = null;
    if (kind === 'ripple') {
      if (isOpenSea()) {
        playing = true;
      } else if (!beatButton?.textContent.includes('stoppen') && beatButton) {
        beatButton.click();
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
    context.setTransform(width / 720, 0, 0, height / canvasHeight, 0, 0);
  }

  function resolveWalls(dt) {
    const left = kind === 'slope' ? 80 : kind === 'ripple' ? 56 : 40;
    const right = kind === 'slope' ? 640 : kind === 'ripple' ? 664 : 680;
    for (const body of bodies) {
      if (isOpenSea()) {
        const width = right - left;
        if (body.x < left) {
          body.x += width;
          periodicWrapCount++;
        } else if (body.x >= right) {
          body.x -= width;
          periodicWrapCount++;
        }
      } else {
        if (body.x - body.radius < left) {
          body.x = left + body.radius;
          body.vx = Math.max(0, body.vx) * 0.12;
        }
        if (body.x + body.radius > right) {
          body.x = right - body.radius;
          body.vx = Math.min(0, body.vx) * 0.12;
        }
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
      if (!isOpenSea()) {
        if (body.x - body.radius < left) {
          body.x = left + body.radius;
          body.vx = Math.max(0, body.vx) * 0.12;
        } else if (body.x + body.radius > right) {
          body.x = right - body.radius;
          body.vx = Math.min(0, body.vx) * 0.12;
        }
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
        const wavePhase = currentWavePhase();
        const effectiveGravity = 980 * (isWet(body, wavePhase)
          ? 1 - WATER_DENSITY / body.density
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
      if (!isOpenSea()) {
        body.x = Math.max(left + body.radius, Math.min(right - body.radius, body.x));
      } else {
        body.x = left + ((body.x - left) % (right - left) + (right - left)) % (right - left);
      }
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

  function resolveContacts(dt) {
    const cellSize = 12;
    const grid = new Map();
    const {left, right} = rippleBounds();
    const periodicColumns = Math.ceil((right - left) / cellSize);
    const cellXFor = x => isOpenSea()
      ? Math.floor((x - left) / cellSize) % periodicColumns
      : Math.floor(x / cellSize);
    for (let i = 0; i < bodies.length; i++) {
      const body = bodies[i];
      const cellX = cellXFor(body.x);
      const cellY = Math.floor(body.y / cellSize);
      const key = `${cellX},${cellY}`;
      let bucket = grid.get(key);
      if (!bucket) grid.set(key, bucket = []);
      bucket.push(i);
    }

    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      const cellX = cellXFor(a.x);
      const cellY = Math.floor(a.y / cellSize);
      for (let gy = cellY - 1; gy <= cellY + 1; gy++) {
        for (let gx = cellX - 1; gx <= cellX + 1; gx++) {
          const neighborX = isOpenSea() ? (gx + periodicColumns) % periodicColumns : gx;
          const bucket = grid.get(`${neighborX},${gy}`);
          if (!bucket) continue;
          for (const j of bucket) {
            if (j <= i) continue;
            const b = bodies[j];
            let dx = b.x - a.x;
            if (isOpenSea()) {
              const width = right - left;
              if (dx > width / 2) dx -= width;
              else if (dx < -width / 2) dx += width;
            }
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
            let normalImpulse = 0;
            if (normalSpeed < 0) {
              normalImpulse = -(1 + 0.08) * normalSpeed / inverseMass;
              a.vx -= normalImpulse * nx / massA;
              a.vy -= normalImpulse * ny / massA;
              b.vx += normalImpulse * nx / massB;
              b.vy += normalImpulse * ny / massB;
            }
            const correction = Math.max(0, minimum - distance - 0.01) * 0.8 / inverseMass;
            a.x -= nx * correction / massA;
            a.y -= ny * correction / massA;
            b.x += nx * correction / massB;
            b.y += ny * correction / massB;

            const tangentSpeed = relativeX * -ny + relativeY * nx;
            const friction = (a.friction + b.friction) / 2;
            const supportedMass = ny < 0 ? massB : massA;
            const supportImpulse = supportedMass * 980 * Math.abs(ny) * dt;
            const frictionLimit = friction * (normalImpulse + supportImpulse);
            const tangentImpulse = Math.max(
              -frictionLimit,
              Math.min(frictionLimit, -tangentSpeed / inverseMass)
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

  function physicsStep(dt) {
    const gravity = kind === 'ripple' ? 900 : 980;
    const flowFrequency = activeWaveFrequency();
    const phase = currentWavePhase();
    for (const body of bodies) {
      const wavePhase = phase;
      const wet = kind === 'ripple' && isWet(body, wavePhase);
      const effectiveGravity = gravity * (wet ? 1 - WATER_DENSITY / body.density : 1);
      body.vy += effectiveGravity * dt;
      if (kind === 'ripple' && body.layer <= 1) {
        const {mobility, dragAcceleration} = waveShear(body, phase, flowFrequency);
        const wetFactor = wet ? 1 : 0;
        const acceleration = mobility > 0
          ? Math.max(-10, Math.min(10, dragAcceleration))
          : 0;
        body.vx += acceleration * 100 * wetFactor * dt;
      }
      body.vx *= 0.999;
      body.vy *= 0.999;
      body.x += body.vx * dt;
      body.y += body.vy * dt;
    }
    for (let pass = 0; pass < 3; pass++) {
      resolveWalls(dt / 4);
      resolveContacts(dt / 4);
    }
    resolveWalls(dt / 4);
  }

  function rippleTransport(phase) {
    const topGrains = bodies.filter(body => body.layer <= 1);
    if (!topGrains.length) return {shields: 0, mobility: 0};
    const frequency = activeWaveFrequency();
    let shieldsTotal = 0;
    let mobilityTotal = 0;
    for (const body of topGrains) {
      const {shields, mobility} = waveShear(body, phase, frequency);
      const wet = isWet(body, phase) ? 1 : 0;
      shieldsTotal += shields;
      mobilityTotal += mobility * wet;
    }
    return {
      shields: shieldsTotal / topGrains.length,
      mobility: mobilityTotal / topGrains.length
    };
  }

  function rippleY(body) {
    return Math.max(48 + body.radius, Math.min(floorHeightAt(body.x) - body.radius, body.y));
  }

  function background() {
    context.fillStyle = '#e8eee7';
    context.fillRect(0, 0, 720, canvasHeight);
  }

  function drawGrain(targetContext, body, x, y, radius, illustrative) {
    targetContext.beginPath();
    targetContext.arc(x, y, radius, 0, Math.PI * 2);
    targetContext.fillStyle = body.color;
    targetContext.fill();
    targetContext.strokeStyle = illustrative ? '#715339cc' : '#755e4380';
    targetContext.lineWidth = illustrative ? 1.1 : 0.8;
    targetContext.stroke();
    targetContext.beginPath();
    targetContext.arc(x - radius * 0.28, y - radius * 0.3, Math.max(0.7, radius * 0.2), 0, Math.PI * 2);
    targetContext.fillStyle = '#fff8e4a0';
    targetContext.fill();
  }

  function drawBodies(targetContext = context, positionFor = null) {
    for (const body of bodies) {
      const positions = [body.x];
      if (isOpenSea()) {
        const {left, right, width} = rippleBounds();
        if (body.x - left < body.radius) positions.push(body.x + width);
        if (right - body.x < body.radius) positions.push(body.x - width);
      }
      for (const x of positions) {
        const [drawX, drawY] = positionFor
          ? positionFor(body, x)
          : [x, kind === 'ripple' ? rippleY(body) : body.y];
        drawGrain(targetContext, body, drawX, drawY, body.radius, Boolean(positionFor));
      }
    }
  }

  function interpolateSurface(surface, x) {
    const position = Math.max(0, Math.min(surface.length - 1,
      (x - surface[0][0]) / (surface[1][0] - surface[0][0])));
    const index = Math.floor(position);
    const next = Math.min(index + 1, surface.length - 1);
    return surface[index][1] + (surface[next][1] - surface[index][1]) * (position - index);
  }

  function projectedGrainY(body, sourceSurface, targetTop, targetFloor, radius = body.radius) {
    const sourceTop = interpolateSurface(sourceSurface, body.x);
    const sourceFloor = floorHeightAt(body.x);
    const depthFraction = Math.max(0, Math.min(1,
      (rippleY(body) - sourceTop) / Math.max(1, sourceFloor - sourceTop)));
    const y = targetTop + depthFraction * (targetFloor - targetTop);
    return Math.max(targetTop + radius, Math.min(targetFloor - radius, y));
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

  function drawRippleModelBed() {
    const thickness = Math.min(86, 50 + addedLayers * 5);
    const surface = profileHeights.map((height, index) => {
      const x = 58 + index * 604 / (profileCount - 1);
      return [x, Math.min(floorHeightAt(x) - 2, floorHeightAt(x) - thickness - height * 1.5)];
    });
    fillGranularSurface(surface, '#d2ad73');
    context.save();
    context.beginPath();
    surface.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
    context.lineTo(surface[surface.length - 1][0], floorHeightAt(surface[surface.length - 1][0]));
    context.lineTo(surface[0][0], floorHeightAt(surface[0][0]));
    context.closePath();
    context.clip();
    const sourceSurface = rippleSurface();
    drawBodies(context, (body, x) => [
      x,
      projectedGrainY(body, sourceSurface, interpolateSurface(surface, x), floorHeightAt(x))
    ]);
    context.restore();
    context.strokeStyle = '#8e7049';
    context.lineWidth = 2;
    context.beginPath();
    surface.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
    context.stroke();
  }

  function drawRipple() {
    background();
    const frequency = activeWaveFrequency();
    const phase = currentWavePhase();
    const waterLevel = waterLevelAt(phase);
    let shoreX = BEACH_LEFT;
    if (isOpenSea()) {
      const waveNumber = seaWaveNumber(frequency, Number(seaDepth.value));
      const amplitude = Math.min(20, Number(seaWaveHeight.value) * 16);
      context.fillStyle = '#b9dce2';
      context.beginPath();
      for (let x = BEACH_LEFT; x <= BEACH_RIGHT; x += 4) {
        const localPhase = phase - waveNumber * ((x - BEACH_LEFT) / 100);
        const y = 100 - amplitude * Math.cos(localPhase);
        if (x === BEACH_LEFT) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.lineTo(BEACH_RIGHT, floorY);
      context.lineTo(BEACH_LEFT, floorY);
      context.closePath();
      context.fill();
    } else if (isBeach()) {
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
      context.fillRect(52, 68, 616, floorY - 68);
    }
    context.strokeStyle = '#6d9298';
    context.lineWidth = 5;
    context.beginPath();
    if (isBeach() || isOpenSea()) {
      context.moveTo(BEACH_LEFT, floorHeightAt(BEACH_LEFT));
      context.lineTo(BEACH_RIGHT, floorHeightAt(BEACH_RIGHT));
    } else {
      context.moveTo(54, 48);
      context.lineTo(54, floorY);
      context.lineTo(666, floorY);
      context.lineTo(666, 48);
    }
    context.stroke();

    context.strokeStyle = '#fffefa99';
    context.lineWidth = 2;
    for (let line = 0; line < 4; line++) {
      context.beginPath();
      let started = false;
      const waveNumber = isOpenSea() ? seaWaveNumber(frequency, Number(seaDepth.value)) : 0;
      const amplitude = isOpenSea() ? Math.min(20, Number(seaWaveHeight.value) * 16) : 5;
      for (let x = 60; x <= 660; x += 5) {
        if (isBeach() && x < shoreX) continue;
        const wavePhase = isOpenSea()
          ? phase - waveNumber * ((x - BEACH_LEFT) / 100)
          : localWavePhase(x, phase, frequency);
        const y = (isOpenSea() ? 100 - amplitude : isBeach() ? waterLevel - 22 : 103)
          + line * 27 + Math.sin(wavePhase) * (playing ? amplitude * 0.35 : 0);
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
      isOpenSea()
        ? `Offenes Meer · H ${Number(seaWaveHeight.value).toFixed(1)} m · Tiefe ${seaDepth.value} m · T ${(1 / frequency).toFixed(1)} s`
        : `${isBeach() ? 'Flacher Strand' : 'Wasserbecken'} · Bewegung ${hub} mm · ${frequency.toFixed(1)} Hz`,
      52, 28
    );
    context.save();
    context.beginPath();
    context.rect(57, 50, 606, floorY - 52);
    context.clip();
    if (rippleView === 'model') {
      drawRippleModelBed();
    } else {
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
    }
    context.restore();
  }

  function drawRippleProfile() {
    if (!profileContext || !profileCanvas) return;
    const bounds = profileCanvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(bounds.width * ratio));
    const height = Math.max(1, Math.round(bounds.height * ratio));
    if (width !== profileWidth || height !== profileHeight) {
      profileWidth = profileCanvas.width = width;
      profileHeight = profileCanvas.height = height;
      profileContext.setTransform(width / 720, 0, 0, height / 200, 0, 0);
    }
    const ctx = profileContext;
    ctx.fillStyle = '#d9eff1';
    ctx.fillRect(0, 0, 720, 200);
    ctx.fillStyle = '#35616b';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Wasser', 20, 25);
    ctx.fillText('Sand · Körner und Höhe vergrößert', 20, 186);
    ctx.beginPath();
    const xAt = index => 16 + index * 688 / (profileCount - 1);
    const yAt = height => 110 - height * 2.5;
    profileHeights.forEach((value, index) => {
      if (index === 0) ctx.moveTo(xAt(index), yAt(value));
      else ctx.lineTo(xAt(index), yAt(value));
    });
    ctx.lineTo(704, 164);
    ctx.lineTo(16, 164);
    ctx.closePath();
    ctx.fillStyle = '#d4ac70';
    ctx.fill();
    ctx.strokeStyle = '#87673e';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    const sourceSurface = rippleSurface();
    const modelSurface = profileHeights.map((value, index) => [
      58 + index * 604 / (profileCount - 1), yAt(value)
    ]);
    const magnifiedGrains = new Map();
    for (const body of bodies) {
      const x = 16 + (body.x - 58) * 688 / 604;
      const radius = body.radius * 2.2;
      const y = projectedGrainY(body, sourceSurface, interpolateSurface(modelSurface, body.x), 164, radius);
      const key = `${Math.floor(x / 14)},${Math.floor(y / 14)}`;
      const current = magnifiedGrains.get(key);
      if (!current || body.radius > current.body.radius) magnifiedGrains.set(key, {body, x, y, radius});
    }
    for (const grain of magnifiedGrains.values()) {
      drawGrain(ctx, grain.body, grain.x, grain.y, grain.radius, true);
    }
    ctx.restore();
    const relief = Math.max(...profileHeights) - Math.min(...profileHeights);
    let peaks = 0;
    for (let index = 1; index < profileCount - 1; index++) {
      if (profileHeights[index] > 2 && profileHeights[index] > profileHeights[index - 1]
        && profileHeights[index] > profileHeights[index + 1]) peaks++;
    }
    profileCanvas.dataset.relief = relief.toFixed(3);
    profileCanvas.dataset.peaks = String(peaks);
    profileCanvas.dataset.mass = profileHeights.reduce((sum, height) => sum + height, 0).toFixed(6);
    profileStatus.textContent = peaks
      ? `Modelloberfläche: ${peaks} ${peaks === 1 ? 'Kamm' : 'Kämme'} erkennbar.`
      : 'Modelloberfläche: noch keine deutlichen Kämme.';
    let guidance;
    if (!playing) {
      guidance = waveCycles === 0
        ? 'Starte die Wellen. Mit feinem Quarzsand, 40 mm Hub und 1,0 Hz kann das Rippelmodell wachsen.'
        : 'Wellen pausiert. Setze sie fort, um das Rippelmodell weiterzuentwickeln.';
    } else if (profileLastTransportCycle !== null && waveCycles - profileLastTransportCycle <= 1) {
      guidance = peaks >= 3
        ? `Rippelmodell: ${peaks} Kämme sichtbar.`
        : 'Die Welle bewegt Sand im Rippelmodell. Beobachte mehrere Wellenzyklen.';
    } else if (waveCycles - profileForcingChangedAt < 1) {
      guidance = 'Die Welle wird geprüft. Beobachte mindestens einen Wellenzyklus.';
    } else {
      guidance = isOpenSea()
        ? 'Die Welle bewegt hier keinen Sand. Probiere eine höhere Welle oder geringere Wassertiefe.'
        : 'Die Welle bewegt hier keinen Sand. Erhöhe Hub oder Frequenz und beobachte erneut.';
    }
    if (rippleGuidance.textContent !== guidance) rippleGuidance.textContent = guidance;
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
    const values = smooth.map((height, index) =>
      Math.max(50, Math.min(floorHeightAt(82 + index * 12) - 2, height))
    );
    const bedThickness = smooth.map((height, index) => floorHeightAt(82 + index * 12) - height);
    const grainRelief = Math.max(...bedThickness) - Math.min(...bedThickness);
    return Object.assign(values.map((y, index) => [82 + index * 12, y]), {
      relief: grainRelief, grainRelief, values
    });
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
      const frequency = activeWaveFrequency();
      const relief = rippleSurface().grainRelief;
      const transport = rippleTransport(currentWavePhase());
      if (playing) {
        const grainTravel = rippleGrainTravel();
        const activity = transport.mobility === 0
          ? `Momentan unter der geschätzten Transportgrenze · Shields ${transport.shields.toFixed(3)} · ${Math.floor(waveCycles)} Zyklen · ${speedSelect.value}×.`
          : grainTravel > 1
          ? `Korntransport · Bewegung bis ${grainTravel.toFixed(1)} px · Bettrelief ${relief.toFixed(1)} px · ${Math.floor(waveCycles)} Zyklen · ${speedSelect.value}×.`
          : `Korntransport setzt ein · etwa ${Math.floor(waveCycles)} Zyklen · ${speedSelect.value}×.`;
        status.textContent = `${isOpenSea() ? 'Offenes Meer · ' : ''}${activity}`;
      } else {
        status.textContent = isOpenSea()
          ? `Offenes Meer · Wellenlänge etwa ${(2 * Math.PI / seaWaveNumber(frequency, Number(seaDepth.value))).toFixed(1)} m · ${Math.floor(waveCycles)} simulierte Zyklen.`
          : `${isBeach() ? 'Strand' : 'Becken'} steht still · ${Math.floor(waveCycles)} simulierte Zyklen.`;
      }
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
    if (kind === 'ripple') updateProfileForcing();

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
          const frequency = activeWaveFrequency();
          waveCycles += frequency * fixedStep;
          physicsStep(fixedStep);
          stepRippleProfile(fixedStep, currentWavePhase(), frequency);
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
    else if (kind === 'ripple') {
      drawRipple();
      drawRippleProfile();
    }
    else drawSlope();
    canvas.dataset.currentGrain = grainSizeSelect.value;
    canvas.dataset.grainCount = String(bodies.length);
    canvas.dataset.simulationSpeed = speedSelect.value;
    canvas.dataset.simulationTime = elapsed.toFixed(2);
    for (const grainType of ['fine', 'medium', 'coarse']) {
      const suffix = grainType[0].toUpperCase() + grainType.slice(1);
      canvas.dataset[`grainCount${suffix}`] = String(bodies.filter(body => body.grainType === grainType).length);
    }
    for (const materialType of ['quartz', 'shell', 'volcanic', 'round', 'angular']) {
      const suffix = materialType[0].toUpperCase() + materialType.slice(1);
      canvas.dataset[`materialCount${suffix}`] = String(
        bodies.filter(body => body.materialType === materialType).length
      );
    }
    if (kind === 'fold') canvas.dataset.foldRelief = foldRelief().toFixed(1);
    else if (kind === 'ripple') {
      const rippleBed = rippleSurface();
      canvas.dataset.rippleRelief = rippleBed.grainRelief.toFixed(1);
      canvas.dataset.rippleGrainRelief = rippleBed.grainRelief.toFixed(1);
      canvas.dataset.rippleGrainTravel = rippleGrainTravel().toFixed(2);
      canvas.dataset.rippleCycles = String(Math.floor(waveCycles));
      canvas.dataset.rippleEnvironment = environmentSelect.value;
      canvas.dataset.rippleBoundary = isOpenSea() ? 'periodic' : 'closed';
      canvas.dataset.rippleWrapCount = String(periodicWrapCount);
      canvas.dataset.rippleWaveLength = isOpenSea()
        ? (2 * Math.PI / seaWaveNumber(
          activeWaveFrequency(), Number(seaDepth.value)
        )).toFixed(3)
        : '';
      canvas.dataset.rippleOrbitalSpeed = isOpenSea()
        ? seaOrbitalVelocityAmplitude(activeWaveFrequency()).toFixed(4)
        : '';
      const waveTransport = rippleTransport(currentWavePhase());
      canvas.dataset.rippleShields = waveTransport.shields.toFixed(4);
      canvas.dataset.rippleMobility = waveTransport.mobility.toFixed(4);
      canvas.dataset.rippleBounds = bodies.every(body =>
        (isOpenSea()
          ? body.x >= 56 && body.x < 664
          : body.x - body.radius >= 56 && body.x + body.radius <= 664) &&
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

  updateMaterialFact();
  materialSelect.addEventListener('change', updateMaterialFact);
  if (kind === 'ripple') {
    for (const button of panel.querySelectorAll('button[data-ripple-view]')) {
      button.addEventListener('click', () => setRippleView(button.dataset.rippleView));
    }
    if (!profileContext) panel.querySelector('button[data-ripple-view="model"]').disabled = true;
    setRippleView(profileContext ? 'model' : 'grains');
  }
  if (kind !== 'slope') seedBed();
  if (seaControls) seaControls.style.display = isOpenSea() ? 'flex' : 'none';
  syncWaveControls();
  environmentSelect?.addEventListener('change', () => {
    if (beatButton?.textContent === 'Taktgeber stoppen') beatButton.click();
    seaControls.hidden = !isOpenSea();
    seaControls.style.display = isOpenSea() ? 'flex' : 'none';
    playing = false;
    elapsed = 0;
    waveCycles = 0;
    accumulator = 0;
    periodicWrapCount = 0;
    syncWaveControls();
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
      if (isOpenSea()) {
        playing = !playing;
        accumulator = 0;
      } else if (beatButton) beatButton.click();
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
    waveCycles = 0;
    accumulator = 0;
    periodicWrapCount = 0;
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
