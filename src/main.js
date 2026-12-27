import {
  CATEGORIES,
  DeductionGame,
  EVIDENCE,
  EVIDENCE_BY_ID,
  SOLUTION,
  optionLabel
} from './core/puzzle.js';
import { ArchiveScene } from './render/scene.js';

const $ = (id) => document.getElementById(id);
const TEST_MODE = new URLSearchParams(window.location.search).has('test');
const LABELS = {
  clock: '挂钟',
  patrol: '巡检板',
  case: '展柜',
  safe: '保险箱',
  access: '门禁终端',
  key: '钥匙箱',
  roster: '值班表',
  bench: '修复台'
};
const MODAL_IDS = ['evidence-modal', 'safe-modal', 'casefile-modal', 'deduction-modal'];

const game = new DeductionGame();
let scene = null;
let activeModal = null;
let currentEvidenceId = null;
let safeBuffer = '';
let toastTimer = 0;
let lastElapsedPaint = 0;

const ui = {
  title: $('title-screen'),
  hud: $('hud'),
  hint: $('hint'),
  result: $('result-screen'),
  loading: $('loading'),
  labels: $('hotspot-labels'),
  evidenceCount: $('hud-evidence'),
  safeState: $('hud-safe'),
  attempts: $('hud-attempts'),
  elapsed: $('hud-elapsed'),
  btnDeduction: $('btn-deduction'),
  evidenceModal: $('evidence-modal'),
  evidenceKind: $('evidence-kind'),
  evidenceTitle: $('evidence-title'),
  evidenceShort: $('evidence-short'),
  evidenceBody: $('evidence-body'),
  evidenceState: $('evidence-state'),
  btnCollect: $('btn-collect'),
  safeModal: $('safe-modal'),
  safeDisplay: $('safe-display'),
  safeFeedback: $('safe-feedback'),
  casefileModal: $('casefile-modal'),
  casefileList: $('casefile-list'),
  deductionModal: $('deduction-modal'),
  deductionEvidence: $('deduction-evidence'),
  accusationFeedback: $('accusation-feedback'),
  resultSubtitle: $('result-subtitle'),
  resultSolution: $('result-solution'),
  resultReasoning: $('result-reasoning'),
  resultEvidence: $('result-evidence'),
  resultAttempts: $('result-attempts'),
  resultSafe: $('result-safe'),
  resultTime: $('result-time'),
  toast: $('toast')
};

function show(element, visible) {
  element.classList.toggle('is-hidden', !visible);
}

