/* Shows STEPS with the parts in MODEL. A step has title, text, view (where you look from) and add (what flies in), and may have:
   only: parts on the screen (default: all so far). one: show actuator 1 only. small: a fastener.
   n: how many to write, when it is not the number of parts; 0 writes none. aim: where the label points. drop: groups that go away.
   room: above 1 looks from further away. legend: extra colours below the text. together: several parts that move as one, this far. far: start further out than usual. */
const $ = id => document.getElementById(id);
const guide = $('guide');
let W = 1, H = 1; // size of the guide: the window without the site header
let shift = 0; // how far the picture sits above the middle, to be between the title and the text
const column = () => Math.min(W, 768); // the text and labels keep to the site's column

const still = new URLSearchParams(location.search).has('still'); // for screenshots: pulled apart, no buttons
const SOFT = ['open_cord', 'tied_cord', 'ball', 'tube']; // drawn without edges
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.classList.toggle('still', still);
document.body.classList.toggle('bare', location.search.includes('bare'));

const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: still});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
$('view').append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 1, 5000);
camera.up.set(0, 0, 1);
const orbit = new THREE.OrbitControls(camera, renderer.domElement);
orbit.enablePan = false; // the model turns and zooms, but stays in its place
const CLOSEST = 0.6, FURTHEST = 1.4; // zoom limits, 1 = the whole step fits
scene.add(new THREE.HemisphereLight(0xffffff, 0x8890a0, 0.8));
const lamp = new THREE.DirectionalLight(0xffffff, 0.45);
lamp.position.set(-40, 80, 60);
camera.add(lamp);
scene.add(camera);

const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0)).buffer;
const geometry = {}, edges = {};
for (const [name, mesh] of Object.entries(MODEL.meshes)) {
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bytes(mesh.p)), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(mesh.i)), 1));
  edges[name] = new THREE.EdgesGeometry(g, 28);
  g = g.toNonIndexed(); // flat faces, sharp corners
  g.computeVertexNormals();
  g.computeBoundingBox();
  geometry[name] = g;
}

const parts = MODEL.parts.map(p => {
  const matrix = new THREE.Matrix4().fromArray(p.M);
  const mesh = new THREE.Mesh(geometry[p.m], new THREE.MeshStandardMaterial({roughness: 0.6, side: 2, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1}));
  const line = new THREE.LineSegments(edges[p.m], new THREE.LineBasicMaterial({transparent: true}));
  mesh.matrixAutoUpdate = line.matrixAutoUpdate = false;
  scene.add(mesh, line);
  const centre = geometry[p.m].boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(matrix);
  return {group: p.g, soft: p.s || SOFT.includes(p.m), mesh, line, matrix, name: p.m, actuator: p.a, fly: new THREE.Vector3(...p.f), centre, colour: new THREE.Color(p.c || COLOURS[p.m]), from: null, now: new THREE.Vector3()};
});

// Printed text: a flat picture that moves with the first part of its group.
for (const d of typeof DECALS === 'undefined' ? [] : DECALS) {
  const lead = parts.find(p => p.group === d.group && (!d.number || p.actuator === d.number));
  const canvas = document.createElement('canvas'), scale = d.scale || 20;
  canvas.width = d.width * scale; canvas.height = d.height * scale;
  const pen = canvas.getContext('2d');
  pen.scale(scale, scale);
  pen.fillStyle = d.colour || '#fff';
  pen.textAlign = 'center'; pen.textBaseline = 'middle';
  for (const [words, x, y, size, turned] of d.text) {
    pen.save();
    pen.translate(d.width / 2 + x, d.height / 2 - y);
    if (turned) pen.rotate(-Math.PI / 2);
    pen.font = `700 ${size}px system-ui, sans-serif`;
    pen.fillText(words, 0, 0);
    pen.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const g = new THREE.PlaneGeometry(d.width, d.height);
  g.computeBoundingBox();
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({map: texture, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}));
  const matrix = new THREE.Matrix4().makeTranslation(...d.at);
  mesh.matrixAutoUpdate = false;
  const line = new THREE.Object3D();
  scene.add(mesh, line);
  parts.push({...lead, decal: true, soft: true, name: 'decal', mesh, line, matrix, centre: new THREE.Vector3(...d.at), now: new THREE.Vector3()});
}

