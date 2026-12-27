/**
 * ZERO TESTIMONY / 零点证词 — deterministic deduction core.
 *
 * The 3D scene only presents evidence and collects clicks. Every rule that can
 * decide win/lose lives here so it can be replayed and asserted in Node.
 */

export const CATEGORIES = Object.freeze({
  suspect: {
    label: '嫌疑人',
    options: [
      { id: 'curator', label: '岑罗 · 馆长' },
      { id: 'conservator', label: '闻栖 · 修复师' },
      { id: 'guard', label: '邵临 · 夜班守卫' },
      { id: 'archivist', label: '苏禾 · 实习档案员' }
    ]
  },
  location: {
    label: '藏匿地点',
    options: [
      { id: 'archive', label: '北侧档案库' },
      { id: 'workshop', label: '修复台' },
      { id: 'lift', label: '货运梯' },
      { id: 'loft', label: '钟楼夹层' }
    ]
  },
  time: {
    label: '时间',
    options: [
      { id: '2140', label: '21:40' },
      { id: '2210', label: '22:10' },
      { id: '2240', label: '22:40' },
      { id: '2310', label: '23:10' }
    ]
  },
  method: {
    label: '手法',
    options: [
      { id: 'key', label: '备用钥匙' },
      { id: 'badge', label: '复制门禁卡' },
      { id: 'power', label: '切断照明' },
      { id: 'seal', label: '伪造封条' }
    ]
  }
});

export const SOLUTION = Object.freeze({
  suspect: 'conservator',
  location: 'workshop',
  time: '2240',
  method: 'seal'
});

export const SAFE_CODE = '2210';
export const SAFE_CODE_LABEL = '22:10';

export const EVIDENCE = Object.freeze([
  {
    id: 'clock',
    title: '停摆的挂钟',
    kind: '物证',
    short: '墙钟停在 22:40',
    body:
      '墙上的挂钟停在 22:40。钟面没有撞击痕迹，机芯记录显示它在 22:40 收到过一次“展柜开启”信号，随后失去电源。它指向的正是展柜被打开的时刻。'
  },
  {
    id: 'patrol',
    title: '巡检板',
    kind: '记录',
    short: '22:10 最后有效巡检；23:10 发现异常',
    body:
      '巡检板记录：22:10 完成最后一次有效巡检；23:10 换岗时发现展柜异常。板框底部有一行铅笔字：“保险箱密码 = 最后一次有效巡检的时间（24 小时制）”。'
  },
  {
    id: 'access',
    title: '门禁与货梯日志',
    kind: '记录',
    short: '档案库/夹层封存；货梯 22:00—23:20 断电',
    body:
      '20:00 起，北侧档案库与钟楼夹层封存至次日 07:00；货运梯在 22:00—23:20 断电。22:10，复制卡 B-07 刷开北门；监控里只有苏禾一个人经过。'
  },
  {
    id: 'case',
    title: '展柜与封条',
    kind: '物证',
    short: '电子锁与钥匙孔均无异常，7-Λ 蜡封被切开重压',
    body:
      '展柜的电子锁没有异常开锁记录；备用钥匙孔也没有新划痕。原先的 7-Λ 蜡封被切开，又被仔细压回。现场蜡屑与展柜底部的封条编号一致。'
  },
  {
    id: 'key',
    title: '备用钥匙箱',
    kind: '物证',
    short: '备用钥匙封蜡完整，20:00 后未再开启',
    body:
      '展柜的备用钥匙仍封在馆长办公室的钥匙箱里。封蜡完整，签名时间为 20:00；钥匙箱此后没有第二次开启记录。'
  },
  {
    id: 'roster',
    title: '值班与电话记录',
    kind: '记录',
    short: '馆长 22:20—22:50 通话；守卫 22:30—23:00 在北门',
    body:
      '总机记录：22:20—22:50，馆长岑罗在办公室与保险公司通话。守卫排班与北门双机位监控：22:30—23:00，邵临在北门值守。两人都不可能在 22:40 出现在修复台。'
  },
  {
    id: 'safe',
    title: '保险箱与黄铜印章',
    kind: '物证',
    short: '7-Λ 印章底座刻着修复师工号 R-07',
    body:
      '保险箱里只有一枚黄铜印章，印面为 7-Λ，底座刻着修复师工号 R-07。封蜡炉记录显示，只有修复台使用这种配方。印章槽里的空白，与修复台日志对得上。'
  },
  {
    id: 'bench',
    title: '修复台日志',
    kind: '记录',
    short: '修复台 22:00—23:00 未断电；印章槽为空；地柜有钟盒印',
    body:
      '22:00—23:00，修复台区域没有断电记录；封蜡炉保持恒温。台面上的 7-Λ 印章槽是空的。修复台地柜的第二层有一道新压出的圆形钟盒印，尺寸与失窃展品相符。'
  }
]);