function formatTime(milliseconds) {
  const total = Math.max(0, Math.floor(milliseconds / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function elapsedMs() {
  if (!game.startedAt) return 0;
  return (game.solvedAt ?? Date.now()) - game.startedAt;
}

function toast(message) {
  window.clearTimeout(toastTimer);
  ui.toast.textContent = message;
  show(ui.toast, true);
  toastTimer = window.setTimeout(() => show(ui.toast, false), 2200);
}

/* -------------------------------------------------------------------------- */
/* Modals                                                                     */
/* -------------------------------------------------------------------------- */

function closeAllModals() {
  for (const id of MODAL_IDS) show($(id), false);
  activeModal = null;
  if (ui.labels) ui.labels.classList.remove('is-hidden');
  syncVisibility();
}

function openModal(id) {
  for (const modalId of MODAL_IDS) show($(modalId), modalId === id);
  activeModal = id;
  ui.labels.classList.add('is-hidden');
  syncVisibility();
}

function currentEvidenceCard() {
  if (!currentEvidenceId) return;
  const evidence = EVIDENCE_BY_ID[currentEvidenceId];
  const collected = game.hasEvidence(currentEvidenceId);
  ui.evidenceKind.textContent = `${evidence.kind} · ${evidence.id.toUpperCase()}`;
  ui.evidenceTitle.textContent = evidence.title;
  ui.evidenceShort.textContent = evidence.short;
  ui.evidenceBody.textContent = evidence.body;
  ui.evidenceState.textContent = collected
    ? '这份材料已经在案卷里。'
    : '确认后收入案卷，之后可在“案卷”中随时重读。';
  ui.btnCollect.disabled = collected;
  ui.btnCollect.textContent = collected ? '已收入案卷' : '收入案卷';
}

function openEvidence(id) {
  if (game.mode !== 'investigating') return;
  if (!EVIDENCE_BY_ID[id]) return;
  currentEvidenceId = id;
  currentEvidenceCard();
  openModal('evidence-modal');
}

function collectCurrentEvidence() {
  if (!currentEvidenceId) return;
  const already = game.hasEvidence(currentEvidenceId);
  if (!already) game.collect(currentEvidenceId);
  const count = game.collectedCount;
  closeAllModals();
  syncUi();
  if (!already) {
    if (count === EVIDENCE.length) {
      toast('八份材料齐了。结论表已解锁。');
    } else {
      toast(`已收入案卷：${count} / ${EVIDENCE.length}`);
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Safe                                                                       */
/* -------------------------------------------------------------------------- */

function paintSafe() {
  const padded = safeBuffer.padEnd(4, '＿').slice(0, 4);
  ui.safeDisplay.textContent = padded;
}

function openSafe() {
  if (game.safeUnlocked) {
    openEvidence('safe');
    return;
  }
  safeBuffer = '';
  paintSafe();
  ui.safeFeedback.textContent = '';
  ui.safeFeedback.className = 'feedback';
  openModal('safe-modal');
}

function pressSafeDigit(digit) {
  if (safeBuffer.length >= 4) return;
  safeBuffer += digit;
  ui.safeFeedback.textContent = '';
  ui.safeFeedback.className = 'feedback';
  paintSafe();
}

function submitSafe() {
  if (safeBuffer.length !== 4) {
    ui.safeFeedback.textContent = '请输入 4 位密码。';
    ui.safeFeedback.className = 'feedback is-error';
    return;
  }
  if (game.openSafe(safeBuffer)) {
    ui.safeFeedback.textContent = '转盘轻响。保险箱打开了。';
    ui.safeFeedback.className = 'feedback is-success';
    syncUi();
    const card = document.querySelector('#safe-modal .modal-card');
    card.classList.remove('is-error');
    openEvidence('safe');
  } else {
    ui.safeFeedback.textContent = '密码错误。巡检板底部有一行铅笔字。';
    ui.safeFeedback.className = 'feedback is-error';
    safeBuffer = '';
    paintSafe();
    const card = document.querySelector('#safe-modal .modal-card');
    card.classList.remove('is-error');
    void card.offsetWidth;
    card.classList.add('is-error');
  }
}

/* -------------------------------------------------------------------------- */
/* Casefile and deduction                                                     */
/* -------------------------------------------------------------------------- */

function caseItemElement(evidence, index, collected) {
  const element = document.createElement(collected ? 'button' : 'div');
  element.className = `case-item${collected ? '' : ' is-missing'}`;
  if (collected) {
    element.type = 'button';
    element.dataset.evidence = evidence.id;
  }
  const top = document.createElement('div');
  top.className = 'case-item-top';
  top.textContent = collected
    ? `${String(index + 1).padStart(2, '0')} · ${evidence.kind}`
    : `${String(index + 1).padStart(2, '0')} · 未发现`;
  const heading = document.createElement('h3');
  heading.textContent = collected ? evidence.title : '？？？';
  const summary = document.createElement('p');
  summary.textContent = collected ? evidence.short : '继续调查现场中的发光物件。';
  element.append(top, heading, summary);
  if (collected) {
    const body = document.createElement('p');
    body.className = 'case-body';
    body.textContent = evidence.body;
    element.append(body);
  }
  return element;
}

function openCasefile() {
  if (game.mode !== 'investigating') return;
  ui.casefileList.replaceChildren();
  EVIDENCE.forEach((evidence, index) => {
    const element = caseItemElement(evidence, index, game.hasEvidence(evidence.id));
    if (element.tagName === 'BUTTON') {
      element.addEventListener('click', () => {
        closeAllModals();
        openEvidence(evidence.id);
      });
    }
    ui.casefileList.append(element);
  });
  openModal('casefile-modal');
}

function openDeduction() {
  if (!game.canAccuse()) return;
  ui.deductionEvidence.replaceChildren();
  EVIDENCE.forEach((evidence) => {
    if (!game.hasEvidence(evidence.id)) return;
    const item = document.createElement('div');
    item.className = 'deduction-evidence-item';
    const heading = document.createElement('h4');
    heading.textContent = evidence.title;
    const body = document.createElement('p');
    body.textContent = evidence.body;
    item.append(heading, body);
    ui.deductionEvidence.append(item);
  });
  if (game.lastAnswer) {
    for (const key of Object.keys(CATEGORIES)) {
      const select = $(`ans-${key}`);
      if (select) select.value = game.lastAnswer[key];
    }
  }
  ui.accusationFeedback.textContent =
    game.attempts > 0
      ? `已提交 ${game.attempts} 次错误结论。材料没有变化，再核对一遍。`
      : '';
  ui.accusationFeedback.className = 'feedback';
  openModal('deduction-modal');
}

/* -------------------------------------------------------------------------- */
/* Evidence and labels                                                        */
/* -------------------------------------------------------------------------- */

function buildLabels() {
  ui.labels.replaceChildren();
  EVIDENCE.forEach((evidence) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'hotspot-label';
    button.dataset.hotspot = evidence.id;
    button.dataset.collected = 'false';
    button.textContent = LABELS[evidence.id] ?? evidence.title;
    button.title = `调查：${evidence.title}`;
    button.addEventListener('click', () => inspect(evidence.id));
    ui.labels.append(button);
  });
}

function updateLabels() {
  if (!scene) return;
  const visible = game.mode === 'investigating' && !activeModal;
  ui.labels.classList.toggle('is-hidden', !visible);
  if (!visible) return;
  for (const button of ui.labels.children) {
    const id = button.dataset.hotspot;
    const position = scene.getHotspotScreen(id);
    const collected = game.hasEvidence(id);
    button.style.display = position.visible ? 'inline-flex' : 'none';
    button.style.left = `${position.x}px`;
    button.style.top = `${position.y - 38}px`;
    button.dataset.collected = collected ? 'true' : 'false';
    button.textContent = `${LABELS[id] ?? id}${collected ? ' ✓' : ''}`;
  }
}

function inspect(id) {
  if (game.mode !== 'investigating' || activeModal) return;
  if (id === 'safe') {
    if (game.safeUnlocked) openEvidence('safe');
    else openSafe();
    return;
  }
  openEvidence(id);
}

/* -------------------------------------------------------------------------- */
/* UI sync                                                                    */
/* -------------------------------------------------------------------------- */

function syncVisibility() {
  const state = game.snapshot();
  show(ui.title, state.mode === 'title');
  show(ui.hud, state.mode !== 'title');
  show(ui.result, state.mode === 'solved');
  show(ui.hint, state.mode === 'investigating' && !activeModal);
}

function updateResult() {
  ui.resultSubtitle.textContent =
    '零点钟在 22:40 从中央展柜消失，被带到修复台。修复师闻栖切开并重新压制 7-Λ 蜡封，把展品藏进了修复台。';
  ui.resultSolution.replaceChildren();
  const labels = [
    optionLabel('suspect', SOLUTION.suspect),
    optionLabel('location', SOLUTION.location),
    optionLabel('time', SOLUTION.time),
    optionLabel('method', SOLUTION.method)
  ];
  for (const label of labels) {
    const pill = document.createElement('span');
    pill.textContent = label;
    ui.resultSolution.append(pill);
  }
  ui.resultReasoning.replaceChildren();
  const reasoning = [
    '时间：挂钟停在 22:40；巡检板记录 22:10 最后有效巡检、23:10 发现异常。',
    '地点：档案库与钟楼夹层封存，货运梯 22:00—23:20 断电；修复台地柜有钟盒印，藏匿地点是修复台。',
    '手法：电子锁无异常、钥匙封蜡完整、修复台未断电；7-Λ 蜡封被切开又压回，手法是伪造封条。',
    '嫌疑人：馆长与守卫各有不在场证明；保险箱印章刻着修复师工号 R-07，只有修复台使用该封蜡配方。'
  ];
  for (const line of reasoning) {
    const item = document.createElement('li');
    item.textContent = line;
    ui.resultReasoning.append(item);
  }
  ui.resultEvidence.textContent = `${game.collectedCount} / ${EVIDENCE.length}`;
  ui.resultAttempts.textContent = String(game.attempts);
  ui.resultSafe.textContent = game.safeUnlocked ? '已开启' : '未开启';
  ui.resultTime.textContent = formatTime(elapsedMs());
}

function syncUi() {
  const state = game.snapshot();
  syncVisibility();

  ui.evidenceCount.textContent = `${state.collectedCount} / ${state.totalEvidence}`;
  ui.safeState.textContent = state.safeUnlocked ? '已开启' : '未开启';
  ui.attempts.textContent = String(state.attempts);
  ui.btnDeduction.disabled = !state.canAccuse;
  ui.btnDeduction.textContent = state.canAccuse
    ? '提交结论'
    : `结论 ${state.collectedCount}/${state.totalEvidence}`;
  document.body.dataset.mode = state.mode;
  document.body.dataset.modal = activeModal ?? 'none';

  if (scene) scene.syncState(game);
  if (state.mode === 'solved') updateResult();
  if (activeModal === 'safe-modal') {
    if (game.safeUnlocked) openEvidence('safe');
  }
  updateLabels();
  updateElapsed();
}

function updateElapsed() {
  if (!ui.elapsed) return;
  ui.elapsed.textContent = formatTime(elapsedMs());
  if (game.mode === 'solved') ui.resultTime.textContent = formatTime(elapsedMs());
}

/* -------------------------------------------------------------------------- */
/* Start, restart, submit                                                     */
/* -------------------------------------------------------------------------- */

function begin() {
  if (game.mode !== 'title') return;
  game.start();
  closeAllModals();
  if (scene) scene.setMode('investigating');
  syncUi();
  toast('调查开始。点击发光物件，或使用物件标签。');
}

function restart() {
  closeAllModals();
  game.reset();
  if (scene) {
    scene.setSafeUnlocked(false, true);
    scene.setMode('title');
    scene.syncState(game);
  }
  currentEvidenceId = null;
  safeBuffer = '';
  syncUi();
}

function submitDeduction(event) {
  event.preventDefault();
  const answer = {
    suspect: $('ans-suspect').value,
    location: $('ans-location').value,
    time: $('ans-time').value,
    method: $('ans-method').value
  };
  const result = game.submit(answer);
  if (!result.ok) {
    ui.accusationFeedback.textContent =
      result.reason === 'evidence-incomplete'
        ? '还有材料没有收入案卷。'
        : '结论表里有一项选择无效。';
    ui.accusationFeedback.className = 'feedback is-error';
    return;
  }
  if (result.correct) {
    closeAllModals();
    if (scene) scene.setMode('solved');
    syncUi();
    return;
  }
  ui.accusationFeedback.textContent = `证据链不成立：第 ${result.attempts} 次结论与材料矛盾。材料没有变化，再核对一遍。`;
  ui.accusationFeedback.className = 'feedback is-error';
  syncUi();
}

/* -------------------------------------------------------------------------- */
/* Build UI                                                                   */
/* -------------------------------------------------------------------------- */

function populateSelects() {
  for (const [key, category] of Object.entries(CATEGORIES)) {
    const select = $(`ans-${key}`);
    if (!select) continue;
    select.replaceChildren();
    for (const option of category.options) {
      const element = document.createElement('option');
      element.value = option.id;
      element.textContent = option.label;
      select.append(element);
    }
  }
}

function bindEvents() {
  $('btn-start').addEventListener('click', begin);
  $('btn-restart').addEventListener('click', restart);
  $('btn-casefile').addEventListener('click', openCasefile);
  $('btn-deduction').addEventListener('click', openDeduction);
  $('btn-evidence-close').addEventListener('click', closeAllModals);
  $('btn-casefile-close').addEventListener('click', closeAllModals);
  $('btn-deduction-close').addEventListener('click', closeAllModals);
  $('btn-safe-close').addEventListener('click', closeAllModals);
  $('btn-collect').addEventListener('click', collectCurrentEvidence);
  $('btn-safe-clear').addEventListener('click', () => {
    safeBuffer = '';
    paintSafe();
    ui.safeFeedback.textContent = '';
    ui.safeFeedback.className = 'feedback';
  });
  $('btn-safe-enter').addEventListener('click', submitSafe);
  $('deduction-form').addEventListener('submit', submitDeduction);
  for (const button of document.querySelectorAll('[data-digit]')) {
    button.addEventListener('click', () => pressSafeDigit(button.dataset.digit));
  }

  // Close a modal by clicking the backdrop, but not its card.
  for (const id of MODAL_IDS) {
    const modal = $(id);
    modal.addEventListener('pointerdown', (event) => {
      if (event.target === modal) closeAllModals();
    });
  }

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (activeModal) {
        event.preventDefault();
        closeAllModals();
      }
      return;
    }
    if (activeModal === 'safe-modal') {
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        pressSafeDigit(event.key);
        return;
      }
      if (event.key === 'Backspace') {
        event.preventDefault();
        safeBuffer = safeBuffer.slice(0, -1);
        paintSafe();
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        submitSafe();
        return;
      }
    }
    if (event.key === 'Enter') {
      if (game.mode === 'title') {
        event.preventDefault();
        begin();
      } else if (game.mode === 'solved' && !activeModal) {
        event.preventDefault();
        restart();
      }
    }
  });
}

function bindCanvas() {
  const canvas = $('game');
  let dragging = false;
  let moved = false;
  let lastX = 0;
  let lastY = 0;

  canvas.addEventListener('pointerdown', (event) => {
    if (game.mode !== 'investigating' || activeModal) return;
    dragging = true;
    moved = false;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture?.(event.pointerId);
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging || !scene) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
    if (moved) scene.orbit(dx, dy);
    lastX = event.clientX;
    lastY = event.clientY;
  });

  const release = (event) => {
    if (!dragging) return;
    dragging = false;
    canvas.style.cursor = '';
    canvas.releasePointerCapture?.(event.pointerId);
    if (!moved && scene) {
      const id = scene.pick(event.clientX, event.clientY);
      if (id) inspect(id);
    }
  };

  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', (event) => {
    dragging = false;
    canvas.style.cursor = '';
    canvas.releasePointerCapture?.(event.pointerId);
  });
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (game.mode !== 'investigating' || activeModal) return;
      event.preventDefault();
      scene?.zoom(event.deltaY);
    },
    { passive: false }
  );
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

