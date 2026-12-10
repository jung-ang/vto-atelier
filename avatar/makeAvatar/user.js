import {createAssetWorker} from '../../shared/io/asset-store.js';
import {AVATAR_APPEARANCE_DEFAULTS, normalizeAvatarAppearance} from '../../shared/avatar-appearance.js';
import {icon} from '../../ui/icons.js';
import {Viewer} from './viewer.js';
import {normalizeAvatarEditorState} from '../../shared/avatar-editor-state.js';

const chestFeatures = ['chestWidth', 'chestProjection', 'chestMuscle'];
const trunkFeatures = ['belly', 'torsoLength'];
const regions = {
  shoulders: ['어깨', 'front', ['shoulders']],
  torso: ['몸통', 'front', [...chestFeatures, ...trunkFeatures]],
  arms: ['팔', 'front', ['armLength', 'upperArm']],
  neck: ['목', 'side', ['neckLength', 'neckGirth']],
};
const measurements = ['키', '몸무게', '가슴둘레', '허리둘레', '엉덩이둘레', '허벅지둘레', '목둘레'];
const lengthFeatures = new Set(['shoulders', 'armLength', 'neckLength']);
const formatMeasure = value => Number.isFinite(value) ? value.toFixed(1).replace(/\.0$/, '') : '';
const byId = id => document.getElementById(id);
const canvas = byId('view');
const stage = canvas.closest('.avatar-stage');
const marker = byId('regionMarker');
const status = byId('editorStatus');
const save = byId('save');
const saveStatus = byId('saveStatus');
const reset = byId('resetAll');
const presetButtons = [...document.querySelectorAll('[data-preset]')];
const regionButtons = [...document.querySelectorAll('[data-region]')];
const viewButtons = ['front', 'side', 'frame'].map(byId);
const embedded = window.parent !== window && new URLSearchParams(location.search).get('embed') === 'vto';
const applyLabel = embedded ? '체형 적용' : '아바타 저장';
const avatarName = '내 아바타';
const closeEditor = byId('closeEditor');
let initialEditorInput;
let initializeEditorFromAvatar;
let receivedEditorInput = false;

closeEditor.innerHTML = icon('close');
byId('frame').innerHTML = icon('expand');
save.textContent = applyLabel;
if (embedded) {
  closeEditor.hidden = false;
  closeEditor.onclick = () => window.parent.postMessage({type: 'vto-avatar-close'}, location.origin);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    closeEditor.click();
  });
}

function createViewer() {
  const theme = getComputedStyle(document.documentElement);
  const color = token => theme.getPropertyValue(token).trim().split(/\s+/).map(Number);
  try {
    return new Viewer(canvas, {
      background: color('--preview-background'),
      colour: color('--preview-colour'),
      gridColour: color('--preview-grid'),
      appearance: AVATAR_APPEARANCE_DEFAULTS,
      fitWidth: true,
    });
  } catch {
    return null;
  }
}

const viewer = createViewer();
if (embedded) {
  const requestEditorState = () => window.parent.postMessage({type: 'vto-avatar-maker-ready'}, location.origin);
  const retryState = setInterval(requestEditorState, 500);
  const stateDeadline = setTimeout(() => {
    clearInterval(retryState);
    status.textContent = '현재 체형을 불러오지 못했습니다';
    stage.setAttribute('aria-busy', 'false');
  }, 8000);
  const stopStateRequests = () => {
    clearInterval(retryState);
    clearTimeout(stateDeadline);
  };
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== window.parent) return;
    if (event.data?.type === 'vto-avatar-appearance') viewer?.setAppearance(normalizeAvatarAppearance(event.data.value), {enabled: event.data.lighting?.enabled !== false});
    if (event.data?.type === 'vto-avatar-editor-state' && !receivedEditorInput) {
      stopStateRequests();
      initialEditorInput = event.data.value;
      receivedEditorInput = true;
      initializeEditorFromAvatar?.();
    }
  });
  window.addEventListener('pagehide', stopStateRequests, {once:true});
  requestEditorState();
}

if (viewer) startEditor();
else {
  status.textContent = '3D 미리보기를 열 수 없습니다';
  stage.setAttribute('aria-busy', 'false');
}

