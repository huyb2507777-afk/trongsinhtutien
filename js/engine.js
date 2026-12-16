(function(global){
"use strict";
const TTTK = global.TTTK = global.TTTK || {};

// ============================================================
// MULBERRY32 PRNG & CHECKSUM HELPER
// ============================================================
function hashStr(str){
  let h = 2166136261 >>> 0;
  for(let i=0;i<str.length;i++){
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberryStep(a){
  a = (a + 0x6D2B79F5) >>> 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const val = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [a, val];
}

function randomSeedString(){
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "TM-";
  for(let i=0;i<6;i++) s += chars[Math.floor(Math.random()*chars.length)];
  return s;
}

// ============================================================
// CORE ENGINE
// ============================================================
TTTK.Engine = (function(){
  let state = null;
  let meta = null;
  let onChange = null;

  // Bế Quan Tự Dừng state
  let autoTimer = null;
  let autoRunning = false;
  let autoSpeed = "fast"; // "fast" | "ultra"
  let autoStats = { years:0, tuvi:0, reason:"" };
  let autoStops = {
    event: true,
    realmFull: true,
    bottleneck: true,
    eraShift: true,
    lowLife: true,
    injury: true,
    duraLow: false
  };

  function defaultMeta(){
    return {
      schema: TTTK.SCHEMA_VERSION,
      rp: 0,
      lives: 0,
      bonusPoints: 0,
      seenTalents: {},
      discoveredFusions: {},
      discoveredEvents: {},
      vowTitles: {},
      tombs: [],
      history: [],
      settings: { fontSize: "md", ceremony: true, darkMode: false }
    };
  }

  function loadAll(){
    meta = defaultMeta();
    state = null;
    let raw = null;
    try{
      raw = localStorage.getItem(TTTK.SAVE_KEY);
      if(!raw){
        for(const k of TTTK.LEGACY_KEYS){
          const legacy = localStorage.getItem(k);
          if(legacy){ raw = legacy; break; }
        }
      }
      if(raw){
        const parsed = JSON.parse(raw);
        if(parsed && parsed.meta){
          meta = Object.assign(defaultMeta(), parsed.meta);
          meta.settings = Object.assign({ fontSize:"md", ceremony:true, darkMode:false }, parsed.meta.settings || {});
          meta.schema = TTTK.SCHEMA_VERSION;
        }
        if(parsed && parsed.state && !parsed.state.dead){
          state = normalizeState(parsed.state);
        }
      }
    }catch(e){
      console.warn("Load save fallback:", e);
      meta = defaultMeta();
      state = null;
    }
  }

  function normalizeState(s){
    if(!s) return null;
    s.seenEvents = s.seenEvents || {};
    s.eventCooldowns = s.eventCooldowns || {};
    s.recentEvents = Array.isArray(s.recentEvents) ? s.recentEvents : [];
    s.manuals = s.manuals || { m_dan_khi: 0 };
    if(!s.activeManual || s.manuals[s.activeManual] === undefined) s.activeManual = Object.keys(s.manuals)[0] || "m_dan_khi";
    s.skills = s.skills || { s_co_so_quyen: 0 };
    if(!s.activeSkill || s.skills[s.activeSkill] === undefined) s.activeSkill = Object.keys(s.skills)[0] || "s_co_so_quyen";
    if(!Array.isArray(s.rootElems) || !s.rootElems.length){
      s.rootElems = defaultRootElems(s.rootId || "ngu_hanh");
    }
    s.items = s.items || {};
    s.artifacts = Array.isArray(s.artifacts) ? s.artifacts : [];
    s.equipped = s.equipped || { defense:null, cultivate:null };
    s.relations = Array.isArray(s.relations) ? s.relations : [];
    s.vows = Array.isArray(s.vows) ? s.vows : [];
    s.logs = Array.isArray(s.logs) ? s.logs : [];
    s.luck = s.luck || { rolls:0, expSum:0, actSum:0, best:null, worst:null };
    s.eraId = s.eraId || "thai_binh";
    s.eraLeft = typeof s.eraLeft === "number" ? s.eraLeft : 110;
    s.noEventStreak = s.noEventStreak || 0;
    s.extraSoftCap = s.extraSoftCap || 0;
    s.btPity = s.btPity || 0;
    s.btPillBuff = s.btPillBuff || 0;
    s.possessCount = s.possessCount || 0;
    s.looseImmortal = !!s.looseImmortal;
    s.looseTribCount = s.looseTribCount || 0;
    s.looseNextTrib = s.looseNextTrib || 0;
    s.pendingModal = s.pendingModal || null;
    if(s.activeEvent){
      const hasFn = Array.isArray(s.activeEvent.choices) && s.activeEvent.choices.every(c => typeof c.run === "function");
      if(!hasFn){
        const rehydrated = (TTTK.STATIC_EVENTS || []).find(e => e.id === s.activeEvent.id) || null;
        s.activeEvent = rehydrated;
      }
    }
    return s;
  }

  function saveAll(){
    try{
      meta.schema = TTTK.SCHEMA_VERSION;
      const payload = { schema: TTTK.SCHEMA_VERSION, meta, state };
      localStorage.setItem(TTTK.SAVE_KEY, JSON.stringify(payload));
    }catch(e){
      console.warn("Save failed:", e);
    }
  }

  function saveMeta(){ saveAll(); }

  function wipeAllSaves(){
    stopAuto("Đã xóa lưu");
    try{
      localStorage.removeItem(TTTK.SAVE_KEY);
      TTTK.LEGACY_KEYS.forEach(k => localStorage.removeItem(k));
    }catch(_){}
    meta = defaultMeta();
    state = null;
    notify();
  }

  function notify(){
    if(typeof onChange === "function") onChange();
  }

  // PRNG gắn với state hiện tại
  function rng(){
    if(!state) return Math.random();
    const res = mulberryStep(state.rngState);
    state.rngState = res[0];
    return res[1];
  }

  function pick(arr){
    if(!arr || !arr.length) return null;
    return arr[Math.floor(rng() * arr.length)];
  }

  function weightedPick(list, weightFn){
    const total = list.reduce((s, x) => s + Math.max(0, weightFn(x)), 0);
    if(total <= 0) return list[0];
    let r = rng() * total;
    for(const item of list){
      r -= Math.max(0, weightFn(item));
      if(r <= 0) return item;
    }
    return list[list.length - 1];
  }

  // Ghi nhận Quẻ Thiên Cơ (RNG Luck Telemetry)
  function rollLucky(baseProb, label){
    const mods = getTotalMods();
    const p = Math.max(0.03, Math.min(0.97, baseProb + (mods.luckBias || 0)));
    const r = rng();
    const ok = r < p;
    if(state){
      const L = state.luck;
      L.rolls++;
      L.expSum += p;
      L.actSum += ok ? 1 : 0;
      const diff = (ok ? 1 : 0) - p;
      if(ok && (!L.best || p < L.best.p)) L.best = { label, p, year: state.year };
      if(!ok && (!L.worst || p > L.worst.p)) L.worst = { label, p, year: state.year };
      // Lưu nhẹ variance sum để tính Z-score chuẩn
      L.varSum = (L.varSum || 0) + p * (1 - p);
      void diff;
    }
    return ok;
  }

  function getLuckSummary(){
    if(!state || !state.luck || !state.luck.rolls){
      return { rank:"Chưa Khai Quẻ", z:0, rolls:0, rate:0, expRate:0, best:null, worst:null };
    }
    const L = state.luck;
    const sd = Math.sqrt(Math.max(0.25, L.varSum || (L.rolls * 0.22)));
    const z = (L.actSum - L.expSum) / sd;
    let rank = "Bình Hòa Đạo Vận";
    if(z >= 1.5) rank = "Thiên Mệnh Chi Tử";
    else if(z >= 0.6) rank = "Hồng Phúc Chiếu Mệnh";
    else if(z <= -1.5) rank = "Thiên Đạo Ghen Ghét";
    else if(z <= -0.6) rank = "Nghịch Cảnh Cố Thủ";
    return {
      rank, z: Number(z.toFixed(2)), rolls: L.rolls,
      rate: Math.round((L.actSum / L.rolls)*100),
      expRate: Math.round((L.expSum / L.rolls)*100),
      best: L.best, worst: L.worst
    };
  }

  // ============================================================
  // QUAY 3 THIÊN PHÚ THUẦN RNG + BÀI TRỪ NHÓM & CONFLICT TAG
  // ============================================================
  function conflictsWith(chosenList, cand){
    for(const t of chosenList){
      if(t.id === cand.id) return true;
      // 5 nhóm độc quyền: tối đa 1 thiên phú mỗi nhóm
      if(cand.group !== "menh_cach" && t.group === cand.group) return true;
      // Kiểm tra cặp xung khắc conflictTag
      for(const pair of TTTK.CONFLICT_PAIRS){
        if((t.conflictTag === pair[0] && cand.conflictTag === pair[1]) ||
           (t.conflictTag === pair[1] && cand.conflictTag === pair[0])){
          return true;
        }
      }
    }
    return false;
  }

  function rollPureRngTalents(){
    const picked = [];
    let guard = 0;
    while(picked.length < 3 && guard < 120){
      guard++;
      const cand = weightedPick(TTTK.TALENTS, t => (TTTK.RARITY[t.rarity] || {weight:10}).weight);
      if(!conflictsWith(picked, cand)) picked.push(cand);
    }
    return picked.map(t => t.id);
  }

  function getActiveFusions(talentIds){
    const set = new Set(talentIds || []);
    return TTTK.TALENT_FUSIONS.filter(f => f.req.every(id => set.has(id)));
  }

  // ============================================================
  // TỔNG HỢP CHỈ SỐ & MODIFIERS (RÀO LẠM PHÁT + CÔNG PHÁP + PHÁP BẢO)
  // ============================================================
  function getManualLevelInfo(exp){
    let cur = TTTK.MANUAL_LEVELS[0];
    for(const lv of TTTK.MANUAL_LEVELS){
      if(exp >= lv.need) cur = lv;
    }
    const next = TTTK.MANUAL_LEVELS[cur.lv + 1] || null;
    return { cur, next, exp };
  }

  function defaultRootElems(rootId){
    if(rootId === "pham_thai") return ["vo"];
    if(rootId === "ngu_hanh") return ["kim","moc","thuy","hoa","tho"];
    if(rootId === "tu_hanh") return ["kim","moc","thuy","hoa"];
    if(rootId === "tam_hanh") return ["moc","hoa","tho"];
    if(rootId === "song_hanh") return ["kim","thuy"];
    if(rootId === "thien_linh") return ["hoa"];
    if(rootId === "di_bien") return ["loi","kiem"];
    if(rootId === "hon_don") return TTTK.ALL_ELEMENTS.slice();
    return ["kim","moc","thuy","hoa","tho"];
  }

  function rollRootElems(rootId){
    if(rootId === "pham_thai") return ["vo"];
    if(rootId === "ngu_hanh") return TTTK.FIVE_ELEMENTS.slice();
    if(rootId === "di_bien") return ["loi","kiem"];
    if(rootId === "hon_don") return TTTK.ALL_ELEMENTS.slice();
    const countMap = { tu_hanh:4, tam_hanh:3, song_hanh:2, thien_linh:1 };
    const count = countMap[rootId] || 3;
    const pool = TTTK.FIVE_ELEMENTS.slice();
    const out = [];
    while(out.length < count && pool.length){
      const idx = Math.floor(rng() * pool.length);
      out.push(pool.splice(idx, 1)[0]);
    }
    return out;
  }

  // Cộng Hưởng Linh Căn (CHỈ BUFF, KHÔNG DEBUFF!)
  function getElementSynergy(rootElems, elem){
    const re = Array.isArray(rootElems) ? rootElems : [];
    if(!elem) return { type:"none", label:"", color:"" };
    if(re.length >= 9 || re.includes(elem)){
      return { type:"match", label:"Hợp Linh Căn", color:"#2d6a4f" };
    }
    if(elem === "vo"){
      return { type:"gen", label:"Vô Hệ Tương Dung", color:"#275dad" };
    }
    if(re.some(r => TTTK.ELEMENT_GEN[r] === elem)){
      return { type:"gen", label:"Ngũ Hành Tương Sinh", color:"#275dad" };
    }
    return { type:"none", label:"", color:"" };
  }

  function getManualMods(manualId, exp, s){
    const target = s || state;
    const m = TTTK.getById(TTTK.MANUALS, manualId);
    if(!m) return { tuviPct:0, btPct:0, tribRes:0, softCap:0, statBonus:{}, extra:{}, expSpeedBonus:0, synergy:{type:"none",label:"",color:""}, lvInfo:TTTK.MANUAL_LEVELS[0], nextInfo:TTTK.MANUAL_LEVELS[1] };
    const info = getManualLevelInfo(exp || 0);
    const mult = info.cur.mult;
    const syn = getElementSynergy(target ? target.rootElems : [], m.elem);
    const synTuvi = syn.type === "match" ? 0.20 : (syn.type === "gen" ? 0.10 : 0);
    const synBt = syn.type === "match" ? 0.04 : (syn.type === "gen" ? 0.02 : 0);
    const expSpeedBonus = syn.type === "match" ? 0.25 : (syn.type === "gen" ? 0.15 : 0);
    const statBonus = {};
    for(const k of TTTK.STAT_KEYS){
      if(m.stat && m.stat[k]) statBonus[k] = Math.round(m.stat[k] * mult);
    }
    return {
      manual: m,
      lvInfo: info.cur,
      nextInfo: info.next,
      exp: exp || 0,
      synergy: syn,
      expSpeedBonus,
      tuviPct: Number((m.tuviPct * mult + synTuvi).toFixed(3)),
      btPct: Number((m.btPct + info.cur.btExtra + synBt).toFixed(3)),
      tribRes: Number((m.tribRes * (1 + info.cur.lv * 0.12)).toFixed(3)),
      softCap: m.softBase + info.cur.softExtra,
      statBonus,
      extra: m.extra || {}
    };
  }

  function getSkillMods(skillId, exp, s){
    const target = s || state;
    const sk = TTTK.getById(TTTK.SKILLS, skillId);
    if(!sk) return { combat:0, tribRes:0, injRes:0, btPct:0, forceBt:0, statBonus:{}, expSpeedBonus:0, synergy:{type:"none",label:"",color:""}, lvInfo:TTTK.MANUAL_LEVELS[0], nextInfo:TTTK.MANUAL_LEVELS[1] };
    const info = getManualLevelInfo(exp || 0);
    const mult = info.cur.mult;
    const syn = getElementSynergy(target ? target.rootElems : [], sk.elem);
    const synMult = syn.type === "match" ? 1.25 : (syn.type === "gen" ? 1.12 : 1.0);
    const expSpeedBonus = syn.type === "match" ? 0.25 : (syn.type === "gen" ? 0.12 : 0);
    const statBonus = {};
    for(const k of TTTK.STAT_KEYS){
      if(sk.stat && sk.stat[k]) statBonus[k] = Math.round(sk.stat[k] * mult);
    }
    return {
      skill: sk,
      lvInfo: info.cur,
      nextInfo: info.next,
      exp: exp || 0,
      synergy: syn,
      expSpeedBonus,
      combat: Math.round((sk.combat || 0) * mult * synMult),
      tribRes: Number(((sk.tribRes || 0) * (1 + info.cur.lv * 0.12) * synMult).toFixed(3)),
      injRes: Number(((sk.injRes || 0) * (1 + info.cur.lv * 0.10) * synMult).toFixed(3)),
      btPct: Number(((sk.btPct || 0) * (1 + info.cur.lv * 0.15) * synMult).toFixed(3)),
      forceBt: Number(((sk.forceBt || 0) * (1 + info.cur.lv * 0.12) * synMult).toFixed(3)),
      statBonus
    };
  }

  function getComboMods(s){
    const target = s || state;
    if(!target || !target.activeManual || !target.activeSkill) return null;
    // 1. Kiểm tra 14 Tuyệt Thế Liên Chiêu
    const sig = TTTK.COMBOS.find(c => c.manual === target.activeManual && c.skill === target.activeSkill);
    if(sig){
      return { type:"signature", id:sig.id, name:sig.name, rarity:sig.rarity, desc:sig.desc, mods:sig.mods };
    }
    const m = TTTK.getById(TTTK.MANUALS, target.activeManual);
    const sk = TTTK.getById(TTTK.SKILLS, target.activeSkill);
    if(!m || !sk) return null;
    // 2. Đồng Hệ Cộng Minh
    if(m.elem && sk.elem && m.elem === sk.elem){
      const elName = (TTTK.ELEMENTS[m.elem] || {name:""}).name;
      return {
        type:"same_elem", id:"sys_same_" + m.elem,
        name:`Đồng Hệ Cộng Minh (${elName})`, rarity:"blue",
        desc:"+12% Tu Vi, +3% Đột Phá, +10 Chiến Lực, +4% Kháng Lôi.",
        mods:{ tuviPct:0.12, btPct:0.03, combat:10, tribRes:0.04 }
      };
    }
    // 3. Ngũ Hành Tương Sinh giữa Công Pháp & Võ Kỹ
    if(TTTK.ELEMENT_GEN[m.elem] === sk.elem || TTTK.ELEMENT_GEN[sk.elem] === m.elem){
      return {
        type:"elem_gen", id:"sys_gen",
        name:"Ngũ Hành Tương Sinh", rarity:"green",
        desc:"+6% Tu Vi, +2% Đột Phá, +6 Chiến Lực.",
        mods:{ tuviPct:0.06, btPct:0.02, combat:6 }
      };
    }
    return null;
  }

  function getTalentMods(s){
    const target = s || state;
    const out = {
      tuviPct:0, btPct:0, tribRes:0, injRes:0, toxRes:0, pillResCut:0, pillBoost:0,
      lifespanPct:0, manualSpeed:0, eventBonus:0, luckBias:0, combat:0,
      escape:0, ambushCut:0, ambushAdd:0, priceCut:0, stonePct:0, yearlyStones:0,
      duraSave:0, allyRate:0, forceBt:0, pityExtra:0, softBonus:0, hardBonus:0,
      reviveOnce:false
    };
    if(!target) return out;
    const addM = (m) => {
      if(!m) return;
      for(const k of Object.keys(m)){
        if(k === "stat" || k === "startStones" || k === "startPills") continue;
        if(k === "reviveOnce"){ if(m[k]) out.reviveOnce = true; }
        else if(typeof out[k] === "number") out[k] += m[k];
      }
    };
    // Thiên Phú + Đặc quyền Dòng Đỏ/Cam (v22+)
    for(const id of (target.talents || [])){
      const t = TTTK.getById(TTTK.TALENTS, id);
      if(!t) continue;
      addM(t.mods);
      if(t.rarity === "red"){
        out.softBonus += 4; out.hardBonus += 6; out.tuviPct += 0.20; out.btPct += 0.06;
      } else if(t.rarity === "orange"){
        out.softBonus += 2; out.hardBonus += 3; out.tuviPct += 0.10;
      }
    }
    // 8 Ấn Cộng Hưởng Biến Dị Đỏ
    for(const f of getActiveFusions(target.talents)){
      addM(f.mods);
    }
    return out;
  }

  function getArtifactMods(s){
    const target = s || state;
    const out = { tuviPct:0, btPct:0, tribRes:0, injRes:0, combat:0, pillBoost:0, manualSpeed:0, eventBonus:0 };
    if(!target) return out;
    ["defense","cultivate"].forEach(slot => {
      const eq = target.equipped[slot];
      if(!eq) return;
      const def = TTTK.getById(TTTK.ARTIFACTS, eq.id);
      if(!def) return;
      const factor = eq.dura <= 30 ? 0.5 : 1.0; // Rạn Nứt = 50% hiệu lực
      for(const k of Object.keys(def.mods || {})){
        if(typeof out[k] === "number") out[k] += def.mods[k] * factor;
      }
    });
    return out;
  }

  function getTotalMods(s){
    const target = s || state;
    const t = getTalentMods(target);
    const a = getArtifactMods(target);
    const m = target ? getManualMods(target.activeManual, target.manuals[target.activeManual] || 0, target) : null;
    const sk = target ? getSkillMods(target.activeSkill, target.skills[target.activeSkill] || 0, target) : null;
    const cb = target ? getComboMods(target) : null;
    const root = target ? TTTK.getById(TTTK.SPIRIT_ROOTS, target.rootId) : null;
    const era = target ? TTTK.getById(TTTK.WORLD_ERAS, target.eraId) : TTTK.WORLD_ERAS[0];

    const out = Object.assign({}, t);
    for(const k of Object.keys(a)) out[k] = (out[k] || 0) + a[k];
    if(m){
      out.tuviPct += m.tuviPct;
      out.btPct += m.btPct;
      out.tribRes += m.tribRes;
      out.softBonus += m.softCap;
      for(const k of Object.keys(m.extra || {})){
        out[k] = (out[k] || 0) + m.extra[k];
      }
    }
    if(sk){
      out.combat += sk.combat;
      out.tribRes += sk.tribRes;
      out.injRes += sk.injRes;
      out.btPct += sk.btPct;
      out.forceBt += sk.forceBt;
    }
    if(cb && cb.mods){
      for(const k of Object.keys(cb.mods)){
        if(typeof out[k] === "number") out[k] += cb.mods[k];
      }
    }
    if(root){
      out.btPct += root.btBonus || 0;
    }
    if(era){
      out.btPct += era.btBonus || 0;
    }
    // Lời Thề Khổ Hạnh
    if(target && target.vows.includes("doan_menh")){
      out.lifespanPct -= 0.28; out.tuviPct += 0.12;
    }
    if(target && target.vows.includes("nghich_the")){
      out.btPct -= 0.06; out.tribRes -= 0.12;
    }
    if(target && target.vows.includes("thien_sat")){
      out.ambushAdd += 0.06;
    }
    if(target && target.vows.includes("ban_han")){
      out.stonePct -= 0.30; out.priceCut -= 0.20;
    }
    return out;
  }

  function getSoftHardCaps(s){
    const target = s || state;
    const realm = TTTK.REALMS[target ? target.realm : 0];
    const mods = getTotalMods(target);
    const extra = target ? (target.extraSoftCap || 0) : 0;
    const soft = realm.soft + (mods.softBonus || 0) + extra;
    const hard = realm.hard + (mods.hardBonus || 0) + extra;
    return { soft, hard: Math.max(soft + 8, hard) };
  }

  function getEffectiveStat(key, s){
    const target = s || state;
    if(!target) return 0;
    const m = getManualMods(target.activeManual, target.manuals[target.activeManual] || 0, target);
    const sk = getSkillMods(target.activeSkill, target.skills[target.activeSkill] || 0, target);
    const base = target.stats[key] || 0;
    const mBonus = (m.statBonus && m.statBonus[key]) || 0;
    const sBonus = (sk.statBonus && sk.statBonus[key]) || 0;
    return Math.round(base + mBonus + sBonus);
  }

  // Cộng chỉ số theo Rào Lạm Phát (Soft Cap suy giảm 0.65 -> Hard Cap)
  function addStat(key, delta){
    if(!state || !delta) return 0;
    const caps = getSoftHardCaps();
    const cur = state.stats[key] || 0;
    let next = cur;
    if(delta > 0){
      if(cur >= caps.hard) return 0;
      let gain = delta;
      if(cur >= caps.soft){
        gain = Math.max(1, Math.round(delta * 0.65));
      }
      next = Math.min(caps.hard, cur + gain);
    } else {
      next = Math.max(1, cur + delta);
    }
    const real = next - cur;
    state.stats[key] = next;
    return real;
  }

  function getMaxLifespan(s){
    const target = s || state;
    if(!target) return 75;
    if(target.looseImmortal) return 99999;
    const realm = TTTK.REALMS[target.realm];
    const mods = getTotalMods(target);
    const base = realm.lifespan * Math.max(0.55, 1 + (mods.lifespanPct || 0));
    const canCotBonus = getEffectiveStat("can_cot", target) * 0.6;
    return Math.max(40, Math.round(base + canCotBonus + (target.lifespanBonus || 0) - (target.lifespanPenalty || 0)));
  }

  function realmNeed(){
    return TTTK.REALMS[state ? state.realm : 0].need;
  }

  function getPriceMult(){
    const era = TTTK.getById(TTTK.WORLD_ERAS, state.eraId) || TTTK.WORLD_ERAS[0];
    const mods = getTotalMods();
    return Math.max(0.55, era.priceMult * (1 - (mods.priceCut || 0)));
  }

  function getCombatPower(){
    if(!state) return 0;
    const mods = getTotalMods();
    const cc = getEffectiveStat("can_cot");
    const nt = getEffectiveStat("ngo_tinh");
    const tc = getEffectiveStat("tam_canh");
    const penalty = state.injury * 0.35 + state.toxicity * 0.25;
    return Math.max(5, Math.round(state.realm * 22 + cc * 1.4 + nt * 0.9 + tc * 0.8 + (mods.combat || 0) - penalty));
  }

  function getYearlyTuvi(){
    const root = TTTK.getById(TTTK.SPIRIT_ROOTS, state.rootId) || TTTK.SPIRIT_ROOTS[1];
    const era = TTTK.getById(TTTK.WORLD_ERAS, state.eraId) || TTTK.WORLD_ERAS[0];
    const mods = getTotalMods();
    const cc = getEffectiveStat("can_cot");
    const nt = getEffectiveStat("ngo_tinh");
    // Đường cong Hyperbolic chống lạm phát chỉ số
    const statMult = 1 + (1.35 * (cc + nt * 0.85)) / (35 + cc + nt * 0.85);
    const realmBase = 16 + Math.pow(state.realm + 1, 2.35) * 14;
    let total = realmBase * root.tuviMult * statMult * era.tuviMult * Math.max(0.35, 1 + (mods.tuviPct || 0));
    if(state.arrayOn) total *= 1.25;
    // Phạt Đạo Thương, Đan Độc, Già Yếu
    if(state.injury > 0) total *= Math.max(0.45, 1 - state.injury * 0.006);
    if(state.toxicity > 20) total *= Math.max(0.55, 1 - (state.toxicity - 20) * 0.005);
    const maxL = getMaxLifespan();
    if(!state.looseImmortal && state.age >= maxL * 0.85) total *= 0.72;
    if(state.bottleneck) total *= 0.30;
    return Math.max(5, Math.round(total));
  }

  function getBreakthroughChance(forceMode){
    const realm = TTTK.REALMS[state.realm];
    const mods = getTotalMods();
    const nt = getEffectiveStat("ngo_tinh");
    const tc = getEffectiveStat("tam_canh");
    const kv = getEffectiveStat("khi_van");
    // Hyperbolic stat contribution
    const statBonus = (0.36 * (nt * 0.45 + tc * 0.35 + kv * 0.25)) / (24 + nt * 0.45 + tc * 0.35 + kv * 0.25);
    let p = realm.baseBt + statBonus + (mods.btPct || 0) + (state.btPity || 0) + (state.btPillBuff || 0);
    if(!state.bottleneck) p += 0.06;
    p -= state.injury * 0.004;
    p -= Math.max(0, state.toxicity - 25) * 0.003;
    if(forceMode){
      p = p - 0.18 + (mods.forceBt || 0);
      if(state.bottleneck) p -= 0.08;
      return Math.max(0.05, Math.min(0.80, p));
    }
    return Math.max(0.08, Math.min(0.95, p));
  }

  // ============================================================
  // NHẬT KÝ & HỖ TRỢ TÁC ĐỘNG STATE
  // ============================================================
  function addLog(text, level){
    if(!state) return;
    state.logs.push({
      id: ++state.logSeq,
      year: state.year,
      age: state.age,
      realm: TTTK.REALMS[state.realm].name,
      level: level || "minor", // "minor" | "major" | "critical"
      text
    });
    if(state.logs.length > 900) state.logs.splice(0, state.logs.length - 900);
  }

  function gainTuvi(amount){
    if(!state || !amount) return;
    const need = realmNeed();
    const prev = state.tuvi;
    state.tuvi = Math.min(need, state.tuvi + Math.max(0, Math.round(amount)));
    autoStats.tuvi += Math.max(0, state.tuvi - prev);
  }

  function addStones(amount){
    if(!state) return;
    const mods = getTotalMods();
    const real = amount > 0 ? Math.max(1, Math.round(amount * Math.max(0.35, 1 + (mods.stonePct || 0)))) : amount;
    state.stones = Math.max(0, state.stones + real);
  }

  function addItem(itemId, qty){
    if(!state) return;
    state.items[itemId] = (state.items[itemId] || 0) + (qty || 1);
  }

  function addInjury(val){
    if(!state || val <= 0) return;
    const mods = getTotalMods();
    const real = Math.max(1, Math.round(val * Math.max(0.25, 1 - (mods.injRes || 0))));
    state.injury = Math.min(100, state.injury + real);
    addLog(`Kinh mạch chấn động, dính +${real} Đạo Thương (hiện ${state.injury}/100).`, real >= 18 ? "major" : "minor");
    if(state.injury >= 100){
      triggerNearDeath("Đạo Thương quá nặng, bản nguyên tan vỡ");
    }
  }

  function addToxicity(val){
    if(!state || val <= 0) return;
    const mods = getTotalMods();
    const real = Math.max(1, Math.round(val * Math.max(0.20, 1 - (mods.toxRes || 0))));
    state.toxicity = Math.min(100, state.toxicity + real);
  }

  function addManualExp(amount){
    if(!state || !state.activeManual) return;
    const mods = getTotalMods();
    const curM = getManualMods(state.activeManual, state.manuals[state.activeManual] || 0);
    const nt = getEffectiveStat("ngo_tinh");
    const mult = Math.max(0.5, (1 + nt * 0.015) * (1 + (mods.manualSpeed || 0) + (curM.expSpeedBonus || 0)));
    const gain = Math.max(1, Math.round(amount * mult));
    const prevLv = getManualLevelInfo(state.manuals[state.activeManual] || 0).cur.lv;
    state.manuals[state.activeManual] = Math.min(950, (state.manuals[state.activeManual] || 0) + gain);
    const nextLv = getManualLevelInfo(state.manuals[state.activeManual]).cur.lv;
    if(nextLv > prevLv){
      const m = TTTK.getById(TTTK.MANUALS, state.activeManual);
      const lvName = TTTK.MANUAL_LEVELS[nextLv].name;
      addLog(`【Công Pháp Đột Phá】 [${m.name}] đạt tới cảnh giới ${lvName}! Toàn bộ chỉ số công pháp tăng mạnh!`, "major");
    }
  }

  // Chống trùng Công Pháp (v23+)
  function grantManual(manualId, source){
    const m = TTTK.getById(TTTK.MANUALS, manualId);
    if(!m) return;
    if(state.manuals[manualId] !== undefined){
      // Đã sở hữu -> Chuyển hóa thành Tàn Quyển Đạo Vận
      const expGain = 140 + TTTK.RARITY[m.rarity].tier * 35;
      const stGain = Math.round(m.price * 0.45);
      addManualExp(expGain);
      gainTuvi(Math.round(realmNeed() * 0.14));
      addStones(stGain);
      addLog(`【Tàn Quyển Đạo Vận】 Đã sở hữu [${m.name}], tự chuyển hóa thành +${expGain} Lĩnh Ngộ, Tu Vi & +${stGain} Linh Thạch!`, "major");
    } else {
      state.manuals[manualId] = 0;
      addLog(`【Thu Được Công Pháp】 Từ ${source || "Kỳ Ngộ"} lĩnh hội được [${m.name}] (${TTTK.RARITY[m.rarity].name}). Xem & chuyển tu tại Tàng Kinh Các!`, "major");
    }
  }

  function switchManual(manualId){
    if(!state || state.manuals[manualId] === undefined || state.activeManual === manualId) return;
    const oldExp = state.manuals[state.activeManual] || 0;
    const carry = Math.round(oldExp * 0.40);
    state.activeManual = manualId;
    if(state.manuals[manualId] < carry) state.manuals[manualId] = carry;
    const m = TTTK.getById(TTTK.MANUALS, manualId);
    addLog(`Chuyển tu Công Pháp Chủ Tu sang [${m.name}] (kế thừa tối đa 40% độ lĩnh ngộ).`, "major");
    const cb = getComboMods();
    if(cb && cb.type === "signature") addLog(`★ 【LIÊN CHIÊU KÍCH HOẠT】 [${cb.name}] — ${cb.desc}`, "major");
    saveAll(); notify();
  }

  function sellManualCopy(manualId){
    if(!state || state.manuals[manualId] === undefined || state.activeManual === manualId) return;
    const m = TTTK.getById(TTTK.MANUALS, manualId);
    const val = Math.round(m.price * 0.45);
    delete state.manuals[manualId];
    addStones(val);
    addLog(`Chép bản thảo [${m.name}] đem bán tại phường thị, thu ${val} Linh Thạch.`, "minor");
    saveAll(); notify();
  }


  function addSkillExp(amount){
    if(!state || !state.activeSkill) return;
    const mods = getTotalMods();
    const curS = getSkillMods(state.activeSkill, state.skills[state.activeSkill] || 0);
    const nt = getEffectiveStat("ngo_tinh");
    const mult = Math.max(0.5, (1 + nt * 0.015) * (1 + (mods.manualSpeed || 0) * 0.6 + (curS.expSpeedBonus || 0)));
    const gain = Math.max(1, Math.round(amount * mult));
    const prevLv = getManualLevelInfo(state.skills[state.activeSkill] || 0).cur.lv;
    state.skills[state.activeSkill] = Math.min(950, (state.skills[state.activeSkill] || 0) + gain);
    const nextLv = getManualLevelInfo(state.skills[state.activeSkill]).cur.lv;
    if(nextLv > prevLv){
      const sk = TTTK.getById(TTTK.SKILLS, state.activeSkill);
      const lvName = TTTK.MANUAL_LEVELS[nextLv].name;
      addLog(`【Võ Kỹ Đột Phá】 [${sk.name}] đạt tới tầng ${lvName}! Chiến lực & hộ đạo tăng mạnh!`, "major");
    }
  }

  function grantSkill(skillId, source){
    const sk = TTTK.getById(TTTK.SKILLS, skillId);
    if(!sk) return;
    if(state.skills[skillId] !== undefined){
      const expGain = 140 + TTTK.RARITY[sk.rarity].tier * 35;
      const stGain = Math.round(sk.price * 0.45);
      addSkillExp(expGain);
      gainTuvi(Math.round(realmNeed() * 0.12));
      addStones(stGain);
      addLog(`【Võ Ý Tàn Bi】 Đã sở hữu [${sk.name}], tự chuyển hóa thành +${expGain} Lĩnh Ngộ Võ Kỹ, Tu Vi & +${stGain} Linh Thạch!`, "major");
    } else {
      state.skills[skillId] = 0;
      const elName = (TTTK.ELEMENTS[sk.elem] || {name:""}).name;
      addLog(`【Thu Được Võ Kỹ】 Từ ${source || "Kỳ Ngộ"} lĩnh hội [${sk.name}] (Hệ ${elName} • ${TTTK.RARITY[sk.rarity].name}). Xem tại Tàng Kinh Các!`, "major");
    }
  }

  function switchSkill(skillId){
    if(!state || state.skills[skillId] === undefined || state.activeSkill === skillId) return;
    const oldExp = state.skills[state.activeSkill] || 0;
    const carry = Math.round(oldExp * 0.40);
    state.activeSkill = skillId;
    if(state.skills[skillId] < carry) state.skills[skillId] = carry;
    const sk = TTTK.getById(TTTK.SKILLS, skillId);
    addLog(`Chuyển tu Võ Kỹ Chủ Tu sang [${sk.name}] (kế thừa tối đa 40% độ lĩnh ngộ).`, "major");
    const cb = getComboMods();
    if(cb && cb.type === "signature") addLog(`★ 【LIÊN CHIÊU KÍCH HOẠT】 [${cb.name}] — ${cb.desc}`, "major");
    saveAll(); notify();
  }

  function sellSkillCopy(skillId){
    if(!state || state.skills[skillId] === undefined || state.activeSkill === skillId) return;
    const sk = TTTK.getById(TTTK.SKILLS, skillId);
    const val = Math.round(sk.price * 0.45);
    delete state.skills[skillId];
    addStones(val);
    addLog(`Chép bí kíp [${sk.name}] đem bán tại phường thị, thu ${val} Linh Thạch.`, "minor");
    saveAll(); notify();
  }

  function activateCombo(comboId){
    if(!state) return;
    const cb = TTTK.getById(TTTK.COMBOS, comboId);
    if(!cb) return;
    if(state.manuals[cb.manual] === undefined || state.skills[cb.skill] === undefined) return;
    if(state.activeManual !== cb.manual){
      const carryM = Math.round((state.manuals[state.activeManual] || 0) * 0.40);
      state.activeManual = cb.manual;
      if(state.manuals[cb.manual] < carryM) state.manuals[cb.manual] = carryM;
    }
    if(state.activeSkill !== cb.skill){
      const carryS = Math.round((state.skills[state.activeSkill] || 0) * 0.40);
      state.activeSkill = cb.skill;
      if(state.skills[cb.skill] < carryS) state.skills[cb.skill] = carryS;
    }
    addLog(`★ 【KÍCH HOẠT LIÊN CHIÊU】 Chuyển tu song hành [${cb.name}] — ${cb.desc}`, "major");
    saveAll(); notify();
  }

  function grantArtifact(artifactId){
    const a = TTTK.getById(TTTK.ARTIFACTS, artifactId);
    if(!a) return;
    const inst = { uid: "art_" + (++state.uidSeq), id: a.id, dura: a.maxDura };
    state.artifacts.push(inst);
    // Tự động trang bị nếu ô đang trống
    if(!state.equipped[a.slot]){
      state.equipped[a.slot] = inst;
      state.artifacts = state.artifacts.filter(x => x.uid !== inst.uid);
      addLog(`【Pháp Bảo Nhận Chủ】 Thu được [${a.name}] và tự động trang bị vào ô ${a.slot==="defense"?"Hộ Thân":"Tu Luyện"}!`, "major");
    } else {
      addLog(`【Thu Được Pháp Bảo】 [${a.name}] đã cất vào túi Pháp Bảo.`, "major");
    }
  }

  function equipArtifact(uid){
    if(!state) return;
    const idx = state.artifacts.findIndex(x => x.uid === uid);
    if(idx < 0) return;
    const inst = state.artifacts[idx];
    const def = TTTK.getById(TTTK.ARTIFACTS, inst.id);
    if(!def) return;
    state.artifacts.splice(idx, 1);
    if(state.equipped[def.slot]) state.artifacts.push(state.equipped[def.slot]);
    state.equipped[def.slot] = inst;
    addLog(`Trang bị Pháp Bảo [${def.name}] (Độ bền ${inst.dura}%).`, "minor");
    saveAll(); notify();
  }

  function sellArtifact(uid){
    if(!state) return;
    const idx = state.artifacts.findIndex(x => x.uid === uid);
    if(idx < 0) return;
    const inst = state.artifacts[idx];
    const def = TTTK.getById(TTTK.ARTIFACTS, inst.id);
    const val = Math.round(def.price * 0.45 * (0.4 + 0.6 * (inst.dura / 100)));
    state.artifacts.splice(idx, 1);
    addStones(val);
    addLog(`Thanh lý Pháp Bảo [${def.name}], thu ${val} Linh Thạch.`, "minor");
    saveAll(); notify();
  }

  function damageArtifact(slot, amount){
    if(!state || !state.equipped[slot]) return false;
    const eq = state.equipped[slot];
    const def = TTTK.getById(TTTK.ARTIFACTS, eq.id);
    const mods = getTotalMods();
    const real = Math.max(2, Math.round(amount * Math.max(0.35, 1 - (mods.duraSave || 0))));
    eq.dura = Math.max(0, eq.dura - real);
    if(eq.dura === 0){
      state.equipped[slot] = null;
      addLog(`【Toái Liệt】 Pháp Bảo [${def.name}] vỡ tan thành tro bụi nhưng đã thay ngươi chắn trọn một đòn chí mạng!`, "critical");
      return true; // đã chắn đòn
    } else if(eq.dura <= 30){
      addLog(`Pháp Bảo [${def.name}] chỉ còn ${eq.dura}% Độ Bền [Rạn Nứt] (hiệu lực giảm 50%)!`, "major");
    }
    return false;
  }

  function repairEquipped(slot, useItem){
    if(!state || !state.equipped[slot]) return;
    const eq = state.equipped[slot];
    if(eq.dura >= 100) return;
    const def = TTTK.getById(TTTK.ARTIFACTS, eq.id);
    if(useItem){
      if((state.items["tinh_hoa"] || 0) < 1) return;
      state.items["tinh_hoa"]--;
      eq.dura = Math.min(100, eq.dura + 35);
      addLog(`Dùng Tinh Hoa Tu Sửa phục hồi [${def.name}] lên ${eq.dura}% Độ Bền.`, "minor");
    } else {
      const missing = 100 - eq.dura;
      const cost = Math.max(15, Math.round(missing * (0.5 + TTTK.RARITY[def.rarity].tier * 0.45) * getPriceMult()));
      if(state.stones < cost){ addLog(`Không đủ ${cost} Linh Thạch để tu sửa [${def.name}].`, "minor"); notify(); return; }
      state.stones -= cost;
      eq.dura = 100;
      addLog(`Tốn ${cost} Linh Thạch tu sửa hoàn mỹ [${def.name}] (100% Độ Bền).`, "minor");
    }
    saveAll(); notify();
  }

  function repairAllEquipped(addVal){
    ["defense","cultivate"].forEach(slot => {
      if(state.equipped[slot]) state.equipped[slot].dura = Math.min(100, state.equipped[slot].dura + addVal);
    });
  }

  function refinePillsToRepair(){
    if(!state) return;
    const pillIds = ["dan_tulin","dan_trucco","dan_thanh","dan_hoixuan"];
    let total = 0;
    for(const id of pillIds) total += (state.items[id] || 0);
    if(total < 2){ addLog("Cần ít nhất 2 viên đan dược dư thừa để luyện hóa thành Tinh Hoa Tu Sửa.", "minor"); notify(); return; }
    let need = 2;
    for(const id of pillIds){
      while(need > 0 && (state.items[id] || 0) > 0){
        state.items[id]--; need--;
      }
    }
    addItem("tinh_hoa", 1);
    addLog("Luyện hóa 2 viên đan thừa thành công, thu được 1 Tinh Hoa Tu Sửa!", "minor");
    saveAll(); notify();
  }

  function addRelation(type, name, realm, note){
    if(!state) return;
    if(type === "ally" && state.vows.includes("thien_sat")) return;
    if(state.relations.length >= 8) state.relations.shift();
    state.relations.push({ id:"rel_"+(++state.uidSeq), type, name, realm: Math.min(9, realm), note });
  }

  // ============================================================
  // DÙNG VẬT PHẨM, TĨNH DƯỠNG & KHAI TRẬN TỤ LINH
  // ============================================================
  function useItem(itemId){
    if(!state || state.dead || (state.items[itemId] || 0) <= 0) return;
    const item = TTTK.getById(TTTK.ITEMS, itemId);
    if(!item) return;
    if(state.vows.includes("vo_dan") && (item.type === "pill" || item.type === "btpill" || item.type === "life")){
      addLog("【Vô Đan Chi Đạo】 Lời thề cấm dùng đan tăng Tu Vi / Đột Phá / Diên Thọ!", "major");
      notify(); return;
    }
    if(item.type === "repair"){
      const slot = state.equipped.defense && state.equipped.defense.dura < 100 ? "defense" :
                   (state.equipped.cultivate && state.equipped.cultivate.dura < 100 ? "cultivate" : null);
      if(!slot){ addLog("Không có Pháp Bảo trang bị nào cần tu sửa.", "minor"); notify(); return; }
      repairEquipped(slot, true);
      return;
    }

    state.items[itemId]--;
    const mods = getTotalMods();
    if(item.type === "pill" || item.type === "btpill"){
      state.pillCount = (state.pillCount || 0) + 1;
      // Kháng Dược (giảm hiệu quả khi ăn nhiều đan)
      const resFactor = Math.max(0.35, 1 - Math.max(0, state.pillCount - 3) * 0.06 * Math.max(0.4, 1 - (mods.pillResCut||0)));
      const boost = 1 + (mods.pillBoost || 0);
      if(item.tuvi){
        const gain = Math.round(item.tuvi * (1 + state.realm * 0.55) * resFactor * boost);
        gainTuvi(gain);
        addLog(`Phục dụng [${item.name}], hấp thụ +${gain} Tu Vi (hiệu lực dược tính ${Math.round(resFactor*100)}%).`, "minor");
      }
      if(item.btBuff){
        const buff = Number((item.btBuff * Math.max(0.6, resFactor)).toFixed(3));
        state.btPillBuff = Math.min(0.28, Math.max(state.btPillBuff, buff));
        if(state.bottleneck){ state.bottleneck = false; addLog(`Dược lực [${item.name}] đánh tan Bình Cảnh và +${Math.round(buff*100)}% tỷ lệ Đột Phá lần tới!`, "major"); }
        else addLog(`Phục dụng [${item.name}], tăng +${Math.round(buff*100)}% tỷ lệ Đột Phá lần tới!`, "major");
      }
      if(item.tox) addToxicity(item.tox);
    } else if(item.type === "detox"){
      state.toxicity = Math.max(0, state.toxicity - item.detox);
      addLog(`Phục dụng [${item.name}], thanh tẩy -${item.detox} Đan Độc.`, "minor");
    } else if(item.type === "heal"){
      state.injury = Math.max(0, state.injury - item.heal);
      if(item.tox) addToxicity(item.tox);
      addLog(`Phục dụng [${item.name}], chữa trị -${item.heal} Đạo Thương.`, "minor");
    } else if(item.type === "life"){
      state.lifeFruitUsed = (state.lifeFruitUsed || 0) + 1;
      const gain = Math.max(8, Math.round(item.life / Math.pow(1.35, state.lifeFruitUsed - 1)));
      state.lifespanBonus += gain;
      if(item.tox) addToxicity(item.tox);
      addLog(`Luyện hóa [${item.name}], thọ nguyên tăng trực tiếp +${gain} năm!`, "major");
    } else if(item.type === "manual"){
      addManualExp(item.mexp);
      addSkillExp(Math.round(item.mexp * 0.8));
      addLog(`Thưởng thức [${item.name}], linh đài thanh minh, lĩnh ngộ Công Pháp & Võ Kỹ tăng mạnh!`, "minor");
    }
    saveAll(); notify();
  }

  function toggleArray(){
    if(!state || state.dead) return;
    state.arrayOn = !state.arrayOn;
    addLog(state.arrayOn ? "Kích hoạt Tụ Linh Trận (+25% Tu Vi/năm, tiêu hao Linh Thạch mỗi năm)." : "Đã tắt Tụ Linh Trận để tiết kiệm Linh Thạch.", "minor");
    saveAll(); notify();
  }

  function restAndHeal(){
    if(!state || state.dead) return;
    if(state.injury <= 0 && state.toxicity <= 0){
      addLog("Thân thể khỏe mạnh, không có Đạo Thương hay Đan Độc cần tĩnh dưỡng.", "minor");
      notify(); return;
    }
    const cost = Math.round((30 + state.realm * 25) * getPriceMult());
    if(state.stones < cost){
      addLog(`Cần ${cost} Linh Thạch để mua linh dược tĩnh dưỡng trị thương.`, "minor");
      notify(); return;
    }
    state.stones -= cost;
    state.injury = Math.max(0, state.injury - 25);
    state.toxicity = Math.max(0, state.toxicity - 25);
    addLog(`Tốn ${cost} Linh Thạch điều tức tĩnh dưỡng (-25 Đạo Thương, -25 Đan Độc).`, "minor");
    saveAll(); notify();
  }

  // ============================================================
  // NHẬP THẾ KHỞI TẠO KIẾP MỚI
  // ============================================================
  function startNewLife(opts){
    stopAuto();
    autoStats = { years:0, tuvi:0, reason:"" };
    const seed = (opts.seed && opts.seed.trim()) ? opts.seed.trim().toUpperCase() : randomSeedString();
    const name = (opts.name && opts.name.trim()) ? opts.name.trim() : "Vô Danh Đạo Nhân";
    const vows = Array.isArray(opts.vows) ? opts.vows.slice() : [];
    const alloc = opts.alloc || { can_cot:6, ngo_tinh:6, khi_van:6, tam_canh:5, co_duyen:5 };

    // Khởi tạo state tạm để gieo PRNG chuẩn determinism theo Seed
    state = normalizeState({
      name, seed,
      rngState: hashStr(seed),
      year: 1, age: 16, realm: 0, tuvi: 0,
      stones: vows.includes("ban_han") ? 0 : 60,
      stats: Object.assign({}, alloc),
      rootId: "ngu_hanh",
      talents: [],
      vows,
      eraId: "thai_binh",
      eraLeft: 110,
      eraEventDone: false,
      injury: 0, toxicity: 0, bottleneck: false,
      pillCount: 0, lifeFruitUsed: 0,
      lifespanBonus: 0, lifespanPenalty: 0, extraSoftCap: 0,
      btPity: 0, btPillBuff: 0,
      arrayOn: false,
      rootElems: [],
      manuals: { m_dan_khi: 0 },
      activeManual: "m_dan_khi",
      skills: { s_co_so_quyen: 0 },
      activeSkill: "s_co_so_quyen",
      items: { dan_tulin: 1 },
      artifacts: [],
      equipped: { defense:null, cultivate:null },
      relations: [],
      disciple: null,
      seenEvents: {},
      eventCooldowns: {},
      recentEvents: [],
      noEventStreak: 0,
      activeEvent: null,
      pendingModal: null, // tribulation | nearDeath | ending
      possessCount: 0,
      looseImmortal: false,
      looseTribCount: 0,
      looseNextTrib: 0,
      reviveUsed: false,
      forceSuccessCount: 0,
      dead: false,
      deathCause: "",
      endingTitle: "",
      logSeq: 0,
      uidSeq: 0,
      logs: [],
      luck: { rolls:0, expSum:0, actSum:0, varSum:0, best:null, worst:null }
    });

    // 1. Gieo Linh Căn theo Mulberry32 Seed
    const root = weightedPick(TTTK.SPIRIT_ROOTS, r => r.weight);
    state.rootId = root.id;
    state.rootElems = rollRootElems(root.id);

    // 2. Gieo 3 Thiên Phú Thuần RNG bài trừ nhóm
    state.talents = rollPureRngTalents();
    const fusions = getActiveFusions(state.talents);

    // 3. Gieo Thiên Thời khởi đầu
    const startEra = pick(TTTK.WORLD_ERAS);
    state.eraId = startEra.id;
    state.eraLeft = 80 + Math.floor(rng() * 71);

    // 4. Ghi nhận khám phá vào Meta
    state.talents.forEach(id => { meta.seenTalents[id] = true; });
    fusions.forEach(f => { meta.discoveredFusions[f.id] = true; });

    // 5. Cộng chỉ số bẩm sinh từ Linh Căn & 3 Thiên Phú (chặn trần đầu kiếp mềm)
    if(root.stat){
      for(const k of Object.keys(root.stat)) state.stats[k] = Math.max(1, (state.stats[k]||5) + root.stat[k]);
    }
    state.talents.forEach(id => {
      const t = TTTK.getById(TTTK.TALENTS, id);
      if(!t || !t.mods) return;
      if(t.mods.stat){
        for(const k of Object.keys(t.mods.stat)) state.stats[k] = Math.max(1, (state.stats[k]||5) + t.mods.stat[k]);
      }
      if(t.mods.startStones && !vows.includes("ban_han")){
        state.stones = Math.max(0, state.stones + t.mods.startStones);
      }
      if(t.mods.startPills) addItem("dan_tulin", t.mods.startPills);
    });

    // Nhật ký mở đầu
    const tNames = state.talents.map(id => (TTTK.getById(TTTK.TALENTS, id)||{}).name).join(" • ");
    addLog(`━━━ KHAI KIẾP LUÂN HỒI • SEED ${seed} ━━━`, "critical");
    addLog(`【Thiên Mệnh Khai Kiếp】 ${name} nhập thế với [${root.name}], mang 3 Thiên Phú: ${tNames}.`, "major");
    if(fusions.length){
      addLog(`★ KÍCH HOẠT ẤN CỘNG HƯỞNG BIẾN DỊ ĐỎ: ${fusions.map(f=>f.name).join(", ")}!`, "critical");
    }
    addLog(`Thiên Thời hiện tại: [${startEra.name}] (${state.eraLeft} năm). ${startEra.desc}`, "major");

    saveAll();

    const ceremonyPayload = { name, seed, rootId: state.rootId, rootElems: state.rootElems, talents: state.talents, fusions };
    if(meta.settings.ceremony && TTTK.Ceremony){
      TTTK.Ceremony.play(ceremonyPayload, () => notify());
    } else {
      notify();
    }
  }

  // ============================================================
  // QUA 1 NĂM (ANNUAL TICK)
  // ============================================================
  function advanceYear(){
    if(!state || state.dead) return "dead";
    if(state.activeEvent) return "event";
    if(state.pendingModal) return "modal";

    state.year++;
    state.age++;
    const realm = TTTK.REALMS[state.realm];
    const mods = getTotalMods();

    // 1. Tụ Linh Trận chi phí hàng năm
    if(state.arrayOn){
      const arrCost = Math.round((8 + state.realm * 14) * getPriceMult());
      if(state.stones >= arrCost){
        state.stones -= arrCost;
      } else {
        state.arrayOn = false;
        addLog("Linh Thạch không đủ duy trì, Tụ Linh Trận tự động tắt.", "minor");
      }
    }

    // 2. Linh Thạch bị động (như Lục Ngọc Tiểu Bình)
    if(mods.yearlyStones > 0) addStones(mods.yearlyStones);

    // 3. Tu luyện Tu Vi & Lĩnh Ngộ Công Pháp
    const gain = getYearlyTuvi();
    const wasFull = state.tuvi >= realm.need;
    gainTuvi(gain);
    addManualExp(8 + Math.floor(state.realm * 2.5));
    addSkillExp(7 + Math.floor(state.realm * 2.2));

    // Bình Cảnh xuất hiện tự nhiên khi chạm 75% Tu Vi từ Trúc Cơ trở lên
    let hitBottleneck = false;
    if(!state.bottleneck && state.realm >= 1 && state.tuvi >= realm.need * 0.75 && state.tuvi < realm.need){
      const bnChance = state.rootId === "thien_linh" && state.realm <= 2 ? 0.02 : 0.14;
      if(rng() < bnChance){
        state.bottleneck = true;
        hitBottleneck = true;
        addLog("【Bình Cảnh】 Kinh mạch đình trệ, tốc độ tu luyện giảm mạnh! Hãy tìm kỳ ngộ, uống đan đột phá hoặc liều Cường Hành Xung Quan.", "major");
      }
    }

    // 4. Tự nhiên tiêu tan nhẹ Đan Độc / Đạo Thương mỗi năm
    if(state.toxicity > 0) state.toxicity = Math.max(0, state.toxicity - 2);
    if(state.injury > 0 && rng() < 0.45) state.injury = Math.max(0, state.injury - 1);

    // 5. Tiến trình Đồ Đệ & Quan Hệ (Túc Địch / Ân Nhân tự tu luyện)
    if(state.disciple && state.disciple.stage < 3) state.disciple.years++;
    if(state.year % 18 === 0 && state.relations.length){
      state.relations.forEach(r => { if(r.realm < 9 && rng() < 0.35) r.realm++; });
    }

    // 6. Thiên Thời Thế Cục Động (xoay vòng mỗi 80-150 năm)
    let eraShifted = false;
    state.eraLeft--;
    if(state.eraLeft <= 0){
      const others = TTTK.WORLD_ERAS.filter(e => e.id !== state.eraId);
      const nextEra = pick(others);
      state.eraId = nextEra.id;
      state.eraLeft = 80 + Math.floor(rng() * 71);
      state.eraEventDone = false;
      eraShifted = true;
      addLog(`━━━ THIÊN THỜI DỊCH CHUYỂN: [${nextEra.name.toUpperCase()}] (${state.eraLeft} năm) ━━━ ${nextEra.desc}`, "critical");
    }

    // 7. Kiểm tra Tán Tiên Chi Kiếp (nếu là Tán Tiên, cứ 50 năm 1 đợt)
    if(state.looseImmortal && state.year >= state.looseNextTrib){
      state.looseNextTrib = state.year + 50;
      startTribulation(true);
      saveAll(); notify();
      return "modal";
    }

    // 8. Kiểm tra Tuổi Thọ
    const maxLife = getMaxLifespan();
    if(!state.looseImmortal && state.age >= maxLife){
      triggerNearDeath("Thọ nguyên cạn kiệt, đại hạn đã tới");
      saveAll(); notify();
      return "modal";
    }

    // 9. Túc Địch phục kích khi yếu (Đạo Thương/Đan Độc cao) hoặc thời loạn
    const era = TTTK.getById(TTTK.WORLD_ERAS, state.eraId) || TTTK.WORLD_ERAS[0];
    const nemeses = state.relations.filter(r => r.type === "nemesis");
    let ambushRate = 0.02 + (era.ambushDelta || 0) + (mods.ambushAdd || 0) - (mods.ambushCut || 0)*0.04;
    if(nemeses.length) ambushRate += 0.035 + (state.injury >= 25 ? 0.04 : 0);
    if(state.realm >= 1 && rng() < Math.max(0.005, ambushRate)){
      const foe = nemeses.length ? pick(nemeses) : { name:"Tán Tu Cướp Đạo", realm: state.realm };
      const allies = state.relations.filter(r => r.type === "ally");
      if(allies.length && rng() < 0.25 + (mods.allyRate || 0)*0.2){
        const a = pick(allies);
        addLog(`【Ân Nhân Tương Trợ】 ${foe.name} định đánh lén nhưng Ân Nhân [${a.name}] kịp thời xuất hiện bức lui địch thủ!`, "major");
      } else {
        const winRate = 0.55 + (getCombatPower() - foe.realm * 20) * 0.006;
        if(rollLucky(winRate, "Chống Phục Kích")){
          const loot = 60 + foe.realm * 50;
          addStones(loot);
          addLog(`【Phản Sát Phục Kích】 ${foe.name} đánh lén bất thành, bị ngươi đánh bại (+${loot} Linh Thạch)!`, "major");
        } else {
          const blocked = damageArtifact("defense", 18);
          if(!blocked){
            addInjury(14 + Math.min(12, foe.realm * 2));
            addLog(`【Bị Phục Kích】 ${foe.name} bất ngờ tập kích khiến ngươi bị thương!`, "major");
          }
        }
      }
    }

    // 10. Sinh Kỳ Ngộ (Tần suất 36%-46% + Bảo Hiểm Kỳ Ngộ 3 năm!)
    if(!state.dead && !state.pendingModal){
      const evRate = Math.min(0.65, 0.36 + (mods.eventBonus || 0) + (state.eraId === "hong_mong" ? 0.08 : 0) + getEffectiveStat("co_duyen") * 0.002);
      const mustTrigger = state.noEventStreak >= 3;
      if(mustTrigger || rng() < evRate){
        const ev = TTTK.pickAnnualEvent(publicAPI, state);
        if(ev){
          state.activeEvent = ev;
          state.noEventStreak = 0;
          addLog(`【Kỳ Ngộ】 ${ev.title} — hãy đưa ra quyết định!`, "major");
        } else {
          state.noEventStreak++;
        }
      } else {
        state.noEventStreak++;
        if(state.year % 4 === 0){
          addLog(`Năm thứ ${state.year} (${state.age} tuổi): Tĩnh tọa tu luyện, thu nhận +${gain} Tu Vi.`, "minor");
        }
      }
    }

    saveAll();
    notify();

    // Trả về lý do tự ngắt cho Bế Quan Tự Dừng
    if(state.dead) return "dead";
    if(state.pendingModal) return "modal";
    if(autoStops.event && state.activeEvent) return "Gặp Kỳ Ngộ mới";
    if(autoStops.realmFull && !wasFull && state.tuvi >= realm.need) return "Tu Vi đã viên mãn (sẵn sàng Đột Phá)";
    if(autoStops.bottleneck && hitBottleneck) return "Chạm Bình Cảnh";
    if(autoStops.eraShift && eraShifted) return "Thiên Thời vừa dịch chuyển";
    if(autoStops.lowLife && !state.looseImmortal && state.age >= maxLife * 0.90) return "Thọ Nguyên còn dưới 10%";
    if(autoStops.injury && state.injury >= 45) return "Đạo Thương nguy hiểm (≥45)";
    if(autoStops.duraLow && ((state.equipped.defense && state.equipped.defense.dura <= 30) || (state.equipped.cultivate && state.equipped.cultivate.dura <= 30))) return "Pháp Bảo Rạn Nứt (≤30%)";
    return null;
  }

  function resolveEventChoice(idx){
    if(!state || !state.activeEvent) return;
    const ev = state.activeEvent;
    const ch = ev.choices[idx];
    if(!ch) return;
    if(ch.req && !ch.req(state)) return;
    state.activeEvent = null;
    const resultText = ch.run(publicAPI, state);
    addLog(`【${ev.title}】 ${resultText}`, "major");
    saveAll();
    notify();
  }

  // ============================================================
  // ĐỘT PHÁ & CƯỜNG HÀNH XUNG QUAN (v21-v24)
  // ============================================================
  function attemptBreakthrough(forceMode){
    if(!state || state.dead || state.activeEvent || state.pendingModal) return;
    const realm = TTTK.REALMS[state.realm];
    if(state.tuvi < realm.need){
      addLog("Tu Vi chưa đạt viên mãn để Đột Phá!", "minor"); notify(); return;
    }
    if(!forceMode && state.bottleneck){
      addLog("Đang kẹt Bình Cảnh! Hãy hóa giải Bình Cảnh trước hoặc dùng Cường Hành Xung Quan.", "major"); notify(); return;
    }

    const prob = getBreakthroughChance(forceMode);
    const ok = rollLucky(prob, forceMode ? "Cường Hành Xung Quan" : "Thuận Thiên Đột Phá");
    state.btPillBuff = 0;

    if(ok){
      state.btPity = 0;
      state.bottleneck = false;
      if(forceMode){
        state.forceSuccessCount = (state.forceSuccessCount || 0) + 1;
        if(state.extraSoftCap < 10) state.extraSoftCap = Math.min(10, state.extraSoftCap + 2);
        // +2 chỉ số cao nhất & +12 thọ nguyên
        let bestK = "can_cot";
        TTTK.STAT_KEYS.forEach(k => { if(state.stats[k] > state.stats[bestK]) bestK = k; });
        addStat(bestK, 2);
        state.lifespanBonus += 12;
        addLog(`★ 【PHÁ KÉN THÀNH ĐIỆP】 Cường Hành Xung Quan thành công! +2 Soft Cap vĩnh viễn, +2 ${TTTK.STAT_LABELS[bestK]}, +12 năm Thọ Nguyên!`, "critical");
      }
      // Nếu cảnh giới tiếp theo có Lôi Kiếp (Kết Đan trở lên) hoặc Độ Kiếp Phi Thăng
      const nextRealmIdx = state.realm + 1;
      const tribWaves = nextRealmIdx < TTTK.REALMS.length ? TTTK.REALMS[nextRealmIdx].trib : 9;
      if(tribWaves > 0){
        startTribulation(false, nextRealmIdx, tribWaves);
      } else {
        completeRealmAdvance(nextRealmIdx);
      }
    } else {
      const mods = getTotalMods();
      const pityAdd = 0.08 + (mods.pityExtra || 0);
      state.btPity = Math.min(0.24, state.btPity + pityAdd);
      state.tuvi = Math.round(realm.need * (forceMode ? 0.65 : 0.78));
      const inj = forceMode ? 24 : (state.vows.includes("tam_ma") ? 20 : 12);
      addInjury(inj);
      if(state.vows.includes("tam_ma")) addStat("tam_canh", -1);
      addLog(`【Đột Phá Thất Bại】 Tỷ lệ ${Math.round(prob*100)}% không thành, tích lũy Đạo Vận lên +${Math.round(state.btPity*100)}%.`, "major");
      if(forceMode && rng() < 0.20){
        triggerNearDeath("Cường Hành Xung Quan thất bại, kinh mạch đoạn tuyệt");
      }
    }
    saveAll(); notify();
  }

  function completeRealmAdvance(nextRealmIdx){
    if(nextRealmIdx >= TTTK.REALMS.length){
      finishLife("Phi Thăng Tiên Giới — Vạn Cổ Trường Tồn", "Vượt qua Cửu Trọng Thiên Kiếp, bạch nhật phi thăng!", true);
      return;
    }
    state.realm = nextRealmIdx;
    state.tuvi = 0;
    state.bottleneck = false;
    state.btPity = 0;
    const r = TTTK.REALMS[state.realm];
    TTTK.STAT_KEYS.forEach(k => addStat(k, 1));
    addLog(`━━━ TẤN THĂNG ĐẠI CẢNH GIỚI: ${r.name.toUpperCase()} ━━━ Thọ nguyên & Trần chỉ số đại tăng!`, "critical");
    // Thiên Đạo Tẩy Lễ nếu vượt kiếp trong Thiên Đạo Bạo Loạn
    if(state.eraId === "bao_loan" && r.trib > 0){
      state.extraSoftCap = Math.min(14, (state.extraSoftCap||0) + 2);
      addStat("can_cot", 2); addStat("tam_canh", 1);
      addLog("★ 【Thiên Đạo Tẩy Lễ】 Độ kiếp thành công giữa kỳ Thiên Đạo Bạo Loạn: +2 Soft Cap, +2 Căn Cốt, +1 Tâm Cảnh!", "critical");
    }
  }

  // ============================================================
  // ĐỘ LÔI KIẾP — 3 CHIẾN PHÁP TỪNG ĐẠO (v21-v24)
  // ============================================================
  function startTribulation(isLoose, nextRealmIdx, waves){
    stopAuto("Độ Lôi Kiếp");
    const total = isLoose ? (3 + Math.min(6, state.looseTribCount)) : (waves || 3);
    state.pendingModal = {
      type: "tribulation",
      isLoose: !!isLoose,
      nextRealmIdx: nextRealmIdx,
      wave: 1,
      total: total,
      hp: 100,
      swallowSuccess: 0,
      log: [`Mây đen vần vũ phủ kín cửu thiên — ${isLoose ? `Tán Tiên Chi Kiếp lần ${state.looseTribCount+1}` : `Thiên Lôi Đại Kiếp (${total} đạo)`} sắp giáng xuống!`]
    };
  }

  function chooseTribulationTactic(tactic){
    if(!state || !state.pendingModal || state.pendingModal.type !== "tribulation") return;
    const T = state.pendingModal;
    const mods = getTotalMods();
    const era = TTTK.getById(TTTK.WORLD_ERAS, state.eraId) || TTTK.WORLD_ERAS[0];
    const pressure = (era.tribDelta || 0) + (T.isLoose ? state.looseTribCount * 0.04 : 0) + T.wave * 0.03;

    let dmg = 0;
    let msg = "";
    if(tactic === "guard"){
      // Ngự Bảo Hộ Thân: An toàn nhất, hao độ bền pháp bảo
      const res = Math.min(0.75, 0.30 + (mods.tribRes || 0) - pressure * 0.5);
      const blocked = damageArtifact("defense", 14);
      dmg = blocked ? 0 : Math.max(6, Math.round((24 + T.wave * 4) * (1 - res)));
      msg = blocked
        ? `Đạo Lôi thứ ${T.wave}: Pháp Bảo Hộ Thân vỡ nát chắn sạch thiên lôi (0 sát thương)!`
        : `Đạo Lôi thứ ${T.wave} [Ngự Bảo Hộ Thân]: Ổn định chống đỡ, chịu ${dmg} sát thương nguyên khí.`;
    } else if(tactic === "burn"){
      // Thiêu Đốt Bản Nguyên: -8 Thọ (hoặc giảm Tu Vi nếu Tán Tiên), sát thương cực thấp
      if(!state.looseImmortal) state.lifespanPenalty += 8;
      else state.tuvi = Math.max(0, Math.round(state.tuvi * 0.85));
      dmg = Math.max(3, Math.round(10 + T.wave * 2));
      msg = `Đạo Lôi thứ ${T.wave} [Thiêu Đốt Bản Nguyên]: Đốt sinh cơ hóa giải hầu hết kiếp lôi (chỉ chịu ${dmg} sát thương)!`;
    } else if(tactic === "swallow"){
      // Thôn Lôi Đoán Thể: Cược mệnh! Thành công nhận chỉ số, thất bại ăn đòn đau
      const rate = Math.max(0.20, Math.min(0.85, 0.52 + (mods.tribRes || 0) + (getEffectiveStat("can_cot") - 18)*0.008 - pressure));
      if(rollLucky(rate, "Thôn Lôi Đoán Thể")){
        T.swallowSuccess++;
        dmg = Math.max(4, Math.round(12 + T.wave * 2));
        addStat("can_cot", 1);
        msg = `Đạo Lôi thứ ${T.wave} [Thôn Lôi Thành Công!]: Dẫn thiên lôi nhập thể (+1 Căn Cốt), chỉ chịu ${dmg} sát thương!`;
      } else {
        dmg = Math.round(34 + T.wave * 6);
        msg = `Đạo Lôi thứ ${T.wave} [Thôn Lôi Phản Phệ!]: Lôi lực cuồng bạo xé rách kinh mạch, chịu ${dmg} sát thương nặng!`;
      }
    }

    T.hp = Math.max(0, T.hp - dmg);
    T.log.push(msg);

    if(T.hp <= 0){
      // Kiểm tra Niết Bàn Thiên Phượng Huyết cứu 1 mạng
      if(mods.reviveOnce && !state.reviveUsed){
        state.reviveUsed = true;
        T.hp = 45;
        T.log.push("★ 【Niết Bàn Thiên Phượng Huyết】 Phượng hỏa tái sinh, giữ lại 45% nguyên khí tiếp tục độ kiếp!");
      } else {
        state.pendingModal = null;
        addLog(`Độ kiếp thất bại tại Đạo Lôi thứ ${T.wave}/${T.total}!`, "critical");
        triggerNearDeath("Thân tử đạo tiêu dưới Thiên Lôi Đại Kiếp");
        saveAll(); notify(); return;
      }
    }

    if(T.wave >= T.total){
      // Vượt kiếp thành công!
      const sw = T.swallowSuccess;
      const isLoose = T.isLoose;
      const nextR = T.nextRealmIdx;
      state.pendingModal = null;
      if(sw >= 2){
        state.extraSoftCap = Math.min(14, (state.extraSoftCap||0) + 1);
        addStat("can_cot", 2); addStat("tam_canh", 1);
        addLog(`★ 【LÔI ĐÌNH TẨY TỦY】 Thôn Lôi thành công ${sw} lần: +1 Soft Cap, +2 Căn Cốt, +1 Tâm Cảnh!`, "critical");
      }
      if(isLoose){
        state.looseTribCount++;
        addLog(`【Vượt Tán Tiên Chi Kiếp lần ${state.looseTribCount}/9】 Nguyên thần càng thêm bất diệt!`, "critical");
        if(state.looseTribCount >= 9){
          finishLife("Cửu Kiếp Tán Tiên — Độc Đoạn Vạn Cổ", "Vượt trọn Cửu Kiếp Tán Tiên, đứng ngang hàng Tiên Đế!", true);
        }
      } else {
        completeRealmAdvance(nextR);
      }
    } else {
      T.wave++;
    }
    saveAll(); notify();
  }

  // ============================================================
  // SINH TỬ MÔN — CẤM THUẬT CẬN TỬ (ĐOẠT XÁ / BINH GIẢI TÁN TIÊN)
  // ============================================================
  function triggerNearDeath(cause){
    stopAuto("Cận Tử");
    const mods = getTotalMods();
    if(mods.reviveOnce && !state.reviveUsed && !cause.includes("Thọ nguyên")){
      state.reviveUsed = true;
      state.injury = Math.min(40, state.injury);
      addLog("★ 【Niết Bàn Thiên Phượng Huyết】 Tự động kích hoạt cứu ngươi thoát khỏi cửa tử một lần!", "critical");
      return;
    }
    // Từ Trúc Cơ (realm >= 2) mở Sinh Tử Môn cho phép cược mệnh Đoạt Xá / Binh Giải
    const canPossess = state.realm >= 2 && state.possessCount < 2;
    const canLoose = state.realm >= 4 && !state.looseImmortal;
    if(canPossess || canLoose){
      state.pendingModal = {
        type: "nearDeath",
        cause,
        canPossess,
        canLoose
      };
    } else {
      finishLife(state.realm >= 3 ? "Tọa Hóa An Nhiên" : "Vẫn Lạc Giữa Đường", cause, false);
    }
  }

  function openManualNearDeath(){
    if(!state || state.dead || state.activeEvent || state.pendingModal) return;
    const maxL = getMaxLifespan();
    if(state.looseImmortal || state.realm < 2 || state.age < maxL * 0.95) return;
    triggerNearDeath("Chủ động khai mở Cấm Thuật Cận Tử trước khi đại hạn tới");
    saveAll(); notify();
  }

  function resolveNearDeath(action){
    if(!state || !state.pendingModal || state.pendingModal.type !== "nearDeath") return;
    const M = state.pendingModal;
    state.pendingModal = null;

    if(action === "possess" && M.canPossess){
      const rate = Math.max(0.30, Math.min(0.88, 0.62 + (getEffectiveStat("tam_canh") - 14)*0.01 - state.possessCount * 0.14));
      if(rollLucky(rate, "Cấm Thuật Đoạt Xá")){
        state.possessCount++;
        state.age = 22;
        state.injury = 20;
        state.toxicity = 0;
        state.lifespanPenalty = Math.max(0, state.lifespanPenalty - 20);
        const newRoot = weightedPick(TTTK.SPIRIT_ROOTS, r => r.weight);
        state.rootId = newRoot.id;
        state.rootElems = rollRootElems(newRoot.id);
        addStat("tam_canh", -4);
        addRelation("nemesis", "Tông Chủ Gia Tộc Bị Đoạt Xá", Math.min(9, state.realm + 1), "Thù diệt thân đệ tử");
        addLog(`★ 【ĐOẠT XÁ THÀNH CÔNG (${state.possessCount}/2)】 Làm mới tuổi tác về 22 tuổi, nhận Linh Căn [${newRoot.name}], -4 Tâm Cảnh & kết thù Túc Địch cấp cao!`, "critical");
      } else {
        finishLife("Đoạt Xá Phản Phệ — Hồn Phi Phách Tán", "Thần hồn phản phệ khi cưỡng ép đoạt xá.", false);
      }
    } else if(action === "loose" && M.canLoose){
      const rate = Math.max(0.35, Math.min(0.86, 0.58 + (getEffectiveStat("ngo_tinh") - 18)*0.01));
      if(rollLucky(rate, "Binh Giải Tán Tiên")){
        state.looseImmortal = true;
        state.looseTribCount = 0;
        state.looseNextTrib = state.year + 50;
        state.injury = 0; state.toxicity = 0;
        addLog("★ 【BINH GIẢI TÁN TIÊN THÀNH CÔNG】 Từ bỏ nhục thân, bất tử tuổi già! Mỗi 50 năm phải đối mặt 1 đợt Tán Tiên Chi Kiếp (vượt 9 kiếp đạt Đại Kết Cục Cửu Kiếp Tán Tiên)!", "critical");
      } else {
        finishLife("Binh Giải Thất Bại — Hóa Thành Kiếp Tro", "Nguyên thần không chịu nổi binh giải phản phệ.", false);
      }
    } else {
      finishLife(state.realm >= 4 ? "Tọa Hóa An Nhiên" : "Vẫn Lạc Giữa Đường", M.cause, false);
    }
    saveAll(); notify();
  }

  // ============================================================
  // KẾT THÚC KIẾP SỐNG, TÍNH ĐIỂM LUÂN HỒI (RP), CỔ MỘ & TIỀN KIẾP
  // ============================================================
  function finishLife(endingTitle, cause, isGrand){
    stopAuto();
    state.dead = true;
    state.deathCause = cause;
    state.endingTitle = endingTitle;

    // Nếu đạt Đại Kết Cục đặc biệt theo chỉ số / công pháp
    if(isGrand && endingTitle.includes("Phi Thăng")){
      if(state.talents.includes("tc_hondon") || state.activeManual === "m_hon_don"){
        state.endingTitle = "Hỗn Độn Đại Đế — Trấn Áp Chư Thiên";
      } else if(state.talents.includes("tc_kiemthe") || state.activeManual === "m_thai_hu"){
        state.endingTitle = "Vô Thượng Kiếm Tiên — Nhất Kiếm Khai Thiên";
      }
    }

    // Tính Điểm Luân Hồi (RP) + hệ số Lời Thề Khổ Hạnh
    const vowMult = 1 + state.vows.reduce((s, id) => s + ((TTTK.getById(TTTK.VOWS, id)||{}).mult || 0), 0);
    const baseRp = Math.round((state.realm + 1) * 18 + state.year * 0.25 + (isGrand ? 160 : 0));
    const earnedRp = Math.round(baseRp * vowMult);
    meta.rp += earnedRp;
    meta.lives++;
    meta.bonusPoints = Math.min(5, Math.floor(meta.rp / 180));

    // Mở khóa Danh Hiệu Khổ Hạnh vĩnh viễn nếu đạt Đại Kết Cục
    if(isGrand && state.vows.length){
      state.vows.forEach(id => {
        const v = TTTK.getById(TTTK.VOWS, id);
        if(v) meta.vowTitles[v.id] = v.title;
      });
    }

    // Tự lưu Cổ Mộ Tiền Kiếp nếu tử vong từ Trúc Cơ+ (không phi thăng)
    if(!isGrand && state.realm >= 2){
      const eqArt = state.equipped.defense || state.equipped.cultivate || state.artifacts[0] || null;
      meta.tombs.unshift({
        id: "tb_" + Date.now(),
        name: state.name,
        age: state.age,
        realm: state.realm,
        realmName: TTTK.REALMS[state.realm].name,
        artifactId: eqArt ? eqArt.id : null,
        manualId: state.activeManual,
        skillId: state.activeSkill,
        looted: false
      });
      if(meta.tombs.length > 8) meta.tombs.pop();
    }

    // Lưu Điện Đường Tiền Kiếp (10 kiếp gần nhất)
    const luck = getLuckSummary();
    meta.history.unshift({
      name: state.name,
      seed: state.seed,
      age: state.age,
      years: state.year,
      realmName: TTTK.REALMS[state.realm].name,
      ending: state.endingTitle,
      cause,
      rp: earnedRp,
      luckRank: luck.rank,
      vows: state.vows.length
    });
    if(meta.history.length > 10) meta.history.pop();

    state.pendingModal = { type:"ending", earnedRp, vowMult, isGrand };
    addLog(`━━━ CHUNG KẾT KIẾP SỐNG: ${state.endingTitle} ━━━ (${cause}) | Nhận +${earnedRp} Điểm Luân Hồi.`, "critical");
    saveAll(); notify();
  }

  // ============================================================
  // BẾ QUAN TỰ DỪNG THÔNG MINH (7 ĐIỀU KIỆN + 2 TỐC ĐỘ)
  // ============================================================
  function startAuto(){
    if(autoRunning || !state || state.dead || state.activeEvent || state.pendingModal) return;
    autoRunning = true;
    autoStats = { years:0, tuvi:0, reason:"" };
    notify();

    function step(){
      if(!autoRunning) return;
      const stopReason = advanceYear();
      autoStats.years++;
      if(stopReason){
        stopAuto(stopReason);
        return;
      }
      autoTimer = setTimeout(step, autoSpeed === "ultra" ? 45 : 180);
    }
    autoTimer = setTimeout(step, 40);
  }

  function stopAuto(reason){
    autoRunning = false;
    if(autoTimer){ clearTimeout(autoTimer); autoTimer = null; }
    if(reason) autoStats.reason = reason;
    notify();
  }

  function toggleAuto(){
    if(autoRunning) stopAuto("Người chơi chủ động dừng");
    else startAuto();
  }

  function setAutoSpeed(spd){
    autoSpeed = spd === "ultra" ? "ultra" : "fast";
    notify();
  }

  function toggleAutoStop(key){
    if(key in autoStops) autoStops[key] = !autoStops[key];
    notify();
  }

  // ============================================================
  // XUẤT / NHẬP MÃ SAVE BASE64 CHECKSUM (TTTK24:) & BIÊN NIÊN SỬ
  // ============================================================
  function exportSaveCode(){
    const payload = JSON.stringify({ schema: TTTK.SCHEMA_VERSION, meta, state });
    const chk = hashStr(payload).toString(16).padStart(8,"0");
    const b64 = btoa(unescape(encodeURIComponent(payload)));
    return `TTTK25:${chk}:${b64}`;
  }

  function importSaveCode(code){
    try{
      const cleaned = (code || "").trim();
      const m = cleaned.match(/^TTTK(19|20|21|22|23|24|25):([0-9a-fA-F]{8}):(.+)$/);
      if(!m) return { ok:false, msg:"Định dạng mã lưu không hợp lệ (phải bắt đầu bằng TTTK19: đến TTTK25:)." };
      const json = decodeURIComponent(escape(atob(m[3])));
      const chk = hashStr(json).toString(16).padStart(8,"0");
      if(chk !== m[2].toLowerCase()) return { ok:false, msg:"Mã Checksum không khớp — dữ liệu đã bị hỏng hoặc thiếu ký tự." };
      const parsed = JSON.parse(json);
      stopAuto();
      meta = Object.assign(defaultMeta(), parsed.meta || {});
      meta.settings = Object.assign({ fontSize:"md", ceremony:true, darkMode:false }, (parsed.meta && parsed.meta.settings) || {});
      state = parsed.state ? normalizeState(parsed.state) : null;
      saveAll(); notify();
      return { ok:true, msg:`Nhập mã lưu (v${m[1]}) thành công!` };
    }catch(e){
      return { ok:false, msg:"Không thể giải mã chuỗi lưu: " + e.message };
    }
  }

  function buildChronicleText(){
    if(!state) return "";
    const luck = getLuckSummary();
    const root = TTTK.getById(TTTK.SPIRIT_ROOTS, state.rootId);
    const tNames = state.talents.map(id => (TTTK.getById(TTTK.TALENTS,id)||{}).name).join(", ");
    const majors = state.logs.filter(l => l.level === "critical").slice(-10).map(l => `- Năm ${l.year} (${l.age}t): ${l.text}`).join("\n");
    return [
      `═══ BIÊN NIÊN SỬ TU TIÊN ═══`,
      `Đạo Hiệu: ${state.name} | Mã Seed: ${state.seed}`,
      `Linh Căn: ${root ? root.name : "?"}`,
      `Thiên Phú: ${tNames}`,
      `Thành Tựu: ${TTTK.REALMS[state.realm].name} • Thọ ${state.age} tuổi (${state.year} năm tu hành)`,
      `Kết Cục: ${state.endingTitle || "Đang tu hành"} (${state.deathCause || "Tại thế"})`,
      `Nhân Phẩm: ${luck.rank} (Z=${luck.z}, ${luck.rolls} quẻ)`,
      `━━━ DẤU MỐC ĐẠI SỰ ━━━`,
      majors
    ].join("\n");
  }

  function setSetting(k, v){
    meta.settings[k] = v;
    saveAll(); notify();
  }

  function deleteTomb(id){
    meta.tombs = (meta.tombs || []).filter(t => t.id !== id);
    saveAll(); notify();
  }

  function voluntaryReincarnate(){
    if(!state || state.dead) return;
    stopAuto("Binh Giải");
    state.activeEvent = null;
    state.pendingModal = null;
    finishLife("Binh Giải Tán Công — Tái Nhập Luân Hồi", "Chủ động binh giải tán công, dứt khoát làm lại kiếp mới.", false);
  }

  function returnToStart(){
    stopAuto();
    autoStats = { years:0, tuvi:0, reason:"" };
    state = null;
    saveAll();
    notify();
  }

  const publicAPI = {
    loadAll, saveAll, saveMeta, wipeAllSaves,
    setOnChange: fn => { onChange = fn; },
    getState: () => state,
    getMeta: () => meta,
    get meta(){ return meta; },
    returnToStart, voluntaryReincarnate,
    randomSeedString,
    rng, pick, rollLucky, getLuckSummary,
    getActiveFusions, getManualLevelInfo, getManualMods, getSkillMods, getComboMods, getElementSynergy, getTalentMods, getArtifactMods, getTotalMods,
    getSoftHardCaps, getEffectiveStat, addStat, getMaxLifespan, realmNeed, getPriceMult, getCombatPower,
    getYearlyTuvi, getBreakthroughChance,
    addLog, gainTuvi, addStones, addItem, addInjury, addToxicity, addManualExp, addSkillExp,
    grantManual, switchManual, sellManualCopy,
    grantSkill, switchSkill, sellSkillCopy, activateCombo,
    grantArtifact, equipArtifact, sellArtifact, damageArtifact, repairEquipped, repairAllEquipped, refinePillsToRepair,
    addRelation, useItem, toggleArray, restAndHeal,
    startNewLife, advanceYear, resolveEventChoice,
    attemptBreakthrough, chooseTribulationTactic, openManualNearDeath, resolveNearDeath,
    toggleAuto, stopAuto, setAutoSpeed, toggleAutoStop,
    getAutoState: () => ({ running: autoRunning, speed: autoSpeed, stats: autoStats, stops: autoStops }),
    exportSaveCode, importSaveCode, buildChronicleText,
    setSetting, deleteTomb
  };

  return publicAPI;
})();

})(window);