export const EVIDENCE_BY_ID = Object.freeze(
  Object.fromEntries(EVIDENCE.map((item) => [item.id, item]))
);
export const EVIDENCE_IDS = Object.freeze(EVIDENCE.map((item) => item.id));

/**
 * The clue predicates are deliberately separate from the prose. The test
 * suite enumerates all 256 (4^4) answers and checks the exact solution and
 * the safe's role in eliminating the second suspect.
 */
export const CLUE_TESTS = Object.freeze({
  clock: (a) => a.time === '2240',
  patrol: (a) => a.time === '2240',
  access: (a) => a.location === 'workshop',
  case: (a) => a.method !== 'badge' && a.method !== 'key',
  key: (a) => a.method !== 'key',
  roster: (a) => a.suspect !== 'curator' && a.suspect !== 'guard',
  safe: (a) => a.suspect === 'conservator' && a.method === 'seal',
  bench: (a) => a.method !== 'power'
});

export function allCandidates() {
  const list = [];
  for (const suspect of CATEGORIES.suspect.options) {
    for (const location of CATEGORIES.location.options) {
      for (const time of CATEGORIES.time.options) {
        for (const method of CATEGORIES.method.options) {
          list.push({
            suspect: suspect.id,
            location: location.id,
            time: time.id,
            method: method.id
          });
        }
      }
    }
  }
  return list;
}

export function solveWith(evidenceIds = EVIDENCE_IDS) {
  const tests = evidenceIds
    .map((id) => CLUE_TESTS[id])
    .filter(Boolean);
  return allCandidates().filter((candidate) => tests.every((test) => test(candidate)));
}

export function optionLabel(category, id) {
  return CATEGORIES[category]?.options.find((option) => option.id === id)?.label ?? id;
}

export function isCorrectAnswer(answer) {
  return (
    Boolean(answer) &&
    Object.keys(CATEGORIES).every((key) => answer[key] === SOLUTION[key])
  );
}

export class DeductionGame {
  constructor() {
    this.reset();
  }

  get collectedCount() {
    return this.collected.length;
  }

  get totalEvidence() {
    return EVIDENCE.length;
  }

  reset() {
    this.mode = 'title';
    this.collected = [];
    this.safeUnlocked = false;
    this.attempts = 0;
    this.lastAnswer = null;
    this.feedback = null;
    this.startedAt = null;
    this.solvedAt = null;
    return this.snapshot();
  }

  start() {
    if (this.mode === 'title') {
      this.mode = 'investigating';
      this.startedAt = Date.now();
    }
    return this.snapshot();
  }

  collect(id) {
    if (!EVIDENCE_BY_ID[id]) throw new Error(`Unknown evidence: ${id}`);
    if (this.collected.includes(id)) return false;
    this.collected.push(id);
    return true;
  }

  hasEvidence(id) {
    return this.collected.includes(id);
  }

  openSafe(code) {
    const ok = String(code) === SAFE_CODE;
    if (ok) this.safeUnlocked = true;
    return ok;
  }

  canAccuse() {
    return this.mode === 'investigating' && this.collected.length === EVIDENCE.length;
  }

  submit(answer) {
    if (this.mode === 'solved') return { ok: false, reason: 'already-solved' };
    if (!this.canAccuse()) return { ok: false, reason: 'evidence-incomplete' };

    const normalized = {};
    for (const key of Object.keys(CATEGORIES)) {
      const value = answer?.[key];
      if (!CATEGORIES[key].options.some((option) => option.id === value)) {
        return { ok: false, reason: `invalid-${key}` };
      }
      normalized[key] = value;
    }

    this.attempts += 1;
    this.lastAnswer = normalized;
    const correct = isCorrectAnswer(normalized);
    if (correct) {
      this.mode = 'solved';
      this.solvedAt = Date.now();
      this.feedback = 'solved';
    } else {
      this.feedback = 'contradiction';
    }
    return { ok: true, correct, attempts: this.attempts };
  }

  snapshot() {
    return {
      mode: this.mode,
      collected: [...this.collected],
      collectedCount: this.collected.length,
      totalEvidence: EVIDENCE.length,
      safeUnlocked: this.safeUnlocked,
      attempts: this.attempts,
      canAccuse: this.canAccuse(),
      lastAnswer: this.lastAnswer ? { ...this.lastAnswer } : null,
      feedback: this.feedback
    };
  }
}
