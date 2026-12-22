/* Lab 06 - FET Bias & Q-Point Analyzer
 * Supports EE01-EE09 (JFET, d-MOSFET, e-MOSFET; Fixed/Self/Voltage-Divider/Feedback)
 * Units: V, kOhm, mA, mA/V^2 (so mA*kOhm = V). RG shown in MOhm (informational).
 */
(() => {
  'use strict';

  // -------------------- Presets (EE01-EE09) --------------------
  const PRESETS = {
    EE01: { case:'EE01', device:'jfet', bias:'fixed',   VDD:16, VG:-2,  RD:2,   RS:0,   RG:1, R1:0, R2:0, IDSS:8, VP:-4, VT:2, K:0.5,
      note:'JFET Fixed Bias (ตัวอย่างอ้างอิง): ตั้ง VGS โดยตรงจากแหล่งจ่าย gate' },
    EE02: { case:'EE02', device:'jfet', bias:'self',    VDD:15, VG:0,   RD:2,   RS:1,   RG:1, R1:0, R2:0, IDSS:8, VP:-4, VT:2, K:0.5,
      note:'JFET Self-Bias: VDD=15V, RD=2k, RS=1k, IDSS=8mA, VP=-4V (ค่าตามใบงาน)' },
    EE03: { case:'EE03', device:'jfet', bias:'divider', VDD:15, VG:0,   RD:1,   RS:1,   RG:1, R1:400, R2:100, IDSS:8, VP:-4, VT:2, K:0.5,
      note:'JFET Voltage-Divider: VDD=15V, RD=1k, RS=1k, R1=400k, R2=100k, IDSS=8mA, VP=-4V' },
    EE04: { case:'EE04', device:'dmos', bias:'fixed',   VDD:15, VG:1,   RD:0.5, RS:0,   RG:1, R1:0, R2:0, IDSS:8, VP:-4, VT:2, K:0.5,
      note:'d-MOSFET Fixed Bias: VDD=15V, RD=0.5k, RS=0, VG=+1V, IDSS=8mA, VP=-4V (VGS บวกได้)' },
    EE05: { case:'EE05', device:'dmos', bias:'self',    VDD:18, VG:0,   RD:2,   RS:0.6, RG:1, R1:0, R2:0, IDSS:8, VP:-4, VT:2, K:0.5,
      note:'d-MOSFET Self-Bias (ตัวอย่างอ้างอิง): ใช้ RS สร้าง VGS ลบจากกระแส drain' },
    EE06: { case:'EE06', device:'dmos', bias:'divider', VDD:15, VG:0,   RD:0.5, RS:0.2, RG:1, R1:400, R2:100, IDSS:8, VP:-4, VT:2, K:0.5,
      note:'d-MOSFET Voltage-Divider: VDD=15V, RD=0.5k, RS=0.2k, R1=400k, R2=100k' },
    EE07: { case:'EE07', device:'emos', bias:'fixed',   VDD:15, VG:4,   RD:2,   RS:0,   RG:1, R1:0, R2:0, IDSS:8, VP:-4, VT:2, K:1.0,
      note:'e-MOSFET Fixed Bias: VDD=15V, RD=2k, VG=+4V, VT=2V, K=1 mA/V^2' },
    EE08: { case:'EE08', device:'emos', bias:'divider', VDD:15, VG:0,   RD:2,   RS:0.5, RG:1, R1:200, R2:100, IDSS:8, VP:-4, VT:2, K:0.5,
      note:'e-MOSFET Voltage-Divider: VDD=15V, RD=2k, RS=0.5k, R1=200k, R2=100k, VT=2V, K=0.5' },
    EE09: { case:'EE09', device:'emos', bias:'feedback',VDD:12, VG:0,   RD:2,   RS:0,   RG:10,R1:0, R2:0, IDSS:8, VP:-4, VT:2, K:1.0,
      note:'e-MOSFET Drain-Feedback: VDD=12V, RD=2k, RG to drain, VT=2V, K=1 mA/V^2 (VG≈VD)' }
  };

  const BIAS_OPTIONS = {
    jfet: [
      { value:'fixed',   label:'Fixed Bias (EE01)' },
      { value:'self',    label:'Self-Bias (EE02)' },
      { value:'divider', label:'Voltage-Divider Bias (EE03)' }
    ],
    dmos: [
      { value:'fixed',   label:'Fixed Bias (EE04)' },
      { value:'self',    label:'Self-Bias (EE05)' },
      { value:'divider', label:'Voltage-Divider Bias (EE06)' }
    ],
    emos: [
      { value:'fixed',    label:'Fixed Bias (EE07)' },
      { value:'divider',  label:'Voltage-Divider Bias (EE08)' },
      { value:'feedback', label:'Drain-to-Gate Feedback Bias (EE09)' }
    ]
  };

  // Which params are active per bias. Others are shown but disabled/dimmed.
  function activeParams(device, bias) {
    const base = ['VDD','RD'];
    const dev = (device === 'emos') ? ['VT','K'] : ['IDSS','VP'];
    const map = {
      fixed:    [...base, 'RS', 'VG', ...dev],
      self:     [...base, 'RS', 'RG', ...dev],
      divider:  [...base, 'RS', 'R1', 'R2', ...dev],
      feedback: [...base, 'RS', 'RG', ...dev]
    };
    return new Set(map[bias] || [...base, ...dev]);
  }

  // -------------------- DOM helpers --------------------
  const $ = (id) => document.getElementById(id);
  const els = {
    deviceType: $('deviceType'),
    biasMethod: $('biasMethod'),
    presetCase: $('presetCase'),
    loadPresetBtn: $('loadPresetBtn'),
    calcBtn: $('calcBtn'),
    resetBtn: $('resetBtn'),
    autoUpdate: $('autoUpdate'),
    statusBanner: $('statusBanner'),
    summaryTable: $('summaryTable'),
    checksList: $('checksList'),
    equationText: $('equationText'),
    transferCanvas: $('transferCanvas'),
    loadlineCanvas: $('loadlineCanvas'),
    transferCaption: $('transferCaption'),
    loadlineCaption: $('loadlineCaption'),
    schematicSvg: $('schematicSvg')
  };
  const paramIds = ['VDD','VG','RD','RS','RG','R1','R2','IDSS','VP','VT','K'];

  function num(id) {
    const v = parseFloat($(id).value);
    return Number.isFinite(v) ? v : NaN;
  }
  function fmt(v, digits=3) {
    if (!Number.isFinite(v)) return '—';
    const fixed = v.toFixed(digits);
    // trim trailing zeros but keep at least one decimal
    return fixed.replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'');
  }
  function fmtSmart(v) {
    if (!Number.isFinite(v)) return '—';
    const a = Math.abs(v);
    if (a !== 0 && (a >= 10000 || a < 0.001)) return v.toExponential(3);
    return fmt(v, 4);
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  // -------------------- UI wiring --------------------
  function populateBiasOptions() {
    const dev = els.deviceType.value;
    const prev = els.biasMethod.value;
    els.biasMethod.innerHTML = '';
    for (const opt of (BIAS_OPTIONS[dev] || [])) {
      const o = document.createElement('option');
      o.value = opt.value;
      o.textContent = opt.label;
      els.biasMethod.appendChild(o);
    }
    // keep selection when possible
    if ([...els.biasMethod.options].some(o => o.value === prev)) {
      els.biasMethod.value = prev;
    }
    syncPresetDropdown();
  }

  function syncPresetDropdown() {
    const dev = els.deviceType.value;
    const bias = els.biasMethod.value;
    const current = els.presetCase.value;
    els.presetCase.innerHTML = '<option value="">— เลือก preset เพื่อเติมค่าตัวอย่าง —</option>';
    for (const [k,p] of Object.entries(PRESETS)) {
      const o = document.createElement('option');
      o.value = k;
      o.textContent = `${k} · ${deviceLabel(p.device)} · ${biasLabel(p.bias)}`;
      if (p.device === dev && p.bias === bias) o.textContent += ' (แนะนำ)';
      els.presetCase.appendChild(o);
    }
    if ([...els.presetCase.options].some(o => o.value === current)) els.presetCase.value = current;
    // auto-select matching preset
    const match = Object.values(PRESETS).find(p => p.device===dev && p.bias===bias);
    if (match && !current) els.presetCase.value = match.case;
  }

  function deviceLabel(d){ return ({jfet:'JFET', dmos:'d-MOSFET', emos:'e-MOSFET'})[d]||d; }
  function biasLabel(b){ return ({fixed:'Fixed Bias', self:'Self-Bias', divider:'Voltage-Divider', feedback:'Drain-Feedback'})[b]||b; }

  function updateParamVisibility() {
    const active = activeParams(els.deviceType.value, els.biasMethod.value);
    for (const id of paramIds) {
      const wrap = document.querySelector(`[data-param="${id}"]`);
      const input = $(id);
      if (!wrap) continue;
      const on = active.has(id);
      wrap.classList.toggle('disabled', !on);
      input.disabled = !on;
    }
    // RG hint only for self/feedback
    const bias = els.biasMethod.value;
    const rgHint = document.querySelector('[data-param="RG"] .field-hint');
    if (rgHint) rgHint.textContent = (bias === 'feedback')
      ? 'Gate→Drain feedback (I_G≈0, DC drop น้อยมาก)'
      : 'Gate resistor (DC: I_G≈0)';
  }

  function applyPreset(key) {
    const p = PRESETS[key];
    if (!p) return;
    els.deviceType.value = p.device;
    populateBiasOptions();
    els.biasMethod.value = p.bias;
    syncPresetDropdown();
    els.presetCase.value = key;
    for (const id of paramIds) { if (p[id] !== undefined) $(id).value = p[id]; }
    updateParamVisibility();
    renderSchematic();
    renderEquations();
    calculateAndRender();
  }

  function readInputs() {
    const device = els.deviceType.value;
    const bias = els.biasMethod.value;
    const inp = { device, bias };
    for (const id of paramIds) inp[id] = num(id);
    inp.active = activeParams(device, bias);
    return inp;
  }

  // -------------------- Math / model --------------------
  function quadSolvePhysical(a,b,c, pred) {
    // solve a*x^2 + b*x + c = 0, return root satisfying pred, else null
    if (Math.abs(a) < 1e-12) {
      if (Math.abs(b) < 1e-12) return null;
      const x = -c/b; return pred(x) ? x : null;
    }
    const D = b*b - 4*a*c;
    if (D < -1e-9) return null;
    const Ds = Math.sqrt(Math.max(0,D));
    const r1 = (-b + Ds)/(2*a);
    const r2 = (-b - Ds)/(2*a);
    const cands = [r1,r2].filter(pred);
    if (cands.length === 1) return cands[0];
    if (cands.length === 2) {
      // prefer the one with smaller |ID-like magnitude| by choosing closer to 0 for VGS-root contexts handled by caller
      return cands[0];
    }
    return null;
  }

  function compute() {
    const inp = readInputs();
    const {device, bias, VDD, VG, RD, RS, RG, R1, R2, IDSS, VP, VT, K} = inp;
    const checks = [];
    const notes = [];
    let fatal = null;

    const addCheck = (ok, label, detail, level='info') => checks.push({ok, label, detail, level});
    const isPos = (v) => Number.isFinite(v) && v > 0;
    const isNonNeg = (v) => Number.isFinite(v) && v >= 0;
    const finite = (v) => Number.isFinite(v);

    // Basic validation
    const need = (name, cond, msg) => { if (!cond) { fatal = fatal || msg; addCheck(false, name, msg, 'bad'); } };
    need('VDD', isPos(VDD), 'VDD ต้องมากกว่า 0 V');
    need('RD', isPos(RD), 'RD ต้องมากกว่า 0 kΩ');
    if (bias === 'self' || bias === 'divider' || (bias === 'fixed' && RS > 0) || (bias === 'feedback' && RS > 0)) {
      // RS may be 0 in fixed/feedback; but if used and negative that's bad
    }
    if (!isNonNeg(RS)) { need('RS', false, 'RS ต้องไม่ติดลบ (kΩ)'); }
    if (bias === 'divider') {
      need('R1', isPos(R1), 'R1 ต้องมากกว่า 0 kΩ สำหรับ Voltage Divider');
      need('R2', isPos(R2), 'R2 ต้องมากกว่า 0 kΩ สำหรับ Voltage Divider');
    }
    if (bias === 'self' || bias === 'feedback') {
      need('RG', isPos(RG), 'RG ต้องมากกว่า 0 MΩ (ใช้แสดง/ยืนยันว่า I_G≈0)');
    }
    if (bias === 'fixed') {
      need('VG', finite(VG), 'VG/VGG ต้องเป็นตัวเลข (V)');
    }

    if (device === 'jfet' || device === 'dmos') {
      need('IDSS', isPos(IDSS), 'IDSS ต้องมากกว่า 0 mA');
      need('VP', finite(VP) && VP < 0, 'VP (VGS(off)) สำหรับ N-channel JFET/d-MOSFET ต้องเป็นค่าลบ (เช่น -4 V)');
      if (device === 'jfet' && bias === 'fixed' && VG > 0) {
        need('VGS range', false, 'JFET N-channel (Fixed Bias): ไม่ควรใช้ VGS เป็นบวก เพราะ gate-channel จะ forward bias (อยู่นอกแบบจำลอง Shockley ที่ใช้)');
      }
    } else {
      need('VT', finite(VT), 'VT ต้องเป็นตัวเลข (V)');
      if (VT <= 0) addCheck(false,'VT sign','VT <= 0 ไม่ปกติสำหรับ n-channel enhancement (ตรวจสอบค่า)', 'warn');
      else addCheck(true,'VT',`VT = ${fmt(VT)} V (ต้องมี VGS > VT เพื่อให้ MOSFET นำกระแส)`);
      need('K', isPos(K), 'K ต้องมากกว่า 0 (mA/V²)');
    }

    if (fatal) {
      return { inp, fatal, checks, notes, status:'INVALID', statusLevel:'bad' };
    }

    // Device current model
    function idFromVgs(vgs) {
      if (device === 'emos') {
        if (vgs <= VT) return { id: 0, regionNote: 'Cutoff (VGS <= VT)' };
        const id = K * Math.pow(vgs - VT, 2);
        return { id, regionNote: 'Square-law (Saturation model)' };
      } else {
        // JFET/d-MOSFET Shockley
        if (device === 'jfet' && vgs > 0) return { id: NaN, regionNote: 'นอกช่วง (JFET VGS>0)' };
        // depletion can go above 0; but still physically limited by device; warn later
        if (vgs <= VP) return { id: 0, regionNote: 'Cutoff (VGS <= VP)' };
        const id = IDSS * Math.pow(1 - vgs/VP, 2);
        return { id, regionNote: 'Shockley model' };
      }
    }

    // Solve for VGSQ, IDQ based on bias
    let VGSQ = NaN, IDQ = NaN, VGQ = NaN, VSQ = NaN, VDq = NaN, VDSQ = NaN;
    let solveNote = '';

    if (bias === 'fixed') {
      VGQ = VG;
      if (RS === 0) {
        VSQ = 0;
        VGSQ = VGQ - VSQ;
        const r = idFromVgs(VGSQ);
        IDQ = r.id;
        solveNote = `Fixed bias (RS=0): VGS = VG - VS = ${fmt(VGQ)} - 0 = ${fmt(VGSQ)} V`;
      } else {
        // Fixed gate voltage with source resistor: VGS = VG - ID*RS
        if (device === 'emos') {
          const a = K;
          const bq = (1/RS) - 2*K*VT;
          const cq = K*VT*VT - VGQ/RS;
          const root = quadSolvePhysical(a,bq,cq, x => x > VT - 1e-9 && x <= VGQ + 1e-6);
          if (root === null) {
            if (VGQ <= VT) { VGSQ = VGQ; IDQ = 0; solveNote = `Fixed bias: VG (${fmt(VGQ)} V) <= VT -> Cutoff`; }
            else { VGSQ = NaN; IDQ = NaN; solveNote = 'ไม่พบรากที่ถูกต้องสำหรับ Fixed bias + RS (e-MOSFET)'; }
          } else {
            VGSQ = root; IDQ = K*Math.pow(VGSQ-VT,2); solveNote = `Fixed bias: VG=${fmt(VGQ)} V, VGS = VG - ID*RS (มี RS=${fmt(RS)} kΩ)`;
          }
        } else {
          const a = IDSS/(VP*VP);
          const bq = (-2*IDSS/VP) + (1/RS);
          const cq = IDSS - (VGQ/RS);
          const D = bq*bq - 4*a*cq;
          let root = null;
          if (D >= -1e-9) {
            const Ds = Math.sqrt(Math.max(0,D));
            const roots = [(-bq+Ds)/(2*a), (-bq-Ds)/(2*a)];
            const pred = (x) => device === 'jfet' ? (x > VP+1e-9 && x < 0.0001) : (x > VP+1e-9 && x <= VGQ + 1e-6);
            const valid = roots.filter(pred);
            if (valid.length) {
              if (device === 'jfet') root = valid.sort((x,y)=>Math.abs(x)-Math.abs(y))[0];
              else {
                const ok = valid.filter(x => (VGQ-x) >= -1e-6);
                root = (ok.length?ok:valid).sort((p,q)=>Math.abs(p)-Math.abs(q))[0];
              }
            }
          }
          if (root === null) { VGSQ = NaN; IDQ = NaN; solveNote = 'ไม่พบราก Fixed bias + RS ในช่วงโมเดล'; }
          else { VGSQ = root; IDQ = idFromVgs(VGSQ).id; solveNote = `Fixed bias: VG=${fmt(VGQ)} V, VGS = VG - ID*RS (มี RS=${fmt(RS)} kΩ)`; }
        }
        VSQ = Number.isFinite(IDQ) ? IDQ*RS : NaN;
      }
    }
    else if (bias === 'self') {
      VGQ = 0; // RG to ground, IG~0
      // VGS = -ID*RS
      if (RS === 0) {
        VGSQ = 0; IDQ = idFromVgs(0).id; VSQ = 0; solveNote = 'RS=0 ทำให้กลายเป็นกรณี source grounded (VGS=0)';
      } else if (device === 'emos') {
        // K*(VGS-VT)^2 = -VGS/RS, with VGS>VT
        // K*VGS^2 + (1/RS - 2K*VT)*VGS + K*VT^2 = 0
        const a = K;
        const b = (1/RS) - 2*K*VT;
        const c = K*VT*VT;
        const root = quadSolvePhysical(a,b,c, x => x > VT - 1e-9 && x <= VDD + 1);
        if (root === null) {
          // could be cutoff
          const vgsTry = -0; // check cutoff: need VGS <= VT, but self-bias gives VGS = -ID*RS <=0
          VGSQ = 0; IDQ = 0; solveNote = 'Self-bias กับ e-MOSFET: ไม่พบรากที่ VGS>VT (วงจรนี้มักทำให้ VGS<=0 จึง cutoff)';
        } else {
          VGSQ = root; IDQ = K*Math.pow(VGSQ - VT,2);
          solveNote = 'Self-bias: VG≈0, VGS = -ID*RS แก้ร่วมกับสมการ e-MOSFET';
        }
      } else {
        // Shockley: IDSS*(1 - VGS/VP)^2 = -VGS/RS
        // Let x = VGS. IDSS*(1 - 2x/VP + x^2/VP^2) + x/RS = 0
        const a = IDSS/(VP*VP);
        const b = (-2*IDSS/VP) + (1/RS);
        const c = IDSS;
        const lo = Math.min(VP, 0) - 1e-6;
        const hi = Math.max(VP, 0) + 1e-6; // allow slightly above 0 for dmos but physical root chosen below
        const pred = (x) => {
          if (device === 'jfet') return x >= VP - 1e-9 && x <= 1e-9;
          return x >= VP - 1e-9 && x <= Math.max(0, VDD); // dmos can be positive
        };
        const root = quadSolvePhysical(a,b,c,pred);
        // choose physical root: for JFET in (VP,0), for dmos prefer (VP, VDD) but meaningful
        if (root !== null) {
          VGSQ = root;
          // if quadratic gave two, quadSolvePhysical returned first; handle explicitly
          const D = b*b - 4*a*c;
          if (D >= 0) {
            const Ds = Math.sqrt(Math.max(0,D));
            const roots = [(-b+Ds)/(2*a), (-b-Ds)/(2*a)].filter(pred);
            // prefer root closest to mid range that is physically sensible: for self-bias usually between VP and 0
            const preferred = roots.filter(x => x <= 0.0001).sort((x,y)=>Math.abs(x)-Math.abs(y));
            if (device === 'jfet') {
              const inRange = roots.filter(x => x > VP+1e-9 && x < -1e-9);
              VGSQ = inRange.length ? inRange.sort((x,y)=>Math.abs(x)-Math.abs(y))[0] : (preferred[0] ?? roots[0] ?? root);
            } else {
              // dmos self-bias usually gives negative VGS (since VS positive)
              const neg = roots.filter(x => x >= VP+1e-9 && x <= 0.0001);
              VGSQ = neg.length ? neg.sort((x,y)=>Math.abs(x)-Math.abs(y))[0] : (roots[0] ?? root);
            }
          }
          const r = idFromVgs(VGSQ);
          IDQ = r.id;
          solveNote = 'Self-bias: VG≈0, VGS = -ID*RS ตัดกับ Shockley curve';
        } else {
          VGSQ = NaN; IDQ = NaN; solveNote = 'ไม่พบรากสมการ Self-bias ในช่วงที่โมเดลรองรับ';
        }
      }
      if (Number.isFinite(IDQ)) VSQ = IDQ * RS; else VSQ = NaN;
      if (Number.isFinite(VGSQ)) { /* VGQ already 0 */ }
    }
    else if (bias === 'divider') {
      VGQ = VDD * (R2 / (R1 + R2));
      // VGS = VG - ID*RS
      if (RS === 0) {
        VGSQ = VGQ; IDQ = idFromVgs(VGSQ).id; VSQ = 0;
        solveNote = `Voltage divider: VG=${fmt(VGQ)} V, RS=0 จึง VGS=VG`;
      } else if (device === 'emos') {
        // ID = K(VGS-VT)^2 = (VG - VGS)/RS
        // K*VGS^2 + (1/RS - 2K*VT)*VGS + (K*VT^2 - VG/RS) = 0
        const a = K;
        const b = (1/RS) - 2*K*VT;
        const c = K*VT*VT - VGQ/RS;
        const D = b*b - 4*a*c;
        let root = null;
        if (D >= -1e-9) {
          const Ds = Math.sqrt(Math.max(0,D));
          const roots = [(-b+Ds)/(2*a), (-b-Ds)/(2*a)].filter(x => x > VT - 1e-9);
          // physical: resulting ID >=0 and VS <= VG reasonably
          root = roots.length ? roots.sort((x,y)=>x-y)[roots.length-1] : null; // larger VGS usually valid? check both
          // prefer root that gives ID >=0 and VDS sensible later; choose the one with smaller ID first? actually larger VGS means larger ID.
          if (roots.length === 2) {
            // pick root that is <= VG (VS>=0) and gives valid region; prefer smaller ID (more conservative)
            const valid = roots.filter(x => x <= VGQ + 1e-6);
            root = valid.length ? valid[0] : roots[0];
          }
        }
        if (root === null) {
          // cutoff check
          if (VGQ <= VT) { VGSQ = VGQ; IDQ = 0; solveNote = `VG=${fmt(VGQ)} V <= VT (${fmt(VT)} V) จึง Cutoff`; }
          else { VGSQ = NaN; IDQ = NaN; solveNote = 'ไม่พบรากที่ถูกต้องสำหรับ e-MOSFET voltage divider'; }
        } else {
          VGSQ = root; IDQ = K*Math.pow(VGSQ-VT,2); solveNote = 'Voltage divider: VG=VDD*R2/(R1+R2), VGS=VG-ID*RS ตัดกับ square-law';
        }
      } else {
        // Shockley with divider: IDSS*(1 - VGS/VP)^2 = (VG - VGS)/RS
        // IDSS*(1 -2VGS/VP + VGS^2/VP^2) - VG/RS + VGS/RS = 0
        const a = IDSS/(VP*VP);
        const b = (-2*IDSS/VP) + (1/RS);
        const c = IDSS - (VGQ/RS);
        const D = b*b - 4*a*c;
        let root = null;
        if (D >= -1e-9) {
          const Ds = Math.sqrt(Math.max(0,D));
          const roots = [(-b+Ds)/(2*a), (-b-Ds)/(2*a)];
          const pred = (x) => {
            if (device === 'jfet') return x > VP+1e-9 && x < 0.0001;
            return x > VP+1e-9 && x <= VGQ + 1e-6;
          };
          const valid = roots.filter(pred);
          if (device === 'jfet') {
            root = valid.length ? valid.sort((x,y)=>Math.abs(x)-Math.abs(y))[0] : null;
          } else {
            // dmos: allow positive VGS but must be physically sensible (ID not absurd). Prefer root giving ID <= IDSS*? not strictly; choose root with smaller |ID|.
            const cand = valid.length ? valid : roots.filter(x=>x>VP);
            if (cand.length === 2) {
              // pick one giving smaller ID magnitude / closer to expected
              const scored = cand.map(x => ({x, id: IDSS*Math.pow(1-x/VP,2)})).filter(o=>Number.isFinite(o.id)&&o.id>=0);
              scored.sort((p,q)=>p.id-q.id);
              root = scored.length ? scored[0].x : cand[0];
              // but also ensure VGS <= VG (source not below ground excessively) -> VS >=0
              const ok = scored.filter(o => (VGQ - o.x) >= -1e-6);
              if (ok.length) root = ok[0].x;
            } else {
              root = cand[0] ?? null;
            }
          }
        }
        if (root === null) { VGSQ = NaN; IDQ = NaN; solveNote = 'ไม่พบรากสมการ Voltage-Divider ในช่วงที่โมเดลรองรับ'; }
        else { VGSQ = root; IDQ = idFromVgs(VGSQ).id; solveNote = 'Voltage divider: VG=VDD*R2/(R1+R2), VGS=VG-ID*RS ตัดกับ Shockley curve'; }
      }
      if (Number.isFinite(IDQ) && Number.isFinite(VGSQ)) VSQ = VGQ - VGSQ; else VSQ = NaN;
    }
    else if (bias === 'feedback') {
      // Drain-to-gate feedback. IG ~ 0 => VG ≈ VD = VDD - ID*RD.
      // With source resistor: VS=ID*RS, VGS = VG-VS = VDD - ID*(RD+RS), VDS = VDD - ID*(RD+RS) (=VGS when RS=0? no, VDS=VD-VS=VGS here).
      const Rtot = RD + RS;
      if (device === 'emos') {
        // K(VGS-VT)^2 = (VDD - VGS)/Rtot  (from VGS = VDD - ID*Rtot)
        const a = K;
        const bq = (1/Rtot) - 2*K*VT;
        const cq = K*VT*VT - VDD/Rtot;
        const D = bq*bq - 4*a*cq;
        let root = null;
        if (D >= -1e-9) {
          const Ds = Math.sqrt(Math.max(0,D));
          const roots = [(-bq+Ds)/(2*a), (-bq-Ds)/(2*a)].filter(x => x > VT - 1e-9 && x <= VDD + 1e-6);
          if (roots.length === 2) {
            root = roots.sort((x,y)=>x-y)[0]; // smaller VGS / smaller ID
          } else root = roots[0] ?? null;
        }
        if (root === null) {
          if (VDD <= VT) { VGSQ = VDD; IDQ = 0; VSQ = 0; VDq = VDD; VGQ = VDD; solveNote = 'VDD <= VT: VGS=VDD ไม่ถึง VT -> Cutoff (ID≈0)'; }
          else { VGSQ = NaN; IDQ = NaN; solveNote = 'ไม่พบรากที่ถูกต้องสำหรับ Drain-feedback (e-MOSFET)'; }
        } else {
          VGSQ = root; IDQ = K*Math.pow(VGSQ-VT,2);
          solveNote = (RS===0)
            ? 'Drain-feedback (RS=0): IG≈0 => VG=VD, VGS=VDD-ID*RD ตัดกับ square-law'
            : 'Drain-feedback: IG≈0 => VG=VD, VGS=VG-VS=VDD-ID*(RD+RS) ตัดกับ square-law';
        }
      } else {
        // generic Shockley feedback: IDSS*(1-VGS/VP)^2 = (VDD - VGS)/Rtot
        const a = IDSS/(VP*VP);
        const bfb = (-2*IDSS/VP) + (1/Rtot);
        const cfb = IDSS - VDD/Rtot;
        const D = bfb*bfb - 4*a*cfb;
        let root = null;
        if (D >= -1e-9) {
          const Ds = Math.sqrt(Math.max(0,D));
          const roots = [(-bfb+Ds)/(2*a), (-bfb-Ds)/(2*a)];
          const pred = (x)=> device==='jfet' ? (x>VP+1e-9 && x<0.0001) : (x>VP+1e-9 && x<=VDD+1e-6);
          const valid = roots.filter(pred);
          root = valid.length ? valid.sort((x,y)=>Math.abs(x)-Math.abs(y))[0] : null;
        }
        if (root===null){ VGSQ=NaN; IDQ=NaN; solveNote='ไม่พบราก Drain-feedback ในช่วงโมเดล'; }
        else { VGSQ=root; IDQ=idFromVgs(VGSQ).id; solveNote='Drain-feedback: VGS=VDD-ID*(RD+RS) ตัดกับ Shockley'; }
      }
      if (Number.isFinite(IDQ)) {
        VSQ = IDQ * RS;
        VDq = VDD - IDQ * RD;
        VGQ = VDq; // IG≈0
      } else { VSQ = NaN; VDq = NaN; VGQ = NaN; }
    }

    // Node voltages / load line
    if (Number.isFinite(IDQ)) {
      if (!(bias === 'feedback' && Number.isFinite(VDq))) {
        VDq = VDD - IDQ * RD;
      }
      if (!Number.isFinite(VSQ)) {
        if (bias === 'fixed') VSQ = 0;
        else if (bias === 'divider') VSQ = VGQ - VGSQ;
        else if (bias === 'self') VSQ = -VGSQ;
        else if (bias === 'feedback') VSQ = 0;
      }
      VDSQ = VDq - VSQ;
      if (!Number.isFinite(VGQ)) {
        if (bias === 'fixed') VGQ = VG;
        else if (bias === 'self') VGQ = 0;
        else if (bias === 'divider') VGQ = VDD*(R2/(R1+R2));
        else if (bias === 'feedback') VGQ = VDq;
      }
    }

    // Checks
    if (Number.isFinite(VGQ)) addCheck(true,'V_G',`V_G = ${fmt(VGQ,4)} V`);
    if (Number.isFinite(VSQ)) addCheck(true,'V_S',`V_S = ${fmt(VSQ,4)} V`);
    if (Number.isFinite(VDq)) addCheck(true,'V_D',`V_D = ${fmt(VDq,4)} V`);

    let status = 'OK';
    let statusLevel = 'ok';
    let statusMsg = '';

    if (!Number.isFinite(IDQ) || !Number.isFinite(VGSQ)) {
      status = 'NO VALID SOLUTION';
      statusLevel = 'bad';
      statusMsg = 'ไม่พบจุดตัดที่เป็นรากทางฟิสิกส์ในช่วงที่แบบจำลองรองรับ';
      addCheck(false,'Physical root','ไม่พบคำตอบที่ใช้ได้ (ตรวจพารามิเตอร์/ช่วงโมเดล)','bad');
    } else {
      addCheck(true,'Q-point solution',`พบคำตอบจากสมการร่วม: IDQ=${fmtSmart(IDQ)} mA, VGSQ=${fmtSmart(VGSQ)} V`);
      // device-specific checks
      if (device === 'emos') {
        if (VGSQ <= VT + 1e-9 || IDQ <= 1e-9) {
          status = 'CUTOFF';
          statusLevel = 'warn';
          statusMsg = `VGSQ (${fmt(VGSQ)} V) ≤ VT (${fmt(VT)} V) หรือ IDQ≈0 → อุปกรณ์อยู่ในภาวะ Cutoff (ไม่ใช่จุด bias นำกระแสตาม square-law)`;
          addCheck(false,'Cutoff condition',`VGSQ <= VT → IDQ ประมาณ 0 mA (Cutoff)`, 'warn');
        } else {
          addCheck(true,'Above threshold',`VGSQ (${fmt(VGSQ)} V) > VT (${fmt(VT)} V)`);
        }
      } else {
        if (IDQ <= 1e-9 || VGSQ <= VP + 1e-9) {
          status = 'CUTOFF';
          statusLevel = 'warn';
          statusMsg = `VGSQ (${fmt(VGSQ)} V) ≤ VP (${fmt(VP)} V) → Cutoff (IDQ≈0)`;
          addCheck(false,'Cutoff condition','VGSQ <= VP → IDQ ≈ 0 mA','warn');
        } else {
          addCheck(true,'Shockley range',`VGSQ อยู่ในช่วงใช้งานของ Shockley (>${fmt(VP)} V)`);
        }
        if (device === 'jfet' && VGSQ > 1e-6) {
          status = 'INVALID (MODEL)';
          statusLevel = 'bad';
          statusMsg = 'JFET N-channel ไม่ควรมี VGS เป็นบวก (gate junction forward bias) — ผลนี้อยู่นอกแบบจำลอง Shockley ที่ใช้';
          addCheck(false,'JFET gate limit','VGSQ > 0 ไม่ถูกต้องสำหรับ JFET N-channel','bad');
        }
        if (device === 'dmos' && VGSQ > 0) {
          addCheck(true,'Depletion mode note','VGSQ > 0 ได้สำหรับ d-MOSFET (enhancement of depletion device) แต่ควรตรวจว่าค่ายังสมเหตุสมผล','info');
        }
      }

      // Saturation/region check
      if (Number.isFinite(VDSQ)) {
        if (device === 'emos') {
          const vdsSat = VGSQ - VT;
          if (VDSQ < 0) {
            status = 'INVALID (VDS < 0)';
            statusLevel = 'bad';
            statusMsg = `VDSQ (${fmt(VDSQ)} V) < 0 ไม่เป็นไปได้สำหรับ bias นี้ (ตรวจค่า VDD/RD/RS)`;
            addCheck(false,'VDS sign','VDSQ < 0 V','bad');
          } else if (VDSQ + 1e-9 < vdsSat) {
            if (status !== 'CUTOFF') { status = 'NOT SATURATION'; statusLevel = 'warn'; }
            statusMsg = `VDSQ (${fmt(VDSQ)} V) < VGSQ-VT (${fmt(vdsSat)} V) → อาจอยู่นอก saturation (triode/ohmic) แบบจำลอง square-law saturation ไม่รับรองผลนี้`;
            addCheck(false,'Saturation check',`ต้องมี VDS >= VGS - VT (${fmt(vdsSat)} V) แต่ได้ ${fmt(VDSQ)} V`, 'warn');
          } else {
            addCheck(true,'Saturation check',`VDSQ (${fmt(VDSQ)} V) >= VGSQ - VT (${fmt(vdsSat)} V)`);
          }
        } else {
          const vdsSat = VGSQ - VP; // VP negative
          if (VDSQ < 0) {
            status = 'INVALID (VDS < 0)';
            statusLevel = 'bad';
            statusMsg = `VDSQ (${fmt(VDSQ)} V) < 0 ไม่เป็นไปได้สำหรับ bias นี้ (ตรวจค่า VDD/RD/RS)`;
            addCheck(false,'VDS sign','VDSQ < 0 V','bad');
          } else if (VDSQ + 1e-9 < vdsSat) {
            if (status !== 'CUTOFF') { status = 'NOT SATURATION'; statusLevel = 'warn'; }
            statusMsg = `VDSQ (${fmt(VDSQ)} V) < VGSQ-VP (${fmt(vdsSat)} V) → อยู่นอกช่วง saturation ของแบบจำลอง Shockley จึงไม่รับรองว่าเป็น Q-point ที่ถูกต้อง`;
            addCheck(false,'Saturation check',`ต้องมี VDS >= VGS - VP (${fmt(vdsSat)} V) แต่ได้ ${fmt(VDSQ)} V`, 'warn');
          } else {
            addCheck(true,'Saturation check',`VDSQ (${fmt(VDSQ)} V) >= VGS - VP (${fmt(vdsSat)} V)`);
          }
        }
      }

      if (status === 'OK') {
        statusMsg = 'พบจุดทำงาน Q-point ในช่วงที่แบบจำลองรองรับ (สมการอุปกรณ์ + สมการวงจร + เงื่อนไข region ผ่าน)';
        statusLevel = 'ok';
      }
    }

    return { inp, VGSQ, IDQ, VDSQ, VGQ, VSQ, VDq, status, statusLevel, statusMsg, checks, notes, solveNote, fatal:null };
  }
  // -------------------- Rendering --------------------
  function setText(id, v) { const el=$(id); if(el) el.textContent = v; }

  function renderResults(r) {
    const okNum = (v) => Number.isFinite(v) ? fmtSmart(v) : '—';
    setText('out_IDQ', okNum(r.IDQ));
    setText('out_VGSQ', okNum(r.VGSQ));
    setText('out_VDSQ', okNum(r.VDSQ));
    setText('out_VG', okNum(r.VGQ));
    setText('out_VS', okNum(r.VSQ));
    setText('out_VD', okNum(r.VDq));

    // status
    const b = els.statusBanner;
    b.className = 'status-banner ' + (r.statusLevel || 'info');
    const icon = r.statusLevel === 'ok' ? '✔' : (r.statusLevel === 'warn' ? '⚠' : (r.statusLevel === 'bad' ? '✖' : 'ℹ'));
    b.innerHTML = `<div class="status-icon">${icon}</div><div class="status-body"><div class="status-title">${escapeHtml(r.status || '—')}</div><div class="status-msg">${escapeHtml(r.statusMsg || r.fatal || '')}</div></div>`;

    // summary
    const inp = r.inp;
    const rows = [
      ['Device', deviceLabel(inp.device)],
      ['Bias method', biasLabel(inp.bias) + ` (${caseCode(inp.device, inp.bias) || '—'})`],
      ['VDD', `${fmt(inp.VDD)} V`],
      ['RD / RS', `${fmt(inp.RD)} kΩ / ${fmt(inp.RS)} kΩ`],
    ];
    if (inp.bias === 'fixed') rows.push(['VG (bias)', `${fmt(inp.VG)} V`]);
    if (inp.bias === 'divider') rows.push(['R1 / R2', `${fmt(inp.R1)} kΩ / ${fmt(inp.R2)} kΩ`], ['VG (divider)', Number.isFinite(r.VGQ)?`${fmt(r.VGQ,4)} V`:'—']);
    if (inp.bias === 'feedback') rows.push(['RG', `${fmt(inp.RG)} MΩ (I_G≈0)`]);
    if (inp.device === 'emos') rows.push(['VT / K', `${fmt(inp.VT)} V / ${fmt(inp.K)} mA/V²`]);
    else rows.push(['IDSS / VP', `${fmt(inp.IDSS)} mA / ${fmt(inp.VP)} V`]);
    if (r.solveNote) rows.push(['วิธีแก้', r.solveNote]);

    els.summaryTable.innerHTML = rows.map(([k,v]) => `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`).join('');

    // checks
    els.checksList.innerHTML = (r.checks || []).map(c => {
      const cls = c.level === 'bad' ? 'bad' : (c.level === 'warn' ? 'warn' : (c.ok ? 'ok' : 'warn'));
      const mark = c.ok ? '●' : (c.level === 'bad' ? '●' : '●');
      return `<div class="check ${cls}"><span class="check-dot">${mark}</span><div><div class="check-label">${escapeHtml(c.label)}</div><div class="check-detail">${escapeHtml(c.detail)}</div></div></div>`;
    }).join('');
  }

  function caseCode(device,bias){
    const found = Object.values(PRESETS).find(p=>p.device===device && p.bias===bias);
    return found ? found.case : '';
  }

  function renderEquations() {
    const d = els.deviceType.value;
    const b = els.biasMethod.value;
    let deviceEq = '';
    if (d === 'emos') deviceEq = 'I_D = K (V_{GS} - V_T)^2  ,  V_{GS} > V_T  (ถ้า V_{GS} ≤ V_T → Cutoff, I_D≈0)';
    else deviceEq = 'I_D = I_{DSS} (1 - V_{GS}/V_P)^2  ,  ช่วง Shockley: JFET ใช้ V_P ≤ V_{GS} ≤ 0; d-MOSFET ใช้ V_{GS} ได้ทั้งลบ/ศูนย์/บวก (ตามโมเดล)';

    let biasEq = '';
    if (b === 'fixed') biasEq = 'V_G = V_{GG} (กำหนด),  V_S = I_D*R_S (ถ้า RS=0 → 0),  V_{GS} = V_G - V_S';
    else if (b === 'self') biasEq = 'V_G ≈ 0 (ผ่าน R_G),  V_S = I_D*R_S,  V_{GS} = -I_D*R_S';
    else if (b === 'divider') biasEq = 'V_G = V_{DD} * R_2/(R_1+R_2),  V_S = I_D*R_S,  V_{GS} = V_G - I_D*R_S';
    else if (b === 'feedback') biasEq = 'I_G≈0 → V_G≈V_D,  V_{GS}=V_{DS}=V_{DD}-I_D*R_D (source grounded)';

    const loadEq = 'เส้นโหลด DC (Drain): V_{DS} = V_{DD} - I_D (R_D + R_S)  ⇒  I_D = (V_{DD}-V_{DS})/(R_D+R_S)';
    const region = d === 'emos'
      ? 'เงื่อนไข Saturation (ideal): V_{DS} >= V_{GS} - V_T'
      : 'เงื่อนไข Saturation (Shockley): V_{DS} >= V_{GS} - V_P';

    els.equationText.innerHTML = [
      `<div class="eq-line"><span class="eq-tag">Device</span><span>${escapeHtml(deviceEq)}</span></div>`,
      `<div class="eq-line"><span class="eq-tag">Bias</span><span>${escapeHtml(biasEq)}</span></div>`,
      `<div class="eq-line"><span class="eq-tag">Load line</span><span>${escapeHtml(loadEq)}</span></div>`,
      `<div class="eq-line"><span class="eq-tag">Region</span><span>${escapeHtml(region)}</span></div>`
    ].join('');
  }
  // -------------------- Graphs (Canvas) --------------------
  function setupCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.clientWidth || 600;
    const cssH = Math.round(cssW * (520/760));
    const w = Math.round(cssW * dpr);
    const h = Math.round(cssH * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    return {ctx, w: cssW, h: cssH};
  }

  function niceStep(range, target=6) {
    if (!Number.isFinite(range) || range <= 0) return 1;
    const rough = range / target;
    const pow = Math.pow(10, Math.floor(Math.log10(rough)));
    const frac = rough / pow;
    let nice = 1;
    if (frac <= 1) nice = 1; else if (frac <= 2) nice = 2; else if (frac <= 2.5) nice = 2.5; else if (frac <= 5) nice = 5; else nice = 10;
    return nice * pow;
  }
  function makeTicks(min, max, step) {
    const ticks = [];
    const start = Math.ceil(min/step - 1e-9) * step;
    for (let v=start; v <= max + step*0.5; v += step) {
      const vv = Math.abs(v) < 1e-10 ? 0 : +v.toPrecision(12);
      if (vv >= min - step*0.001 && vv <= max + step*0.001) ticks.push(vv);
    }
    return ticks;
  }

  function drawPlot(canvas, cfg) {
    const {ctx, w, h} = setupCanvas(canvas);
    ctx.clearRect(0,0,w,h);
    const m = {l:62, r:22, t:28, b:50};
    const pw = w - m.l - m.r;
    const ph = h - m.t - m.b;
    const {xMin,xMax,yMin,yMax,xLabel,yLabel,series,annotations,title} = cfg;
    const xStep = niceStep(xMax-xMin, 6);
    const yStep = niceStep(yMax-yMin, 6);
    const xTicks = makeTicks(xMin, xMax, xStep);
    const yTicks = makeTicks(yMin, yMax, yStep);
    const X = x => m.l + (x - xMin) * pw / (xMax - xMin || 1);
    const Y = y => m.t + ph - (y - yMin) * ph / (yMax - yMin || 1);

    // background
    ctx.fillStyle = '#fbfdff';
    ctx.fillRect(0,0,w,h);

    // grid
    ctx.strokeStyle = '#e4edf2';
    ctx.lineWidth = 1;
    ctx.beginPath();
    xTicks.forEach(t => { const x=X(t); ctx.moveTo(x,m.t); ctx.lineTo(x,m.t+ph); });
    yTicks.forEach(t => { const y=Y(t); ctx.moveTo(m.l,y); ctx.lineTo(m.l+pw,y); });
    ctx.stroke();

    // axes
    ctx.strokeStyle = '#607888';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(m.l, m.t); ctx.lineTo(m.l, m.t+ph); ctx.lineTo(m.l+pw, m.t+ph);
    ctx.stroke();

    // ticks labels
    ctx.fillStyle = '#4a6272';
    ctx.font = '12px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    xTicks.forEach(t => {
      const x=X(t);
      ctx.strokeStyle='#90a6b4'; ctx.beginPath(); ctx.moveTo(x,m.t+ph); ctx.lineTo(x,m.t+ph+4); ctx.stroke();
      ctx.fillText(fmt(t, Math.abs(xStep)<1?2: (Math.abs(xStep)<10?1:0)), x, m.t+ph+6);
    });
    ctx.textAlign='right'; ctx.textBaseline='middle';
    yTicks.forEach(t => {
      const y=Y(t);
      ctx.strokeStyle='#90a6b4'; ctx.beginPath(); ctx.moveTo(m.l-4,y); ctx.lineTo(m.l,y); ctx.stroke();
      ctx.fillText(fmt(t, Math.abs(yStep)<1?2:(Math.abs(yStep)<10?1:0)), m.l-7, y);
    });

    // axis labels
    ctx.fillStyle = '#17344b';
    ctx.font = '600 13px "Noto Sans Thai", sans-serif';
    ctx.textAlign='center'; ctx.textBaseline='bottom';
    ctx.fillText(xLabel, m.l + pw/2, h-4);
    ctx.save();
    ctx.translate(14, m.t + ph/2);
    ctx.rotate(-Math.PI/2);
    ctx.textAlign='center'; ctx.textBaseline='top';
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();

    // title
    ctx.fillStyle='#103658';
    ctx.font='700 13px "Noto Sans Thai", sans-serif';
    ctx.textAlign='left'; ctx.textBaseline='top';
    ctx.fillText(title || '', m.l, 6);

    // clip plotting area
    ctx.save();
    ctx.beginPath(); ctx.rect(m.l, m.t, pw, ph); ctx.clip();

    // series
    for (const s of series) {
      const pts = (s.points||[]).filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));
      if (!pts.length) continue;
      ctx.strokeStyle = s.color || '#0a7a72';
      ctx.lineWidth = s.width || 2.2;
      if (s.dash) ctx.setLineDash(s.dash); else ctx.setLineDash([]);
      ctx.beginPath();
      pts.forEach((p,i)=>{ const xx=X(p.x), yy=Y(p.y); if(i===0) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy); });
      ctx.stroke();
      ctx.setLineDash([]);
      if (s.fillToZero) {
        ctx.beginPath();
        pts.forEach((p,i)=>{ const xx=X(p.x), yy=Y(p.y); if(i===0) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy); });
        const last = pts[pts.length-1], first=pts[0];
        ctx.lineTo(X(last.x), Y(Math.max(yMin,0)));
        ctx.lineTo(X(first.x), Y(Math.max(yMin,0)));
        ctx.closePath();
        ctx.fillStyle = s.fillColor || 'rgba(7,118,110,0.06)';
        ctx.fill();
      }
    }

    // annotations (Q point / lines)
    for (const a of (annotations||[])) {
      if (a.type === 'vline') {
        ctx.strokeStyle=a.color||'#888'; ctx.lineWidth=1.2; ctx.setLineDash(a.dash||[5,4]);
        ctx.beginPath(); ctx.moveTo(X(a.x), Y(a.y0)); ctx.lineTo(X(a.x), Y(a.y1)); ctx.stroke(); ctx.setLineDash([]);
      } else if (a.type === 'hline') {
        ctx.strokeStyle=a.color||'#888'; ctx.lineWidth=1.2; ctx.setLineDash(a.dash||[5,4]);
        ctx.beginPath(); ctx.moveTo(X(a.x0), Y(a.y)); ctx.lineTo(X(a.x1), Y(a.y)); ctx.stroke(); ctx.setLineDash([]);
      } else if (a.type === 'point') {
        ctx.fillStyle=a.color||'#103658';
        ctx.beginPath(); ctx.arc(X(a.x), Y(a.y), a.r||5, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.stroke();
      } else if (a.type === 'label') {
        ctx.fillStyle=a.color||'#103658';
        ctx.font=a.font||'700 12px "Noto Sans Thai", sans-serif';
        ctx.textAlign=a.align||'left'; ctx.textBaseline=a.baseline||'bottom';
        ctx.fillText(a.text, X(a.x), Y(a.y));
      }
    }
    ctx.restore();

    // legend
    const legend = (series||[]).filter(s=>s.label);
    let lx = m.l + 10, ly = m.t + 10;
    ctx.font='12px "Noto Sans Thai", sans-serif';
    legend.forEach(s => {
      const tw = ctx.measureText(s.label).width;
      ctx.fillStyle='rgba(255,255,255,0.88)';
      ctx.fillRect(lx-4, ly-2, tw+28, 18);
      ctx.strokeStyle=s.color; ctx.lineWidth=s.width||2.2;
      if (s.dash) ctx.setLineDash(s.dash); else ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(lx, ly+7); ctx.lineTo(lx+18, ly+7); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle='#28485d'; ctx.textAlign='left'; ctx.textBaseline='middle';
      ctx.fillText(s.label, lx+22, ly+7);
      ly += 20;
      if (ly > m.t+ph-10) { ly = m.t+10; lx += 200; }
    });
  }

  function buildTransferPlot(r) {
    const inp = r.inp;
    const d = inp.device;
    let xMin, xMax, yMax;
    if (d === 'emos') {
      const vgsMax = Math.max(inp.VT + 4, (Number.isFinite(r.VGSQ)?r.VGSQ:inp.VT+2) + 2, inp.VG || 0 + 2, 6);
      xMin = Math.min(0, inp.VT - 1);
      xMax = Math.max(vgsMax, inp.VT + 5);
      const idAtMax = inp.K * Math.pow(Math.max(0,xMax - inp.VT),2);
      yMax = Math.max(idAtMax, Number.isFinite(r.IDQ)?r.IDQ*1.4:1, 5);
    } else {
      const vp = inp.VP;
      xMin = Math.min(vp * 1.15, -1);
      const right = (d === 'dmos') ? Math.max(1.5, Math.abs(vp)*0.6, (Number.isFinite(r.VGSQ)?r.VGSQ:0)+1) : 0.5;
      xMax = right;
      const idAtRight = (d === 'dmos') ? inp.IDSS * Math.pow(1 - Math.max(0,right)/vp,2) : inp.IDSS;
      yMax = Math.max(inp.IDSS * 1.25, idAtRight*1.1, Number.isFinite(r.IDQ)?r.IDQ*1.4:1, 2);
    }
    if (!Number.isFinite(yMax) || yMax <= 0) yMax = 10;
    const n = 240;
    const curve = [];
    for (let i=0;i<=n;i++) {
      const vgs = xMin + (xMax-xMin)*i/n;
      let id = NaN;
      if (d === 'emos') { id = (vgs > inp.VT) ? inp.K*Math.pow(vgs-inp.VT,2) : 0; }
      else {
        if (d === 'jfet' && vgs > 0.0001) { id = NaN; }
        else if (vgs <= inp.VP) id = 0;
        else id = inp.IDSS * Math.pow(1 - vgs/inp.VP,2);
      }
      if (Number.isFinite(id) && id >= -1e-6) curve.push({x:vgs, y:Math.max(0,id)});
    }

    // bias line
    const biasPts = [];
    const pushBias = (vgs) => {
      let id = NaN;
      if (inp.bias === 'fixed') {
        // vertical line at VG
        return;
      } else if (inp.bias === 'self') {
        if (inp.RS === 0) return;
        id = -vgs / inp.RS; // since VGS = -ID*RS
      } else if (inp.bias === 'divider') {
        if (inp.RS === 0) return;
        const VG = inp.VDD * inp.R2/(inp.R1+inp.R2);
        id = (VG - vgs) / inp.RS; // VGS = VG - ID*RS
      } else if (inp.bias === 'feedback') {
        id = (inp.VDD - vgs) / inp.RD; // VGS = VDD - ID*RD
      }
      if (Number.isFinite(id)) biasPts.push({x:vgs, y:id});
    };

    let series = [];
    const devName = d==='emos' ? 'e-MOSFET (square-law)' : (d==='dmos' ? 'd-MOSFET (Shockley)' : 'JFET (Shockley)');
    series.push({label:`Transfer curve: ${devName}`, color:'#0a7a72', width:2.6, points:curve, fillToZero:true, fillColor:'rgba(7,118,110,0.05)'});

    const annotations = [];
    if (inp.bias === 'fixed' && inp.RS === 0) {
      const vg = inp.VG;
      series.push({label:`Bias line: VGS = ${fmt(vg)} V`, color:'#c96a2b', width:2.4, points:[{x:vg,y:0},{x:vg,y:yMax}]});
    } else {
      for (let i=0;i<=240;i++) {
        const vgs = xMin + (xMax-xMin)*i/n;
        let id = NaN;
        if (inp.bias === 'fixed') {
          // fixed VG with RS>0: VGS = VG - ID*RS => ID = (VG - VGS)/RS
          id = (inp.VG - vgs) / inp.RS;
        } else if (inp.bias === 'self') {
          id = (inp.RS === 0) ? NaN : (-vgs / inp.RS);
        } else if (inp.bias === 'divider') {
          if (inp.RS === 0) { /* vertical line case handled below */ }
          else { const VGd = inp.VDD * inp.R2/(inp.R1+inp.R2); id = (VGd - vgs) / inp.RS; }
        } else if (inp.bias === 'feedback') {
          id = (inp.VDD - vgs) / inp.RD;
        }
        if (Number.isFinite(id)) biasPts.push({x:vgs, y:id});
      }
      // special case: divider with RS==0 => vertical line at VG
      if (inp.bias === 'divider' && inp.RS === 0) {
        const VGd = inp.VDD * inp.R2/(inp.R1+inp.R2);
        series.push({label:`Bias line: VGS = VG = ${fmt(VGd,3)} V`, color:'#c96a2b', width:2.4, points:[{x:VGd,y:0},{x:VGd,y:yMax}]});
      } else {
        const clipped = [];
        for (const p of biasPts) {
          if (p.y >= -yMax*0.2 && p.y <= yMax*1.2) clipped.push(p);
        }
        let bLabel = 'Bias line';
        if (inp.bias==='fixed') bLabel = `Bias line: VGS = VG - ID*RS (VG=${fmt(inp.VG)}V)`;
        else if (inp.bias==='self') bLabel = 'Bias line: VGS = -ID·RS';
        else if (inp.bias==='divider') bLabel = 'Bias line: VGS = VG - ID·RS';
        else if (inp.bias==='feedback') bLabel = 'Bias line: VGS = VDD - ID·RD';
        series.push({label:bLabel, color:'#c96a2b', width:2.4, points:clipped});
      }
    }

    // Q point
    if (Number.isFinite(r.VGSQ) && Number.isFinite(r.IDQ)) {
      const qColor = r.statusLevel === 'ok' ? '#103658' : '#b64a2c';
      annotations.push({type:'vline', x:r.VGSQ, y0:0, y1:r.IDQ, color:qColor, dash:[5,4]});
      annotations.push({type:'hline', y:r.IDQ, x0:xMin, x1:r.VGSQ, color:qColor, dash:[5,4]});
      annotations.push({type:'point', x:r.VGSQ, y:r.IDQ, color:qColor, r:5.5});
      annotations.push({type:'label', x:r.VGSQ, y:r.IDQ, text:` Q (${fmt(r.VGSQ,3)}V, ${fmt(r.IDQ,3)}mA)`, color:qColor, align:'left', baseline:'bottom'});
    }

    drawPlot(els.transferCanvas, {
      xMin, xMax, yMin:0, yMax: yMax*1.05,
      xLabel:'VGS (V)', yLabel:'ID (mA)',
      title:'Transfer Characteristic + Bias Relation',
      series, annotations
    });

    const note = d==='emos'
      ? `e-MOSFET: ID=K(VGS-VT)^2 เมื่อ VGS>VT. จุดตัดกราฟคือ (VGSQ, IDQ).`
      : `Shockley: ID=IDSS(1-VGS/VP)^2. จุดตัด transfer curve กับ bias line คือ (VGSQ, IDQ).`;
    els.transferCaption.textContent = note + (Number.isFinite(r.VGSQ)? `  Q = (${fmt(r.VGSQ,4)} V, ${fmt(r.IDQ,4)} mA).` : '  ไม่พบจุดตัดที่ใช้ได้.');
  }

  function buildLoadLinePlot(r) {
    const inp = r.inp;
    const VDD = inp.VDD;
    const RD = inp.RD, RS = inp.RS;
    const denom = (RD + RS);
    const idssLike = (inp.device==='emos') ? (inp.K*Math.pow(Math.max(0,(Number.isFinite(r.VGSQ)?r.VGSQ:VDD)-inp.VT),2)) : inp.IDSS;
    const iSat = denom > 0 ? (VDD/denom) : 0; // at VDS=0
    let yMax = Math.max(iSat*1.25, (Number.isFinite(r.IDQ)?r.IDQ*1.5:0), idssLike*1.1, 2);
    if (!Number.isFinite(yMax) || yMax<=0) yMax = 10;
    const xMax = Math.max(VDD*1.1, (Number.isFinite(r.VDSQ)?r.VDSQ*1.3:0), 5);

    const line = [];
    if (denom > 0) {
      line.push({x:0, y:VDD/denom});
      line.push({x:VDD, y:0});
    }
    const series = [
      {label:`DC load line: VDS = VDD - ID(RD+RS)`, color:'#2f6ea3', width:2.6, points:line}
    ];
    const annotations = [];
    // mark endpoints
    annotations.push({type:'point', x:0, y:(denom>0?VDD/denom:0), color:'#2f6ea3', r:4});
    annotations.push({type:'point', x:VDD, y:0, color:'#2f6ea3', r:4});
    annotations.push({type:'label', x:0, y:(denom>0?VDD/denom:0), text:`  ID=${fmt(denom>0?VDD/denom:0,3)}mA`, color:'#2f6ea3', align:'left', baseline:'bottom'});
    annotations.push({type:'label', x:VDD, y:0, text:`VDD=${fmt(VDD,3)}V `, color:'#2f6ea3', align:'right', baseline:'bottom'});

    if (Number.isFinite(r.VDSQ) && Number.isFinite(r.IDQ)) {
      const qColor = r.statusLevel === 'ok' ? '#103658' : '#b64a2c';
      annotations.push({type:'vline', x:r.VDSQ, y0:0, y1:r.IDQ, color:qColor, dash:[5,4]});
      annotations.push({type:'hline', y:r.IDQ, x0:0, x1:r.VDSQ, color:qColor, dash:[5,4]});
      annotations.push({type:'point', x:r.VDSQ, y:r.IDQ, color:qColor, r:5.5});
      annotations.push({type:'label', x:r.VDSQ, y:r.IDQ, text:` Q (${fmt(r.VDSQ,3)}V, ${fmt(r.IDQ,3)}mA)`, color:qColor, align:'left', baseline:'bottom'});
    }

    // saturation boundary marker (vertical/hint) for context
    if (Number.isFinite(r.VGSQ)) {
      let vdsSat = NaN;
      if (inp.device === 'emos' && Number.isFinite(inp.VT)) vdsSat = r.VGSQ - inp.VT;
      if (inp.device !== 'emos' && Number.isFinite(inp.VP)) vdsSat = r.VGSQ - inp.VP;
      if (Number.isFinite(vdsSat) && vdsSat >= 0 && vdsSat <= xMax) {
        annotations.push({type:'vline', x:vdsSat, y0:0, y1:yMax*0.98, color:'#8a6a9a', dash:[3,4]});
        annotations.push({type:'label', x:vdsSat, y:yMax*0.98, text:` VDS(min sat)=${fmt(vdsSat,3)}V`, color:'#7a5a8a', align:'left', baseline:'top'});
      }
    }

    drawPlot(els.loadlineCanvas, {
      xMin:0, xMax, yMin:0, yMax:yMax*1.05,
      xLabel:'VDS (V)', yLabel:'ID (mA)',
      title:'DC Drain Load Line',
      series, annotations
    });

    els.loadlineCaption.textContent = `Load line จาก VDD=${fmt(VDD)}V, RD+RS=${fmt(denom)}kΩ. จุด Q (${fmt(r.VDSQ,4)} V, ${fmt(r.IDQ,4)} mA) ต้องอยู่บนเส้นนี้เมื่อใช้ค่าเดียวกัน.`;
  }
  // -------------------- Schematic (SVG) --------------------
  function renderSchematic() {
    const d = els.deviceType.value;
    const b = els.biasMethod.value;
    const active = activeParams(d,b);
    const inp = readInputs();
    const W=520,H=360;
    const p = (n) => active.has(n) ? fmt(inp[n]) : '—';
    const dim = (n) => active.has(n) ? '#17344b' : '#9aa9b4';
    const dimLine = (n) => active.has(n) ? '#35556d' : '#c7d4de';

    const isDivider = b === 'divider';
    const isFixed = b === 'fixed';
    const isSelf = b === 'self';
    const isFeedback = b === 'feedback';
    const hasRS = active.has('RS') && inp.RS > 0.0001;
    const isEmos = d === 'emos';

    // Coordinates
    const xD = 340; // drain node x
    const yTop = 50;
    const yDrain = 120;
    const yGate = 190;
    const ySource = 250;
    const yBot = 320;
    const xGate = 250;
    const xLeft = 90;

    // helpers
    const line = (x1,y1,x2,y2,stroke='#35556d',w=2,dash='') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${w}" ${dash?`stroke-dasharray="${dash}"`:''} stroke-linecap="round"/>`;
    const text = (x,y,str,fill='#17344b',size=13,anchor='middle',weight=500) => `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" text-anchor="${anchor}" font-family="Noto Sans Thai, Tahoma, sans-serif" font-weight="${weight}">${str}</text>`;
    const label = (x,y,str,fill='#486275',size=11,anchor='middle') => `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" text-anchor="${anchor}" font-family="IBM Plex Mono, monospace">${str}</text>`;
    const dot = (x,y,r=3,fill='#35556d') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
    const resistorV = (x,y1,y2,name,val,color='#35556d') => {
      const mid=(y1+y2)/2, h=34, w=16;
      return `<g>
        ${line(x,y1,x,mid-h/2,color)}
        <rect x="${x-w/2}" y="${mid-h/2}" width="${w}" height="${h}" rx="2" fill="#f7fafc" stroke="${color}" stroke-width="1.8"/>
        ${line(x,mid+h/2,x,y2,color)}
        ${text(x+20, mid-4, name, '#17344b', 13, 'start', 700)}
        ${label(x+20, mid+12, val, '#486275', 11, 'start')}
      </g>`;
    };
    const resistorH = (x1,x2,y,name,val,color='#35556d') => {
      const mid=(x1+x2)/2, w=34, h=16;
      return `<g>
        ${line(x1,y,mid-w/2,y,color)}
        <rect x="${mid-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="#f7fafc" stroke="${color}" stroke-width="1.8"/>
        ${line(mid+w/2,y,x2,y,color)}
        ${text(mid, y-14, name, '#17344b', 13, 'middle', 700)}
        ${label(mid, y+24, val, '#486275', 11, 'middle')}
      </g>`;
    };
    const ground = (x,y) => `<g>${line(x,y,x,y+10,'#35556d',1.8)}${line(x-14,y+10,x+14,y+10,'#35556d',1.8)}${line(x-9,y+15,x+9,y+15,'#35556d',1.6)}${line(x-4,y+20,x+4,y+20,'#35556d',1.4)}</g>`;
    const vdd = (x,y,txt) => `<g>${line(x,y,x,y+10,'#35556d',1.8)}${line(x-16,y+10,x+16,y+10,'#35556d',1.8)}${text(x,y-6,txt,'#103658',13,'middle',700)}</g>`;

    // FET symbol (simplified, N-channel)
    function fetSymbol() {
      const x = xD, y = yGate;
      const bodyX = x-18;
      // vertical channel
      let s = '';
      s += line(bodyX, y-28, bodyX, y+28, '#17344b', 2.2); // channel
      // gate plate
      s += line(bodyX-10, y-20, bodyX-10, y+20, '#17344b', 2.2);
      // gate lead
      s += line(xGate+20, y, bodyX-10, y, '#17344b', 2);
      // drain lead
      s += line(bodyX, y-22, x, y-22, '#17344b', 2);
      s += line(x, y-22, x, yDrain, '#17344b', 2);
      // source lead
      s += line(bodyX, y+22, x, y+22, '#17344b', 2);
      s += line(x, y+22, x, ySource, '#17344b', 2);
      // arrow for MOSFET body / JFET gate
      if (isEmos) {
        // enhancement: broken channel hint (3 segments)
        s += line(bodyX, y-22, bodyX, y-14, '#17344b',2.2);
        s += line(bodyX, y-6, bodyX, y+6, '#17344b',2.2);
        s += line(bodyX, y+14, bodyX, y+22, '#17344b',2.2);
        // arrow pointing inward on source/body
        s += `<polygon points="${bodyX-6},${y+22} ${bodyX+6},${y+18} ${bodyX+6},${y+26}" fill="#17344b"/>`;
        // body/source connection indicator
        s += line(bodyX-10, y+22, bodyX, y+22, '#17344b',1.8);
      } else if (d === 'dmos') {
        // depletion: solid channel
        s += line(bodyX-10, y+22, bodyX, y+22, '#17344b',1.8);
        s += `<polygon points="${bodyX-6},${y+22} ${bodyX+6},${y+18} ${bodyX+6},${y+26}" fill="#17344b"/>`;
      } else {
        // JFET: arrow on gate pointing in (N-channel)
        s += `<polygon points="${bodyX-2},${y} ${bodyX-10},${y-4} ${bodyX-10},${y+4}" fill="#17344b"/>`;
      }
      // terminals labels
      s += text(x+10, y-28, 'D', '#103658', 12, 'start', 700);
      s += text(xGate+8, y-8, 'G', '#103658', 12, 'start', 700);
      s += text(x+10, y+36, 'S', '#103658', 12, 'start', 700);
      // device label
      const dlab = d==='jfet'?'JFET':(d==='dmos'?'d-MOSFET':'e-MOSFET');
      s += label(x-4, y+58, dlab, '#0a6a63', 11, 'middle');
      return s;
    }

    let svg = `<rect width="${W}" height="${H}" rx="12" fill="#fbfdff"/>`;
    svg += `<defs><style>text{font-family:'Noto Sans Thai',Tahoma,sans-serif}</style></defs>`;

    // VDD rail
    svg += vdd(xD, yTop, `VDD = ${p('VDD')} V`);
    svg += line(xD, yTop+10, xD, yTop+28, '#35556d');

    // RD
    svg += resistorV(xD, yTop+28, yDrain, 'RD', `${p('RD')} kΩ`, dimLine('RD'));
    svg += line(xD, yDrain, xD, yGate-22, '#35556d');

    // FET
    svg += fetSymbol();

    // Drain node dot / feedback connection
    svg += dot(xD, yDrain, 3.2);

    // Source side
    if (hasRS) {
      svg += resistorV(xD, ySource, yBot-30, 'RS', `${p('RS')} kΩ`, dimLine('RS'));
      svg += line(xD, yBot-30, xD, yBot-10, '#35556d');
      svg += ground(xD, yBot-10);
    } else {
      svg += line(xD, ySource, xD, yBot-10, '#35556d');
      svg += ground(xD, yBot-10);
      if (active.has('RS')) svg += label(xD+26, ySource+30, 'RS=0', '#888', 10, 'start');
    }

    // Gate side by bias type
    const gNodeX = xGate+20;
    if (isDivider) {
      // R1 from VDD rail level down to gate node
      const topRailY = yTop+28;
      svg += line(xLeft, topRailY, xLeft, topRailY+20, dimLine('R1'));
      svg += line(xLeft, topRailY, xD, topRailY, '#35556d'); // connect to VDD rail top
      svg += resistorV(xLeft, topRailY+20, yGate-25, 'R1', `${p('R1')} kΩ`, dimLine('R1'));
      svg += line(xLeft, yGate-25, xLeft, yGate, dimLine('R1'));
      svg += line(xLeft, yGate, gNodeX, yGate, '#35556d');
      // R2 from gate node down to ground
      svg += resistorV(xLeft, yGate, yBot-30, 'R2', `${p('R2')} kΩ`, dimLine('R2'));
      svg += line(xLeft, yBot-30, xLeft, yBot-10, dimLine('R2'));
      svg += ground(xLeft, yBot-10);
      svg += dot(xLeft, yGate, 3.2);
      svg += label(xLeft-35, yGate+4, `VG=${Number.isFinite(inp.VDD*inp.R2/(inp.R1+inp.R2))?fmt(inp.VDD*inp.R2/(inp.R1+inp.R2),3):'—'}V`, '#0a6a63', 10, 'middle');
    } else if (isFixed) {
      // VG source at gate
      svg += line(gNodeX, yGate, gNodeX-70, yGate, '#35556d');
      // voltage source symbol
      const vx = gNodeX-100, vy = yGate;
      svg += `<circle cx="${vx}" cy="${vy}" r="22" fill="#f7fafc" stroke="#35556d" stroke-width="1.8"/>`;
      svg += text(vx, vy-4, '+', '#103658', 14, 'middle', 700);
      svg += text(vx, vy+12, '−', '#103658', 14, 'middle', 700);
      svg += text(vx, vy-32, 'VG', '#103658', 13, 'middle', 700);
      svg += label(vx, vy+38, `${p('VG')} V`, '#0a6a63', 11, 'middle');
      svg += line(vx, vy+22, vx, yBot-10, '#35556d');
      svg += ground(vx, yBot-10);
      svg += line(vx, vy-22, vx, vy-22, '#35556d');
    } else if (isSelf) {
      // RG from gate to ground
      svg += line(gNodeX, yGate, gNodeX-60, yGate, '#35556d');
      svg += resistorV(gNodeX-60, yGate, yBot-30, 'RG', `${p('RG')} MΩ`, dimLine('RG'));
      svg += line(gNodeX-60, yBot-30, gNodeX-60, yBot-10, '#35556d');
      svg += ground(gNodeX-60, yBot-10);
      svg += label(gNodeX-60-28, yGate-10, 'VG≈0', '#0a6a63', 10, 'middle');
    } else if (isFeedback) {
      // RG from gate up-left then to drain node
      svg += line(gNodeX, yGate, gNodeX-70, yGate, '#35556d');
      svg += line(gNodeX-70, yGate, gNodeX-70, yDrain, dimLine('RG'));
      svg += line(gNodeX-70, yDrain, xD, yDrain, dimLine('RG'));
      // RG label along vertical segment
      svg += text(gNodeX-86, (yGate+yDrain)/2 - 4, 'RG', '#17344b', 13, 'middle', 700);
      svg += label(gNodeX-86, (yGate+yDrain)/2 + 12, `${p('RG')} MΩ`, '#486275', 10, 'middle');
      svg += label(gNodeX-86, (yGate+yDrain)/2 + 26, '(I_G≈0)', '#6a7f8f', 9, 'middle');
      svg += dot(xD, yDrain, 3.2);
    }

    // Node voltage annotations (from last result)
    const lr = window.__lastResult;
    if (lr && Number.isFinite(lr.VDq)) {
      svg += `<g font-family="IBM Plex Mono, monospace" font-size="10">`;
      svg += `<rect x="408" y="102" width="96" height="58" rx="6" fill="#f0f8f6" stroke="#b9d9d2"/>`;
      svg += text(456, 118, 'Node voltages', '#0a6a63', 10, 'middle', 700);
      svg += label(456, 133, `VD=${fmt(lr.VDq,3)}V`, '#28485d', 10, 'middle');
      svg += label(456, 146, `VS=${fmt(lr.VSQ,3)}V`, '#28485d', 10, 'middle');
      svg += label(456, 159, `VG=${fmt(lr.VGQ,3)}V`, '#28485d', 10, 'middle');
      svg += `</g>`;
    }

    // Title/case
    const caseCodeStr = caseCode(d,b);
    svg += text(W/2, H-8, `${caseCodeStr ? caseCodeStr+' · ' : ''}${deviceLabel(d)} · ${biasLabel(b)}`, '#486275', 12, 'middle', 600);

    els.schematicSvg.innerHTML = svg;
  }

  // -------------------- Main app wiring --------------------
  function calculateAndRender() {
    const r = compute();
    window.__lastResult = r;
    renderResults(r);
    buildTransferPlot(r);
    buildLoadLinePlot(r);
    renderSchematic();
    renderEquations();
  }

  function syncAndRender() {
    updateParamVisibility();
    renderSchematic();
    renderEquations();
    calculateAndRender();
  }

  function onInputChanged() {
    // When user manually changes values, keep preset selection but don't force it.
    renderSchematic();
    if (els.autoUpdate.checked) calculateAndRender();
  }

  function init() {
    populateBiasOptions();
    // default to EE02 (matches Lab 5) as a friendly starting point
    applyPreset('EE02');
    // but applyPreset already renders; ensure listeners attached once
    els.deviceType.addEventListener('change', () => {
      populateBiasOptions();
      updateParamVisibility();
      // select matching preset for convenience
      const match = Object.values(PRESETS).find(p => p.device===els.deviceType.value && p.bias===els.biasMethod.value);
      if (match) { els.presetCase.value = match.case; }
      renderSchematic();
      renderEquations();
      calculateAndRender();
    });
    els.biasMethod.addEventListener('change', () => {
      updateParamVisibility();
      const match = Object.values(PRESETS).find(p => p.device===els.deviceType.value && p.bias===els.biasMethod.value);
      if (match) { els.presetCase.value = match.case; }
      renderSchematic();
      renderEquations();
      calculateAndRender();
    });
    els.presetCase.addEventListener('change', () => {
      if (els.presetCase.value) applyPreset(els.presetCase.value);
    });
    els.loadPresetBtn.addEventListener('click', () => {
      const key = els.presetCase.value || (Object.values(PRESETS).find(p=>p.device===els.deviceType.value && p.bias===els.biasMethod.value)||{}).case;
      if (key) applyPreset(key);
      else calculateAndRender();
    });
    els.resetBtn.addEventListener('click', () => {
      const key = els.presetCase.value || 'EE02';
      applyPreset(key);
    });
    els.calcBtn.addEventListener('click', calculateAndRender);

    for (const id of paramIds) {
      const el = $(id);
      el.addEventListener('input', onInputChanged);
      el.addEventListener('change', onInputChanged);
    }

    // re-render graphs on resize for crisp canvas
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { if (window.__lastResult) { buildTransferPlot(window.__lastResult); buildLoadLinePlot(window.__lastResult); } }, 120);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