function startEditor() {
  let model;
  let presets;
  let preset = 'standard';
  let region = 'shoulders';
  let lastChestFeature;
  let anchors;
  let firstPreview = true;
  let saving = false;
  let revision = 0;
  let acceptedRevision = -1;
  let changedFeature;
  let previewTask;
  let refined;
  let offset;
  let independentLengths = true;
  let sourceStatus = '';
  const lengthTargets = new Map();
  let sequence = 0;
  const overrides = new Map();
  const adjustments = new Map();
  const measurementInputs = new Map();
  const featureControls = new Map();
  const pending = new Map();
  const worker = createAssetWorker(new URL('./korean-worker.js', import.meta.url), {type: 'module'});

  function currentInputs() {
    return presets[preset].map((value, index) => overrides.get(index) ?? value);
  }

  function request(type, extra = {}) {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      pending.set(id, {resolve, reject});
      worker.postMessage({type, id, params: {
        vals: currentInputs(), offset: offset ?? new Array(model.rank).fill(0), preset,
        features: Object.fromEntries(adjustments), refined, lengthTargets: Object.fromEntries(lengthTargets), independentLengths, ...extra,
      }});
    });
  }

  function syncActions() {
    const invalid = [...measurementInputs.values(), ...[...featureControls.values()].map(control => control.lengthInput).filter(Boolean)].some(input => !input.validity.valid);
    save.disabled = saving || invalid || acceptedRevision < 0 || (!previewTask && acceptedRevision !== revision);
    reset.disabled = saving || (!invalid && preset === 'standard' && !adjustments.size && !overrides.size && !lengthTargets.size);
  }

  function acceptAdjustments(shape) {
    const accepted = shape.adjustments ?? Object.fromEntries(adjustments);
    adjustments.clear();
    for (const [key, control] of featureControls) {
      const adjusted = accepted[key] ?? 0;
      if (adjusted) adjustments.set(key, adjusted);
      setFeature(control, adjusted);
      if (!control.output) continue;
      const length = shape.lengths?.[key];
      const inputLength = lengthTargets.get(key) ?? length;
      if (control.lengthInput && document.activeElement !== control.lengthInput) control.lengthInput.value = formatMeasure(inputLength);
      const display = Number.isFinite(length) ? `${formatMeasure(length)} cm` : '';
      if (control.output.textContent !== display) control.output.textContent = display;
      if (display) control.input.setAttribute('aria-valuetext', display);
    }
  }

  function positionMarker(matrix) {
    const point = anchors?.[region];
    if (!point) return;
    const [x, y, z] = point;
    const w = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15];
    const left = .5 + (matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12]) / (2 * w);
    const top = .5 - (matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13]) / (2 * w);
    marker.hidden = w <= 0 || !(left > .05 && left < .95 && top > .05 && top < .95);
    if (!marker.hidden) {
      marker.style.left = `${100 * left}%`;
      marker.style.top = `${100 * top}%`;
    }
  }

  viewer.onFrame = positionMarker;

  function showView(view) {
    if (view === 'frame') viewer.frame();
    const oriented = view === 'frame' ? 'front' : view;
    viewer.camera.yaw = oriented === 'side' ? Math.PI / 2 : 0;
    viewer.camera.pitch = 0;
    for (const id of ['front', 'side']) byId(id).setAttribute('aria-pressed', String(oriented === id));
    viewer.draw();
  }

  function selectRegion(key, orient = true) {
    region = key;
    lastChestFeature = undefined;
    const [label, view, features] = regions[key];
    for (const button of regionButtons) button.setAttribute('aria-pressed', String(button.dataset.region === key));
    byId('torsoControls').hidden = key !== 'torso';
    for (const [name, {row}] of featureControls) row.hidden = !features.includes(name);
    marker.setAttribute('aria-label', `${label} 조절로 이동`);
    if (orient) showView(view);
  }

  async function renderPreview() {
    let requested;
    do {
      requested = revision;
      try {
        const shape = await request('preview', {changedFeature});
        if (shape.faces) viewer.setFaces(shape.faces);
        if (requested !== revision) continue;
        viewer.setVertices(shape.vertices);
        anchors = shape.regionAnchors;
        acceptAdjustments(shape);
        acceptedRevision = requested;
        status.textContent = shape.limited ? '조절 범위에 도달했습니다' : shape.supported ? sourceStatus : '치수 조합이 모델 범위를 벗어납니다';
        if (firstPreview) showView('front');
        firstPreview = false;
      } catch {
        if (requested === revision) status.textContent = '미리보기를 업데이트하지 못했습니다';
      }
    } while (requested !== revision);
  }

  function updatePreview(feature) {
    changedFeature = feature;
    revision += 1;
    saveStatus.textContent = '';
    previewTask ??= renderPreview().finally(() => {
      previewTask = undefined;
      stage.setAttribute('aria-busy', 'false');
      syncActions();
    });
    syncActions();
  }

  function createMeasurement(index) {
    const row = document.createElement('div');
    row.className = 'measurement';
    const unit = index === 1 ? 'kg' : 'cm';
    const id = `measure-${index}`;
    row.innerHTML = `<label for="${id}">${measurements[index]}</label><div class="measurement-input"><input id="${id}" type="number" min="${model.min[index]}" max="${model.max[index]}" step="any" inputmode="decimal" aria-label="${measurements[index]} (${unit})"><span aria-hidden="true">${unit}</span></div>`;
    const input = row.querySelector('input');
    input.oninput = () => {
      if (!input.validity.valid) {
        syncActions();
        return;
      }
      const next = input.value === '' ? undefined : input.valueAsNumber;
      if (overrides.get(index) === next) {
        syncActions();
        return;
      }
      if (next === undefined) overrides.delete(index);
      else overrides.set(index, next);
      refined = undefined;
      updatePreview();
    };
    input.onchange = () => {
      if (!input.reportValidity()) return;
      input.value = formatMeasure(overrides.get(index) ?? presets[preset][index]);
    };
    measurementInputs.set(index, input);
    byId(index < 2 ? 'bodyDimensions' : 'circumferenceDimensions').append(row);
  }

  function setFeature(control, value) {
    control.input.value = value;
    control.input.setAttribute('aria-valuetext', value === 0 ? '기본' : value < 0 ? control.low : control.high);
  }

  function createFeature({key, label, low, high, view}) {
    const row = document.createElement('div');
    row.className = 'feature-row';
    const id = `feature-${key}`;
    const chest = chestFeatures.includes(key);
    const labelOverride = {chestWidth: '가슴 너비', chestMuscle: '가슴 근육 형태', upperArm: '위팔 굵기', neckGirth: '목 굵기'};
    const output = lengthFeatures.has(key) ? `<output class="feature-value" for="${id}"></output>` : '';
    row.innerHTML = `<div class="feature-heading"><label for="${id}">${labelOverride[key] ?? label}</label>${output}</div><div class="feature-track"><input id="${id}" type="range" min="-.6" max=".6" step=".02" value="0"></div><div class="feature-endpoints" aria-hidden="true"><span>${low}</span><span>${high}</span></div>`;
    const control = {row, input: row.querySelector('input'), output: row.querySelector('output'), low, high};
    control.input.oninput = () => {
      if (chest && lastChestFeature !== key) {
        showView(view);
        lastChestFeature = key;
      }
      lengthTargets.delete(key);
      const value = control.input.valueAsNumber;
      if (value) adjustments.set(key, value);
      else adjustments.delete(key);
      setFeature(control, value);
      updatePreview(key);
    };
    if (lengthFeatures.has(key)) {
      const number = document.createElement('input');number.type = 'number';number.step = '0.1';number.min = key === 'neckLength' ? '3' : key === 'shoulders' ? '25' : '35';number.max = key === 'neckLength' ? '20' : key === 'shoulders' ? '55' : '80';number.className = 'feature-length-input';number.setAttribute('aria-label', `${label} (관절 기준 cm)`);
      number.oninput = () => {
        if (!number.validity.valid) {syncActions();return;}
        const next = number.value === '' ? undefined : number.valueAsNumber;
        if (lengthTargets.get(key) === next) {syncActions();return;}
        independentLengths = true;
        if (next === undefined) lengthTargets.delete(key);
        else lengthTargets.set(key, next);
        updatePreview(key);
      };
      number.onchange = () => {if (number.reportValidity()) number.value = formatMeasure(lengthTargets.get(key) ?? number.valueAsNumber);};
      const lengthRow = document.createElement('label');lengthRow.className = 'feature-length';lengthRow.append(document.createTextNode('관절 기준 '), number, document.createTextNode(' cm'));row.append(lengthRow);control.lengthInput = number;
    }
    featureControls.set(key, control);
    setFeature(control, 0);
    const parent = chest ? 'chestFeatures' : trunkFeatures.includes(key) ? 'trunkFeatures' : 'regionControls';
    byId(parent).append(row);
  }

  function choosePreset(next) {
    overrides.clear();
    lengthTargets.clear();
    adjustments.clear();
    offset = undefined;
    independentLengths = true;
    for (const control of featureControls.values()) {
      setFeature(control, 0);
      if (control.lengthInput) control.lengthInput.value = '';
    }
    refined = undefined;
    sourceStatus = '';
    preset = next;
    for (const button of presetButtons) button.setAttribute('aria-pressed', String(button.dataset.preset === next));
    for (const [index, input] of measurementInputs) {
      input.min = model.min[index];
      input.max = model.max[index];
      input.value = formatMeasure(presets[next][index]);
    }
    updatePreview();
  }

  function enableControls() {
    for (const button of [...presetButtons, ...regionButtons, ...viewButtons]) button.disabled = false;
    selectRegion(region, false);
  }

  let initializedFromAvatar = false;
  initializeEditorFromAvatar = async () => {
    if (!model || !receivedEditorInput || initializedFromAvatar) return;
    initializedFromAvatar = true;
    try {
      let state = normalizeAvatarEditorState(initialEditorInput?.state);
      if (!state && initialEditorInput?.source) {
        status.textContent = '현재 체형 치수 읽는 중…';
        const result = await request('measureCurrent', {source: initialEditorInput.source});
        state = normalizeAvatarEditorState(result.state);
        sourceStatus = '이전 파일 · 메쉬 치수로 근사 복원';
      }
      if (!state || state.offset.length !== model.rank) throw Error('Current avatar has no editable dimensions');
      preset = state.preset ?? 'standard';
      offset = state.offset;
      independentLengths = state.independentLengths;
      refined = state.refined;
      overrides.clear();
      state.vals.forEach((value, index) => overrides.set(index, value));
      adjustments.clear();
      for (const [key, value] of Object.entries(state.features)) adjustments.set(key, value);
      lengthTargets.clear();
      for (const [key, value] of Object.entries(state.lengthTargets)) lengthTargets.set(key, value);
      for (const button of presetButtons) button.setAttribute('aria-pressed', String(button.dataset.preset === state.preset));
      for (const [index, input] of measurementInputs) {
        const display = formatMeasure(state.vals[index]);
        input.min = Math.min(model.min[index], Number(display));
        input.max = Math.max(model.max[index], Number(display));
        input.value = display;
      }
      for (const [key, control] of featureControls) setFeature(control, adjustments.get(key) ?? 0);
      enableControls();
      updatePreview();
    } catch {
      status.textContent = '현재 체형을 불러오지 못했습니다';
      stage.setAttribute('aria-busy', 'false');
    }
  };

  worker.onmessage = ({data}) => {
    if (data.type === 'ready') {
      model = data.model;
      presets = {slim: model.presets[0], standard: model.mean, large: model.presets[2]};
      for (let index = 0; index < measurements.length; index++) createMeasurement(index);
      const definitions = new Map(data.features.filter(feature => feature.available).map(feature => [feature.key, feature]));
      for (const [, , keys] of Object.values(regions)) for (const key of keys) {
        if (definitions.has(key)) createFeature(definitions.get(key));
      }
      if (embedded) initializeEditorFromAvatar();
      else {enableControls();choosePreset('standard');}
      return;
    }
    if (data.request === 'init' && data.type === 'error') {
      status.textContent = '체형 데이터를 불러오지 못했습니다';
      stage.setAttribute('aria-busy', 'false');
      return;
    }
    const job = pending.get(data.id);
    if (!job) return;
    pending.delete(data.id);
    if (data.type === 'error') job.reject(new Error(data.message));
    else job.resolve(data);
  };
  worker.onerror = () => {
    for (const job of pending.values()) job.reject(new Error('Avatar worker unavailable'));
    pending.clear();
    acceptedRevision = -1;
    syncActions();
    status.textContent = '체형 데이터를 불러오지 못했습니다';
    stage.setAttribute('aria-busy', 'false');
  };

  for (const button of presetButtons) button.onclick = () => choosePreset(button.dataset.preset);
  for (const button of regionButtons) button.onclick = () => selectRegion(button.dataset.region);
  for (const button of viewButtons) button.onclick = () => showView(button.id);
  canvas.addEventListener('pointermove', event => {
    if (event.buttons) for (const id of ['front', 'side']) byId(id).setAttribute('aria-pressed', 'false');
  });
  marker.onclick = () => featureControls.get(regions[region][2][0])?.input.focus();
  reset.onclick = () => choosePreset('standard');
  save.onclick = async () => {
    if (save.disabled) return;
    saving = true;
    save.textContent = embedded ? '적용 중…' : '저장 중…';
    saveStatus.textContent = '';
    byId('save').closest('.editor-controls').querySelector('.editor-scroll').inert = true;
    syncActions();
    try {
      await previewTask;
      if (acceptedRevision !== revision) throw Error('Preview unavailable');
      const {bytes} = await request('build', {name: avatarName, changedFeature});
      const name = `${avatarName}.man`;
      if (embedded) {
        const buffer = bytes.slice().buffer;
        window.parent.postMessage({type: 'vto-avatar-created', name, bytes: buffer}, location.origin, [buffer]);
      } else {
        const url = URL.createObjectURL(new Blob([bytes], {type: 'application/octet-stream'}));
        const link = document.createElement('a');
        link.href = url;
        link.download = name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }
    } catch {
      saveStatus.textContent = embedded ? '체형을 적용하지 못했습니다' : '아바타를 저장하지 못했습니다';
    } finally {
      saving = false;
      save.textContent = applyLabel;
      byId('save').closest('.editor-controls').querySelector('.editor-scroll').inert = false;
      syncActions();
    }
  };
  worker.postMessage({type: 'init', preview: true});
}