let step = 0, started = 0, apart = false, inspected = null, groups = [], glide = null, background = new THREE.Color(0xffffff);
const inside = (part, s) => (!s.only || s.only.includes(part.group)) && (!s.one || part.actuator < 2);

function paint(part, isNew, plain) {
  if (part.decal) return;
  part.mesh.material.color.copy(part.colour);
  if (!isNew && !plain) part.mesh.material.color.lerp(background, 0.4);
  part.line.material.color.set(0x0a0a0a);
  part.line.material.opacity = isNew ? 0.8 : 0.25;
}

function look(shown, direction, instant, room = 1) {
  const box = new THREE.Box3();
  for (const part of shown) {
    const place = part.mesh.geometry.boundingBox.clone().applyMatrix4(part.matrix);
    box.union(place);
    if (part.from) box.union(place.translate(part.from.clone().multiplyScalar(still ? 1 : 0.8)));
  }
  const ball = box.getBoundingSphere(new THREE.Sphere());
  const top = $('top').offsetTop + $('top').offsetHeight, bottom = $('bottom').offsetTop;
  const fit = still ? Math.max(1, H / W * 1.1) : Math.max(0.74 * H / Math.max(80, bottom - top), H / column() * 1.1);
  const distance = ball.radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * fit * room;
  const to = ball.center.clone().addScaledVector(new THREE.Vector3(...direction).normalize(), distance);
  camera.near = Math.max(0.1, distance / 200);
  camera.updateProjectionMatrix();
  orbit.enabled = false; // until the camera has arrived, so nobody can stop it halfway
  orbit.minDistance = 0; orbit.maxDistance = Infinity;
  glide = {distance, from: camera.position.clone(), to, aim: orbit.target.clone(), centre: ball.center.clone(), start: performance.now(), instant, shift, shiftTo: still ? 0 : (H - top - bottom) / 2};
}

function go(index, instant) {
  if (index < 0 || index >= STEPS.length) return;
  step = index; started = performance.now(); inspected = null; apart = false; orbit.autoRotate = false;
  const s = STEPS[index];
  history.replaceState(null, '', '#step-' + (index + 1));
  $('number').textContent = index + 1;
  $('title').textContent = s.title;
  $('times').textContent = s.times ? 'make ' + s.times : '';
  $('text').innerHTML = s.text;
  $('back').disabled = !index; $('next').disabled = index === STEPS.length - 1;
  $('replay').disabled = $('apart').disabled = !s.add.length;
  $('parts').classList.remove('on'); $('apart').classList.remove('on');
  $('count').textContent = `${index + 1} / ${STEPS.length}`;

  const present = new Set();
  STEPS.slice(0, index + 1).forEach(q => {
    q.drop?.forEach(g => present.delete(g));
    q.add.forEach(a => a.g.forEach(g => present.add(g)));
  });
  groups = s.add.map(a => ({...a, parts: parts.filter(p => a.g.includes(p.group) && inside(p, s))}));
  const added = new Set(groups.flatMap(g => g.parts));
  const shown = parts.filter(p => present.has(p.group) && inside(p, s));
  for (const part of parts) {
    part.mesh.visible = part.line.visible = shown.includes(part);
    if (part.soft) part.line.visible = false;
    part.from = null; part.solo = false;
    paint(part, added.has(part), !s.add.length);
  }
  groups.forEach((group, order) => group.parts.forEach(part => {
    part.delay = order * 0.45;
    if (group.move) part.from = new THREE.Vector3(...group.move);
    else if (group.together > 1) {
      const lead = group.parts.find(p => p.group === group.g[0] && p.actuator === part.actuator);
      part.from = lead.fly.clone().setLength(group.together);
    } else if (group.together) part.from = parts.find(p => p.group === 'tube' && p.actuator === part.actuator).fly;
    else part.from = group.far ? part.fly.clone().setLength(group.far) : part.fly;
  }));
  $('chips').innerHTML = groups.map(g => `<span class="chip${g.small ? ' small' : ''}"><i style="background:#${g.parts[0].colour.getHexString()}"></i><b>${quantity(g)}</b>${g.name}</span>`).join('')
    + (s.legend || []).map(([colour, name]) => `<span class="chip"><i style="background:${colour}"></i>${name}</span>`).join('');
  look(shown, s.view, instant, still ? 1.08 : s.room || 1);
  chooseSides();
}