/* -------------------------------------------------------------------------- */
/* Boot                                                                       */
/* -------------------------------------------------------------------------- */

let lastFrame = performance.now();

function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.1);
  lastFrame = now;
  if (scene) scene.update(dt);
  updateLabels();
  if (now - lastElapsedPaint > 240) {
    lastElapsedPaint = now;
    updateElapsed();
  }
  requestAnimationFrame(frame);
}

populateSelects();
buildLabels();
bindEvents();
bindCanvas();

try {
  scene = new ArchiveScene($('game'));
  scene.setMode('title');
  show(ui.loading, false);
  syncUi();
  requestAnimationFrame(frame);
} catch (error) {
  console.error(error);
  ui.loading.textContent = 'PlayCanvas / WebGL2 初始化失败。请使用支持 WebGL2 的桌面 Chrome 或 Edge。';
  ui.loading.classList.add('is-error');
}

window.__ZERO__ = {
  version: '0.1.0',
  get ready() {
    return Boolean(scene);
  },
  getState: () => ({
    ...game.snapshot(),
    elapsedMs: elapsedMs()
  }),
  getInfo: () => scene?.getInfo(),
  hotspotScreen: (id) => scene?.getHotspotScreen(id),
  getCamera: () => (scene ? { ...scene.cameraState, autoOrbit: scene.autoOrbit } : null),
  resetCamera: () => scene?.resetCamera(),
  test: TEST_MODE
    ? {
        freeze: () => {
          if (scene) scene.autoOrbit = false;
        },
        setAutoOrbit: (value) => {
          if (scene) scene.autoOrbit = Boolean(value);
        }
      }
    : undefined
};
