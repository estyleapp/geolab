'use strict';

function stlViewer(files) {
  return `<div class="stl-viewer">
    <label for="stl-file">3D-Druckteil auswählen</label>
    <select id="stl-file">${files.map(file => `<option value="${file}">${file}</option>`).join('')}</select>
    <canvas class="stl-canvas" width="600" height="360" aria-label="Interaktive 3D-Vorschau des ausgewählten Druckteils"></canvas>
    <p class="muted">Zum Drehen ziehen oder die Pfeiltasten verwenden.</p>
    <div class="row"><button type="button" class="ghost" data-rotate="-1" aria-label="Nach links drehen">←</button>
    <button type="button" class="ghost" data-rotate="1" aria-label="Nach rechts drehen">→</button>
    <button type="button" class="ghost" data-zoom="1" aria-label="Vergrößern">＋</button>
    <button type="button" class="ghost" data-zoom="-1" aria-label="Verkleinern">−</button></div>
    <p class="stl-status" role="status">3D-Modell wird geladen …</p>
  </div>`;
}

function initStlViewer(root) {
  const canvas = root.querySelector('canvas');
  const status = root.querySelector('.stl-status');
  const select = root.querySelector('select');
  const gl = canvas.getContext('webgl', {antialias: true});
  if (!gl) {
    status.textContent = '3D-Vorschau nicht verfügbar. Die STL-Dateien können weiterhin heruntergeladen werden.';
    return;
  }

  function shader(type, source) {
    const result = gl.createShader(type);
    gl.shaderSource(result, source);
    gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(result));
    }
    return result;
  }
  try {
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, `
      attribute vec3 position;
      attribute vec3 normal;
      uniform float yaw, pitch, scale;
      varying float light;
      vec3 rotate(vec3 p) {
        float c = cos(yaw), s = sin(yaw);
        vec3 z = vec3(c*p.x-s*p.y, s*p.x+c*p.y, p.z);
        c = cos(pitch); s = sin(pitch);
        return vec3(z.x, c*z.y-s*z.z, s*z.y+c*z.z);
      }
      void main() {
        vec3 p = rotate(position);
        gl_Position = vec4(p.x * scale * 0.6, p.z * scale, -p.y * 0.35, 1.0);
        vec3 n = normalize(rotate(normal));
        light = 0.4 + 0.6 * abs(dot(n, normalize(vec3(-0.4, -0.6, 0.7))));
      }`));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying float light;
      void main() { gl_FragColor = vec4(vec3(0.20, 0.52, 0.42) * light, 1.0); }`));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0.91, 0.94, 0.91, 1);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [name, offset] of [['position', 0], ['normal', 12]]) {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, offset);
    }
    const uniforms = Object.fromEntries(['yaw', 'pitch', 'scale'].map(name => [name, gl.getUniformLocation(program, name)]));
    let yaw = -0.65, pitch = 0.8, scale = 1.15, count = 0, request = 0;

    function draw() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(uniforms.yaw, yaw);
      gl.uniform1f(uniforms.pitch, pitch);
      gl.uniform1f(uniforms.scale, scale);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }

    async function load() {
      const current = ++request;
      status.textContent = '3D-Modell wird geladen …';
      count = 0;
      delete canvas.dataset.loaded;
      draw();
      try {
        const response = await fetch('modelle/STL/' + encodeURIComponent(select.value));
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const text = await response.text();
        const number = '([-+\\d.eE]+)';
        const facets = [...text.matchAll(new RegExp(
          `facet\\s+normal\\s+${number}\\s+${number}\\s+${number}\\s+outer\\s+loop\\s+` +
          `vertex\\s+${number}\\s+${number}\\s+${number}\\s+` +
          `vertex\\s+${number}\\s+${number}\\s+${number}\\s+` +
          `vertex\\s+${number}\\s+${number}\\s+${number}`, 'g'))];
        if (!facets.length) throw new Error('Ungültige oder nicht unterstützte STL-Datei');
        const values = facets.map(match => match.slice(1).map(Number));
        if (values.some(facet => facet.some(value => !Number.isFinite(value)))) throw new Error('Ungültige Koordinaten');
        const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
        for (const facet of values) for (let i = 3; i < 12; i++) {
          const axis = (i - 3) % 3;
          min[axis] = Math.min(min[axis], facet[i]);
          max[axis] = Math.max(max[axis], facet[i]);
        }
        const size = Math.max(...max.map((value, i) => value - min[i]));
        if (!size) throw new Error('Leeres Modell');
        const data = [];
        for (const facet of values) for (let i = 3; i < 12; i += 3) {
          for (let axis = 0; axis < 3; axis++) data.push((facet[i + axis] - (min[axis] + max[axis]) / 2) / size);
          data.push(...facet.slice(0, 3));
        }
        if (current !== request || !root.isConnected) return;
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
        count = data.length / 6;
        draw();
        status.textContent = `3D-Vorschau: ${select.value}`;
        canvas.dataset.loaded = select.value;
      } catch (error) {
        if (current !== request || !root.isConnected) return;
        count = 0;
        delete canvas.dataset.loaded;
        draw();
        console.error('3D-Modell konnte nicht geladen werden:', error);
        status.textContent = 'Das 3D-Modell konnte nicht geladen werden. Der Download bleibt verfügbar.';
      }
    }
    select.addEventListener('change', load);
    root.querySelectorAll('[data-rotate]').forEach(button => button.addEventListener('click', () => {
      yaw += Number(button.dataset.rotate) * 0.25;
      draw();
    }));
    root.querySelectorAll('[data-zoom]').forEach(button => button.addEventListener('click', () => {
      scale = Math.max(0.5, Math.min(2, scale * (button.dataset.zoom === '1' ? 1.2 : 1 / 1.2)));
      draw();
    }));
    let pointer = null;
    canvas.addEventListener('pointerdown', event => {
      pointer = [event.clientX, event.clientY];
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      if (!pointer) return;
      yaw += (event.clientX - pointer[0]) * 0.01;
      pitch = Math.max(-1.5, Math.min(1.5, pitch + (event.clientY - pointer[1]) * 0.01));
      pointer = [event.clientX, event.clientY];
      draw();
    });
    canvas.addEventListener('pointerup', () => { pointer = null; });
    canvas.addEventListener('pointercancel', () => { pointer = null; });
    canvas.tabIndex = 0;
    canvas.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'ArrowLeft') yaw -= 0.2;
      if (event.key === 'ArrowRight') yaw += 0.2;
      if (event.key === 'ArrowUp') pitch = Math.max(-1.5, pitch - 0.2);
      if (event.key === 'ArrowDown') pitch = Math.min(1.5, pitch + 0.2);
      draw();
    });
    load();
  } catch (error) {
    console.error('3D-Vorschau konnte nicht gestartet werden:', error);
    status.textContent = '3D-Vorschau nicht verfügbar. Die STL-Dateien können weiterhin heruntergeladen werden.';
  }
}