const count = group => group.n ?? group.parts.length;
const quantity = group => count(group) ? `${count(group)}× ` : '';

function inspect(name) {
  const [, title, file, quantity] = PARTS.find(p => p[0] === name), part = parts.find(p => p.name === name);
  inspected = name; groups = [];
  $('labels').querySelectorAll('.label').forEach(label => label.remove());
  history.replaceState(null, '', '#part-' + name);
  for (const p of parts) { p.mesh.visible = p.line.visible = p === part; p.from = null; p.solo = p === part; }
  paint(part, true);
  const size = part.mesh.geometry.boundingBox.getSize(new THREE.Vector3()).toArray().sort((a, b) => b - a).map(v => v.toFixed(1)).join(' × ');
  $('number').textContent = quantity + '×'; $('title').textContent = title; $('times').textContent = '';
  $('text').textContent = `${size} mm. hardware/stl/${file}`;
  $('parts').classList.add('on'); $('replay').disabled = $('apart').disabled = true; $('back').disabled = $('next').disabled = false;
  $('chips').innerHTML = PARTS.map(p => `<button class="chip${p[0] === name ? ' small' : ''}" data-part="${p[0]}"><i style="background:${COLOURS[p[0]]}"></i>${p[1]}</button>`).join('');
  look([part], [0.8, -1, 0.7], true, 1.3);
  orbit.autoRotate = !calm;
}

const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3;
const slide = new THREE.Matrix4();

function frame(now) {
  requestAnimationFrame(frame);
  const seconds = (now - started) / 1000;
  for (const part of parts) {
    if (!part.mesh.visible) continue;
    let out = 0;
    if (part.from) out = still || apart ? 1 : calm ? 0 : 1 - ease((seconds - 0.5 - part.delay) / 1.3);
    part.now.set(0, 0, 0);
    if (out) part.now.addScaledVector(part.from, out);
    part.mesh.matrix.copy(slide.makeTranslation(part.now.x, part.now.y, part.now.z)).multiply(part.matrix);
    part.line.matrix.copy(part.mesh.matrix);
  }
  if (glide) {
    const t = glide.instant || calm ? 1 : ease((now - glide.start) / 900);
    camera.position.lerpVectors(glide.from, glide.to, t);
    orbit.target.lerpVectors(glide.aim, glide.centre, t);
    shift = glide.shift + (glide.shiftTo - glide.shift) * t;
    setShift();
    if (t >= 1) {
      orbit.minDistance = glide.distance * CLOSEST; orbit.maxDistance = glide.distance * FURTHEST;
      orbit.enabled = true;
      glide = null;
    }
  }
  orbit.update();
  renderer.render(scene, camera);
  drawLabels();
}

/* Where a group's lines end, in the 3D world. `offset` gives how far a part is from its place. */
function anchors(group, offset) {
  const points = group.parts.filter(p => !p.decal).map(p => p.centre.clone().add(offset(p)));
  if (group.small) return points;
  if (group.aim) return [new THREE.Vector3(...group.aim).add(offset(group.parts[0]))];
  if (points.length <= 3 && !(group.n < 2)) return points;
  return [points.reduce((sum, p) => sum.add(p), new THREE.Vector3()).multiplyScalar(1 / points.length)];
}

/* Chooses the side of each label once per step, from where the camera will end up. Labels then stay put, only lines move. */
function chooseSides() {
  const end = camera.clone();
  end.position.copy(glide.to);
  end.lookAt(glide.centre);
  end.updateMatrixWorld();
  const none = new THREE.Vector3();
  for (const group of groups) {
    const points = anchors(group, p => still && p.from || none).map(p => p.project(end));
    group.side = points.reduce((sum, p) => sum + p.x, 0) / points.length < 0 ? 0 : 1;
    // Many small parts get one line, to the part nearest to the label.
    const far = p => Math.hypot(p.x - (group.side ? 0.6 : -0.6), p.y - 0.7);
    group.line = points.length <= 6 ? -1 : points.reduce((best, p, i) => far(p) < far(points[best]) ? i : best, 0);
  }
  $('labels').querySelectorAll('.label').forEach(label => label.remove());
  for (const group of groups) {
    group.label = document.createElement('div');
    group.label.className = 'label' + (group.small ? ' small' : '');
    group.label.textContent = quantity(group) + group.name;
    $('labels').append(group.label);
  }
  placeLabels();
}

/* Runs at the start of a step and when the window changes size, never while things move. */
function placeLabels() {
  if (!groups.length || !groups[0].label) return;
  const widths = groups.map(g => g.label.offsetWidth), edge = 8;
  const widest = side => Math.max(0, ...widths.filter((w, i) => groups[i].side === side));
  const oneColumn = widest(0) + widest(1) + 3 * edge > column();
  const top = $('top').offsetTop + $('top').offsetHeight + (H < 500 ? 26 : 42), rows = [0, 0];
  const longest = oneColumn ? groups.length : Math.max(...[0, 1].map(side => groups.filter(g => g.side === side).length));
  const space = $('bottom').offsetTop - 4 - top;
  const row = Math.max(24, Math.min(W < 600 ? 36 : 46, longest > 1 ? space / (longest - 1) : 46));
  groups.forEach((group, i) => {
    const half = widths[i] / 2, left = (W - column()) / 2, wish = left + column() * (group.side ? 0.82 : 0.18);
    group.x = Math.round(Math.max(left + edge + half, Math.min(W - left - edge - half, wish)));
    group.y = Math.round(top + row * (oneColumn ? i : rows[group.side]++));
    group.label.style.left = group.x + 'px';
    group.label.style.top = group.y + 'px';
  });
}

function drawLabels() {
  let lines = '';
  for (const group of groups) {
    anchors(group, p => p.now).forEach((point, i) => {
      point.project(camera);
      if (point.z > 1) return; // behind the camera
      const x = ((point.x + 1) / 2 * W).toFixed(1), y = ((1 - point.y) / 2 * H).toFixed(1);
      if (group.line < 0 || group.line === i) lines += `<line x1="${x}" y1="${y}" x2="${group.x}" y2="${group.y}" stroke="currentColor" stroke-width="1.5"/>`;
      lines += `<circle cx="${x}" cy="${y}" r="3" fill="currentColor"/>`;
    });
  }
  $('lines').innerHTML = lines;
}

const setShift = () => still || camera.setViewOffset(W, H, 0, shift, W, H);

function resize() {
  W = guide.clientWidth; H = guide.clientHeight;
  renderer.setSize(W, H);
  camera.aspect = W / H;
  if (still) camera.clearViewOffset(); else setShift();
  camera.updateProjectionMatrix();
  placeLabels();
}

function open() {
  const part = location.hash.match(/^#part-(\w+)$/), number = location.hash.match(/^#step-(\d+)$/);
  if (part && PARTS.some(p => p[0] === part[1])) inspect(part[1]);
  else go(Math.max(0, Math.min(STEPS.length - 1, (number ? +number[1] : 1) - 1)), true);
}

$('parts').hidden = !PARTS.length;
$('back').onclick = () => go(inspected ? step : step - 1);
$('next').onclick = () => go(inspected ? step : step + 1);
$('replay').onclick = () => go(step);
$('apart').onclick = () => { apart = !apart; $('apart').classList.toggle('on', apart); };
$('parts').onclick = () => inspected ? go(step) : inspect('mount');
$('chips').onclick = e => { const chip = e.target.closest('[data-part]'); if (chip) inspect(chip.dataset.part); };
orbit.addEventListener('start', () => { orbit.autoRotate = false; });
addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') $('next').click();
  if (e.key === 'ArrowLeft') $('back').click();
});
addEventListener('hashchange', open);
resize();
open();
let width = W;
new ResizeObserver(() => {
  resize();
  if (W !== width) open(); // not when only the height changes: a phone hides and shows its address bar
  width = W;
}).observe(guide);
document.fonts.ready.then(placeLabels); // the labels change width when the font arrives
requestAnimationFrame(frame);
