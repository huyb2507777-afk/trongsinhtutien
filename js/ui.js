(function(global){
"use strict";
const TTTK = global.TTTK = global.TTTK || {};

TTTK.UI = (function(){
  const E = TTTK.Engine;

  // Trạng thái giao diện cục bộ
  let mobileTab = "log";      // "stats" | "log" | "bag"
  let rightTab = "items";     // "items" | "manuals" | "artifacts" | "relations"
  let tangKinhSub = "manuals"; // "manuals" | "skills" | "combos"
  let bagSub = "bag";          // "bag" | "alchemy"
  let relSub = "sect";         // "sect" | "relations"
  let logFilter = "all";      // "all" | "major"
  let logLimit = 120;
  let eventCollapsed = false;
  let autoPopoverOpen = false;
  let topMenuOpen = false;
  let openModal = null;       // "codex" | "guide" | "history" | "tombs" | "save" | null
  let codexSub = "talents";   // "talents" | "fusions"
  let codexRarity = "all";
  let codexGroup = "all";
  let codexSearch = "";
  let wipeArmed = false;

  // Draft cho Luân Hồi Điện
  let startDraft = {
    name: "Lý Trường Sinh",
    seed: "",
    vows: [],
    alloc: { can_cot:6, ngo_tinh:6, khi_van:6, tam_canh:5, co_duyen:5 }
  };

  function esc(s){
    return String(s == null ? "" : s).replace(/[&<>"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
  }

  function toast(msg){
    const el = document.getElementById("toastBox");
    if(!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function copyText(text, okMsg){
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(() => toast(okMsg || "Đã sao chép!")).catch(() => fallbackCopy(text, okMsg));
    } else fallbackCopy(text, okMsg);
  }

  function fallbackCopy(text, okMsg){
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try{ document.execCommand("copy"); toast(okMsg || "Đã sao chép!"); }catch(_){ toast("Không thể tự sao chép, hãy bôi đen thủ công."); }
    document.body.removeChild(ta);
  }

  function applySettings(){
    const meta = E.getMeta();
    const st = meta.settings || {};
    const fs = st.fontSize || "md";
    document.documentElement.setAttribute("data-font", fs);
    document.documentElement.setAttribute("data-theme", st.darkMode ? "dark" : "light");
    const fontBtn = document.getElementById("btnFontCycle");
    if(fontBtn){
      fontBtn.textContent = fs === "sm" ? "Aa-" : (fs === "lg" ? "Aa+" : "Aa");
    }
    const themeBtn = document.getElementById("btnTheme");
    if(themeBtn) themeBtn.textContent = st.darkMode ? "☀" : "☾";
    const metaTheme = document.getElementById("metaThemeColor");
    if(metaTheme) metaTheme.setAttribute("content", st.darkMode ? "#211d18" : "#fbf8f0");
    if(TTTK.Audio) TTTK.Audio.syncSettings(st);
  }

  function renderElemBadge(elemId){
    const el = TTTK.ELEMENTS[elemId];
    if(!el) return "";
    return `<span class="elem-tag" style="color:${el.color};border-color:${el.color}">Hệ ${esc(el.name)}</span>`;
  }

  function renderSynergyBadge(syn){
    if(!syn || syn.type === "none") return "";
    return `<span class="syn-tag" style="color:${syn.color};border-color:${syn.color}">✦ ${esc(syn.label)}</span>`;
  }

  // Render lưới chỉ số định lượng của 1 Công Pháp (dùng chung ở Đạo Thể & Tàng Kinh Các)
  function renderManualStatsGrid(manualId, exp){
    const mm = E.getManualMods(manualId, exp);
    const m = mm.manual;
    if(!m) return "";
    const chips = [
      `<span class="mstat">Tu Vi <b>+${Math.round(mm.tuviPct*100)}%</b></span>`,
      `<span class="mstat">Đột Phá <b>+${Math.round(mm.btPct*100)}%</b></span>`
    ];
    if(mm.tribRes > 0) chips.push(`<span class="mstat">Kháng Lôi <b>+${Math.round(mm.tribRes*100)}%</b></span>`);
    if(mm.softCap > 0) chips.push(`<span class="mstat">Soft Cap <b>+${mm.softCap}</b></span>`);
    for(const k of TTTK.STAT_KEYS){
      if(mm.statBonus[k]) chips.push(`<span class="mstat">${TTTK.STAT_LABELS[k]} <b>+${mm.statBonus[k]}</b></span>`);
    }
    const metaRow = `<div class="elem-syn-row">${renderElemBadge(m.elem)}${renderSynergyBadge(mm.synergy)}</div>`;
    return `${metaRow}<div class="mstat-grid">${chips.join("")}</div><div class="mstat-passive">${esc(m.passive)}</div>`;
  }

  // Render lưới chỉ số định lượng của 1 Võ Kỹ (dùng chung ở Đạo Thể & Tàng Kinh Các)
  function renderSkillStatsGrid(skillId, exp){
    const sm = E.getSkillMods(skillId, exp);
    const sk = sm.skill;
    if(!sk) return "";
    const chips = [
      `<span class="mstat">Chiến Lực <b>+${sm.combat}</b></span>`
    ];
    if(sm.tribRes > 0) chips.push(`<span class="mstat">Kháng Lôi <b>+${Math.round(sm.tribRes*100)}%</b></span>`);
    if(sm.injRes > 0) chips.push(`<span class="mstat">Kháng Thương <b>+${Math.round(sm.injRes*100)}%</b></span>`);
    if(sm.btPct > 0) chips.push(`<span class="mstat">Đột Phá <b>+${Math.round(sm.btPct*100)}%</b></span>`);
    if(sm.forceBt > 0) chips.push(`<span class="mstat">Cường Hành <b>+${Math.round(sm.forceBt*100)}%</b></span>`);
    for(const k of TTTK.STAT_KEYS){
      if(sm.statBonus[k]) chips.push(`<span class="mstat">${TTTK.STAT_LABELS[k]} <b>+${sm.statBonus[k]}</b></span>`);
    }
    const metaRow = `<div class="elem-syn-row">${renderElemBadge(sk.elem)}${renderSynergyBadge(sm.synergy)}</div>`;
    return `${metaRow}<div class="mstat-grid">${chips.join("")}</div><div class="mstat-passive">${esc(sk.passive)}</div>`;
  }

  // ============================================================
  // RENDER MÀN HÌNH LUÂN HỒI ĐIỆN (KHI CHƯA VÀO KIẾP)
  // ============================================================
  function renderStartScreen(){
    const meta = E.getMeta();
    const totalBudget = 28 + (meta.bonusPoints || 0);
    let spent = TTTK.STAT_KEYS.reduce((s,k) => s + (startDraft.alloc[k] || 0), 0);
    // Nếu điểm vượt ngân sách (vd sau khi xóa lưu), tự hạ về vừa đủ để không bao giờ bị khóa nút
    while(spent > totalBudget){
      let maxK = TTTK.STAT_KEYS[0];
      for(const k of TTTK.STAT_KEYS){ if(startDraft.alloc[k] > startDraft.alloc[maxK]) maxK = k; }
      if(startDraft.alloc[maxK] <= 1) break;
      startDraft.alloc[maxK]--;
      spent--;
    }
    const left = totalBudget - spent;
    const vowMult = 1 + startDraft.vows.reduce((s,id) => s + ((TTTK.getById(TTTK.VOWS,id)||{}).mult || 0), 0);
    const unlockedTitles = Object.values(meta.vowTitles || {});

    const host = document.getElementById("startScreen");
    host.innerHTML = `
      <div class="start-card">
        <div class="start-header">
          <h1>Trọng Sinh Tu Tiên Ký</h1>
          <div class="start-sub">Thiên Mệnh Luân Hồi • Bản v25 (Cửu Hệ Công Pháp, Võ Kỹ & Liên Chiêu)</div>
          <div class="meta-pills">
            <span class="pill">Điểm Luân Hồi (RP): <b>${meta.rp}</b></span>
            <span class="pill">Đã trải: <b>${meta.lives} kiếp</b></span>
            <span class="pill">Thưởng khởi đầu: <b>+${meta.bonusPoints} điểm</b></span>
            <span class="pill">Thiên Phú đã gặp: <b>${Object.keys(meta.seenTalents||{}).length}/64</b></span>
          </div>
          ${unlockedTitles.length ? `<div class="title-strip">Danh Hiệu Khổ Hạnh: ${unlockedTitles.map(t=>`<span class="vow-title-badge">★ ${esc(t)}</span>`).join("")}</div>` : ""}
        </div>

        <div class="start-grid">
          <div class="start-section">
            <h3>I. Danh Tính & Mã Seed Thế Giới</h3>
            <label class="field-label">Đạo Hiệu
              <input type="text" id="inpName" class="text-input" maxlength="24" value="${esc(startDraft.name)}" placeholder="Nhập Đạo Hiệu...">
            </label>
            <label class="field-label">Mã Seed (Mulberry32 PRNG — để trống tự gieo)
              <div class="seed-row">
                <input type="text" id="inpSeed" class="text-input" maxlength="20" value="${esc(startDraft.seed)}" placeholder="VD: TM-8K9X2P">
                <button class="btn btn-sec" data-action="gen-seed">Gieo Seed</button>
              </div>
            </label>
            <div class="rng-note">
              <strong>Thiên Mệnh Thuần RNG:</strong> Không bốc chọn trước — khi bấm Nhập Thế, Thiên Cơ Bàn sẽ tự gieo <b>1 Linh Căn</b> và <b>3 Thiên Phú</b> (tuân thủ 6 Nhóm Bài Trừ & Khắc Chế) dựa chuẩn xác theo Mã Seed.
            </div>
            <label class="check-row">
              <input type="checkbox" id="chkCeremony" ${meta.settings.ceremony ? "checked" : ""}>
              <span>Bật hoạt ảnh Nghi Thức Nhập Thế (Canvas 60fps)</span>
            </label>
          </div>

          <div class="start-section">
            <div class="sec-head-row">
              <h3>II. Phân Bổ Ngũ Đại Đạo Thể</h3>
              <span class="budget-badge ${left===0?"ok":(left<0?"err":"")}">Còn lại: <b>${left}</b> / ${totalBudget}</span>
            </div>
            <div class="alloc-list">
              ${TTTK.STAT_KEYS.map(k => `
                <div class="alloc-row">
                  <span class="alloc-name">${TTTK.STAT_LABELS[k]}</span>
                  <div class="alloc-ctrl">
                    <button class="btn-mini" data-action="alloc-sub" data-arg="${k}">−</button>
                    <span class="alloc-val">${startDraft.alloc[k]}</span>
                    <button class="btn-mini" data-action="alloc-add" data-arg="${k}">+</button>
                  </div>
                </div>
              `).join("")}
            </div>
            <div class="alloc-actions">
              <button class="btn btn-sec btn-sm" data-action="alloc-random">Phân Bổ Ngẫu Nhiên</button>
              <button class="btn btn-sec btn-sm" data-action="alloc-balance">Cân Bằng</button>
            </div>
          </div>
        </div>

        <div class="start-section vows-sec">
          <div class="sec-head-row">
            <h3>III. Thiên Đạo Khổ Hạnh (Lời Thề Thử Thách — Tùy Chọn)</h3>
            <span class="vow-mult-badge">Hệ số RP: <b>x${vowMult.toFixed(2)}</b></span>
          </div>
          <div class="vows-grid">
            ${TTTK.VOWS.map(v => {
              const on = startDraft.vows.includes(v.id);
              return `<button class="vow-card ${on?"active":""}" data-action="toggle-vow" data-arg="${v.id}">
                <div class="vow-top">
                  <strong>${esc(v.name)}</strong>
                  <span class="vow-pct">+${Math.round(v.mult*100)}% RP</span>
                </div>
                <div class="vow-desc">${esc(v.desc)}</div>
              </button>`;
            }).join("")}
          </div>
        </div>

        <div class="start-footer">
          <button class="btn btn-primary btn-lg" data-action="start-life" ${left<0?"disabled":""}>
            ${left > 0 ? `✦ Nhập Thế Luân Hồi (Tự cộng +${left} điểm dư) ✦` : "✦ Nhập Thế Luân Hồi ✦"}
          </button>
          <div class="start-sub-links">
            <button class="btn btn-gold btn-sm" data-action="open-modal" data-arg="rpShop">🛒 Cửa Hàng RP</button>
            <button class="btn btn-sec btn-sm" data-action="open-modal" data-arg="codex">Đồ Giám 64 Thiên Phú</button>
            <button class="btn btn-sec btn-sm" data-action="open-modal" data-arg="history">Điện Đường Tiền Kiếp</button>
            <button class="btn btn-sec btn-sm" data-action="open-modal" data-arg="save">Nhập / Xuất Mã Save</button>
          </div>
        </div>
      </div>
    `;
  }

  // ============================================================
  // RENDER CỘT TRÁI — ĐẠO THỂ
  // ============================================================
  function renderLeftPanel(S){
    const realm = TTTK.REALMS[S.realm];
    const era = TTTK.getById(TTTK.WORLD_ERAS, S.eraId) || TTTK.WORLD_ERAS[0];
    const root = TTTK.getById(TTTK.SPIRIT_ROOTS, S.rootId);
    const rootR = TTTK.RARITY[root.rarity];
    const caps = E.getSoftHardCaps();
    const maxL = E.getMaxLifespan();
    const tuviPct = Math.min(100, Math.round((S.tuvi / realm.need) * 100));
    const mMods = E.getManualMods(S.activeManual, S.manuals[S.activeManual] || 0);
    const mDef = mMods.manual;
    const mR = TTTK.RARITY[mDef.rarity];
    const mPct = mMods.nextInfo ? Math.min(100, Math.round(((mMods.exp - mMods.lvInfo.need)/(mMods.nextInfo.need - mMods.lvInfo.need))*100)) : 100;
    const sMods = E.getSkillMods(S.activeSkill, S.skills[S.activeSkill] || 0);
    const sDef = sMods.skill;
    const sR = TTTK.RARITY[sDef ? sDef.rarity : "white"];
    const sPct = sMods.nextInfo ? Math.min(100, Math.round(((sMods.exp - sMods.lvInfo.need)/(sMods.nextInfo.need - sMods.lvInfo.need))*100)) : 100;
    const activeCombo = E.getComboMods(S);
    const fusions = E.getActiveFusions(S.talents);

    const html = `
      <div class="card era-card" style="border-left:4px solid ${era.color}">
        <div class="era-top">
          <span class="era-tag" style="color:${era.color}">Thiên Thời • ${esc(era.name)}</span>
          <span class="era-left">Còn ${S.eraLeft} năm</span>
        </div>
        <div class="era-desc">${esc(era.desc)}</div>
      </div>
      ${(() => {
        const rg = TTTK.getById(TTTK.REGIONS, S.regionId) || TTTK.REGIONS[0];
        return `<div class="card era-card" style="border-left:4px solid ${rg.color}">
          <div class="era-top">
            <span class="era-tag" style="color:${rg.color}">🗺 ${esc(rg.name)}</span>
            <button class="btn-mini" data-action="open-modal" data-arg="world">Đổi Vực / Động Phủ</button>
          </div>
          <div class="era-desc">${esc(rg.desc)}</div>
        </div>`;
      })()}

      <div class="card">
        <div class="char-head">
          <div>
            <div class="char-name">${esc(S.name)}</div>
            <div class="char-realm">${esc(realm.name)} ${S.looseImmortal ? `<span class="tag-red">Tán Tiên (${S.looseTribCount}/9)</span>` : ""}</div>
          </div>
          <div class="char-stones">💎 <b>${S.stones}</b> LT</div>
        </div>

        <div class="kv-grid">
          <div class="kv"><span>Tuổi / Thọ</span><b>${S.age} / ${S.looseImmortal ? "Bất Tử" : maxL}</b></div>
          <div class="kv"><span>Năm Tu Hành</span><b>Năm ${S.year}</b></div>
          <div class="kv"><span>Chiến Lực</span><b>${E.getCombatPower()}</b></div>
          <div class="kv"><span>Tu Vi / Năm</span><b>+${E.getYearlyTuvi()}</b></div>
        </div>

        <div class="prog-wrap">
          <div class="prog-label"><span>Tu Vi Cảnh Giới</span><span>${S.tuvi} / ${realm.need} (${tuviPct}%)</span></div>
          <div class="prog-bar"><div class="prog-fill" style="width:${tuviPct}%"></div></div>
        </div>

        <div class="status-tags">
          ${S.foundationTier && TTTK.FOUNDATION_TIERS[S.foundationTier] ? (() => {
            const f = TTTK.FOUNDATION_TIERS[S.foundationTier];
            const fr = TTTK.RARITY[f.rarity];
            return `<span class="st-tag" style="background:${fr.bg};color:${fr.color};border:1px solid ${fr.color}" title="${esc(f.desc)}">✦ ${esc(f.name)}</span>`;
          })() : ""}
          ${S.goldenCoreRank && TTTK.GOLDEN_CORE_TIERS[S.goldenCoreRank] ? (() => {
            const g = TTTK.GOLDEN_CORE_TIERS[S.goldenCoreRank];
            const gr = TTTK.RARITY[g.rarity];
            return `<span class="st-tag" style="background:${gr.bg};color:${gr.color};border:1px solid ${gr.color}" title="${esc(g.desc)}">◉ ${esc(g.name)}</span>`;
          })() : ""}
          ${S.nascentPhenom && TTTK.NASCENT_PHENOMENA[S.nascentPhenom] ? (() => {
            const n = TTTK.NASCENT_PHENOMENA[S.nascentPhenom];
            const nr = TTTK.RARITY[n.rarity];
            return `<span class="st-tag" style="background:${nr.bg};color:${nr.color};border:1px solid ${nr.color}" title="${esc(n.desc)}">✧ ${esc(n.name)}</span>`;
          })() : ""}
          ${S.sect ? (() => {
            const sc = TTTK.getById(TTTK.SECTS, S.sect.id);
            const rk = TTTK.SECT_RANKS[S.sect.rank || 0];
            const label = S.sect.foundedName || (sc ? sc.name : "Tông Môn");
            return `<span class="st-tag good">🏛 ${esc(label)} (${esc(rk ? rk.name : "")})</span>`;
          })() : ""}
          ${S.partner ? `<span class="st-tag" style="background:rgba(179,58,43,0.12);color:var(--accent);border:1px solid var(--accent)">💕 Đạo Lữ: ${esc(S.partner.name)}</span>` : ""}
          ${S.bottleneck ? `<span class="st-tag warn">⚠ Kẹt Bình Cảnh</span>` : ""}
          ${S.injury > 0 ? `<span class="st-tag ${S.injury>=35?"danger":"warn"}">🩸 Đạo Thương ${S.injury}</span>` : ""}
          ${S.toxicity > 0 ? `<span class="st-tag ${S.toxicity>=30?"danger":"warn"}">☠ Đan Độc ${S.toxicity}</span>` : ""}
          ${S.arrayOn ? `<span class="st-tag good">✦ Tụ Linh Trận (+25%)</span>` : ""}
          ${!S.looseImmortal && S.age >= maxL * 0.85 ? `<span class="st-tag danger">⏳ Già Yếu</span>` : ""}
          ${S.vows.map(id => `<span class="st-tag vow">⛓ ${esc((TTTK.getById(TTTK.VOWS,id)||{}).name)}</span>`).join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-title-row">
          <span>Ngũ Đại Đạo Thể</span>
          <span class="cap-hint">Soft ${caps.soft} • Hard ${caps.hard}</span>
        </div>
        <div class="stat-rows">
          ${TTTK.STAT_KEYS.map(k => {
            const base = S.stats[k] || 0;
            const bonus = ((mMods.statBonus && mMods.statBonus[k]) || 0) + ((sMods.statBonus && sMods.statBonus[k]) || 0);
            const eff = base + bonus;
            const atSoft = base >= caps.soft;
            const atHard = base >= caps.hard;
            return `<div class="stat-row">
              <span class="stat-lbl">${TTTK.STAT_LABELS[k]}</span>
              <span class="stat-val ${atHard?"cap-hard":(atSoft?"cap-soft":"")}">
                <b>${eff}</b>${bonus ? `<small class="cp-bonus"> (+${bonus} CP)</small>` : ""}
              </span>
            </div>`;
          }).join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-title-row">
          <span>Công Pháp Chủ Tu</span>
          <span class="badge" style="color:${mR.color};border-color:${mR.color}">${esc(mMods.lvInfo.name)}</span>
        </div>
        <div class="manual-head-name" style="color:${mR.color}">${esc(mDef.name)}</div>
        <div class="prog-wrap sm">
          <div class="prog-label">
            <span>Lĩnh Ngộ</span>
            <span>${mMods.nextInfo ? `${mMods.exp} / ${mMods.nextInfo.need}` : "Hóa Cảnh Viên Mãn"}</span>
          </div>
          <div class="prog-bar"><div class="prog-fill gold" style="width:${mPct}%"></div></div>
        </div>
        ${renderManualStatsGrid(S.activeManual, S.manuals[S.activeManual] || 0)}
      </div>

      ${sDef ? `<div class="card">
        <div class="card-title-row">
          <span>Võ Kỹ Chủ Tu</span>
          <span class="badge" style="color:${sR.color};border-color:${sR.color}">${esc(sMods.lvInfo.name)}</span>
        </div>
        <div class="manual-head-name" style="color:${sR.color}">${esc(sDef.name)}</div>
        <div class="prog-wrap sm">
          <div class="prog-label">
            <span>Lĩnh Ngộ</span>
            <span>${sMods.nextInfo ? `${sMods.exp} / ${sMods.nextInfo.need}` : "Hóa Cảnh Viên Mãn"}</span>
          </div>
          <div class="prog-bar"><div class="prog-fill green" style="width:${sPct}%"></div></div>
        </div>
        ${renderSkillStatsGrid(S.activeSkill, S.skills[S.activeSkill] || 0)}
        ${activeCombo ? `<div class="combo-active-strip ${activeCombo.type==="signature"?"sig":""}">
          <div><b>${activeCombo.type==="signature"?"★ Liên Chiêu: ":"✦ "}${esc(activeCombo.name)}</b></div>
          <div class="combo-strip-desc">${esc(activeCombo.desc)}</div>
        </div>` : ""}
      </div>` : ""}

      <div class="card">
        <div class="card-title-row">
          <span>Linh Căn & 3 Thiên Phú</span>
          <span class="badge" style="color:${rootR.color};border-color:${rootR.color}">${esc(root.name)}</span>
        </div>
        <div class="elem-syn-row" style="margin-bottom:6px">
          ${(S.rootElems && S.rootElems.length >= 9)
            ? `<span class="elem-tag" style="color:#b33a2b;border-color:#b33a2b">✦ Cửu Hệ Hỗn Độn</span>`
            : (S.rootElems || []).map(id => renderElemBadge(id)).join("")}
        </div>
        <div class="talent-mini-list">
          ${S.talents.map(id => {
            const t = TTTK.getById(TTTK.TALENTS, id);
            if(!t) return "";
            const r = TTTK.RARITY[t.rarity];
            return `<div class="talent-chip" style="border-left:3px solid ${r.color};background:${r.bg}">
              <div class="tc-top"><b style="color:${r.color}">${esc(t.name)}</b><small>${esc((TTTK.GROUP_LABELS[t.group]||"").split(" ")[0])}</small></div>
              <div class="tc-desc">${esc(t.desc)}</div>
            </div>`;
          }).join("")}
          ${fusions.map(f => `<div class="fusion-chip"><b>★ ${esc(f.name)}</b><div>${esc(f.desc)}</div></div>`).join("")}
        </div>
      </div>
    `;
    document.getElementById("leftPanel").innerHTML = html;
  }

  // ============================================================
  // RENDER CỘT GIỮA — MINI-HUD MOBILE + NHẬT KÝ + EVENT DOCK + ACTION BAR
  // ============================================================
  function renderCenterPanel(S){
    const realm = TTTK.REALMS[S.realm];
    const era = TTTK.getById(TTTK.WORLD_ERAS, S.eraId) || TTTK.WORLD_ERAS[0];
    const maxL = E.getMaxLifespan();
    const tuviPct = Math.min(100, Math.round((S.tuvi / realm.need) * 100));
    const auto = E.getAutoState();

    // 1. Mobile Mini-HUD cố định ở đầu tab Nhật Ký
    const warns = [];
    if(S.bottleneck) warns.push("Bình Cảnh");
    if(S.injury > 0) warns.push(`Thương ${S.injury}`);
    if(S.toxicity > 0) warns.push(`Độc ${S.toxicity}`);
    if(!S.looseImmortal && S.age >= maxL * 0.85) warns.push("Già Yếu");

    document.getElementById("mobileMiniHud").innerHTML = `
      <div class="mh-row">
        <span class="mh-realm"><b>${esc(realm.name)}</b> (${tuviPct}%)</span>
        <span>${S.age}/${S.looseImmortal?"∞":maxL}t</span>
        <span>💎 ${S.stones}</span>
        <span style="color:${era.color}">${esc(era.name.split(" ")[0])}</span>
      </div>
      <div class="mh-bar"><div class="mh-fill" style="width:${tuviPct}%"></div></div>
      ${(() => {
        const cb = E.getComboMods(S);
        const parts = [];
        if(cb) parts.push(`<span class="mh-combo">${cb.type==="signature"?"★":"✦"} ${esc(cb.name)}</span>`);
        if(warns.length) parts.push(`<span class="mh-warns">⚠ ${warns.join(" • ")}</span>`);
        return parts.length ? `<div class="mh-sub-row">${parts.join(" ")}</div>` : "";
      })()}
    `;

    // 2. Bộ lọc Nhật Ký 3 cấp & Cửa sổ render 120 dòng
    const allLogs = S.logs || [];
    const filtered = logFilter === "major" ? allLogs.filter(l => l.level !== "minor") : allLogs;
    const hiddenByFilter = allLogs.length - filtered.length;
    const startIdx = Math.max(0, filtered.length - logLimit);
    const visible = filtered.slice(startIdx);

    document.getElementById("logFilterBar").innerHTML = `
      <div class="lf-tabs">
        <button class="btn-chip ${logFilter==="all"?"active":""}" data-action="log-filter" data-arg="all">Toàn Bộ (${allLogs.length})</button>
        <button class="btn-chip ${logFilter==="major"?"active":""}" data-action="log-filter" data-arg="major">Chỉ Đại Sự ${hiddenByFilter?`(ẩn ${hiddenByFilter})`:""}</button>
      </div>
      <div class="lf-meta">Seed: <button class="seed-inline" data-action="copy-seed">${esc(S.seed)} ❐</button></div>
    `;

    const logList = document.getElementById("logList");
    const wasNearBottom = (logList.scrollHeight - logList.scrollTop - logList.clientHeight) < 80;
    logList.innerHTML = `
      ${startIdx > 0 ? `<button class="btn-load-older" data-action="load-older">▲ Xem thêm ${Math.min(120, startIdx)} dòng nhật ký cũ</button>` : ""}
      ${visible.map(l => {
        if(l.level === "critical"){
          return `<div class="log-entry log-critical"><span class="log-yr">Năm ${l.year}</span> ${esc(l.text)}</div>`;
        }
        return `<div class="log-entry log-${l.level}"><span class="log-yr">[${l.age}t]</span> ${esc(l.text)}</div>`;
      }).join("")}
    `;
    if(wasNearBottom) logList.scrollTop = logList.scrollHeight;

    // 3. Khung Kỳ Ngộ Độc Lập (.event-dock) ghim ngay dưới Nhật Ký (Mobile UX v24.1)
    const dock = document.getElementById("eventDock");
    if(S.activeEvent){
      const ev = S.activeEvent;
      dock.classList.remove("hidden");
      if(eventCollapsed){
        dock.innerHTML = `
          <div class="ev-collapsed-bar">
            <span>✦ Đang có Kỳ Ngộ: <b>${esc(ev.title)}</b></span>
            <button class="btn btn-primary btn-sm" data-action="toggle-event-collapse">▼ Mở lại Kỳ Ngộ</button>
          </div>
        `;
      } else {
        dock.innerHTML = `
          <div class="ev-card">
            <div class="ev-head">
              <div class="ev-title">✦ ${esc(ev.title)}</div>
              <button class="btn-mini" data-action="toggle-event-collapse" title="Thu gọn tạm để đọc nhật ký">▲ Thu gọn</button>
            </div>
            <div class="ev-text">${esc(ev.text)}</div>
            <div class="ev-choices">
              ${ev.choices.map((ch, idx) => {
                const ok = !ch.req || ch.req(S);
                return `<button class="ev-choice-btn" data-action="event-choice" data-arg="${idx}" ${ok?"":"disabled"}>
                  <span class="ev-key">${idx+1}</span>
                  <span class="ev-lbl">${esc(ch.label)}</span>
                  ${ch.tag ? `<span class="ev-tag">${esc(ch.tag)}</span>` : ""}
                </button>`;
              }).join("")}
            </div>
          </div>
        `;
      }
    } else {
      dock.classList.add("hidden");
      dock.innerHTML = "";
      eventCollapsed = false;
    }

    // 4. Thanh Hành Động (ẩn bớt khi đang bung Kỳ Ngộ để nhường màn hình Mobile)
    const actionBar = document.getElementById("actionBar");
    if(S.activeEvent && !eventCollapsed){
      actionBar.classList.add("hidden-for-event");
    } else {
      actionBar.classList.remove("hidden-for-event");
    }

    const canBt = S.tuvi >= realm.need && !S.dead && !S.activeEvent && !S.pendingModal;
    const btPct = Math.round(E.getBreakthroughChance(false) * 100);
    const forcePct = Math.round(E.getBreakthroughChance(true) * 100);
    const pityTxt = S.btPity > 0 ? ` (+${Math.round(S.btPity*100)}% ĐV)` : "";
    const canManualNear = !S.looseImmortal && S.realm >= 2 && S.age >= maxL * 0.95 && !S.dead && !S.activeEvent && !S.pendingModal;
    const healCost = Math.round((30 + S.realm * 25) * E.getPriceMult());
    const lock = auto.running || !!S.activeEvent || !!S.pendingModal || S.dead;

    actionBar.innerHTML = `
      ${(auto.running || auto.stats.reason) ? `
        <div class="auto-status-strip ${auto.running?"running":""}">
          <span>${auto.running ? "⏳ Đang Bế Quan..." : `■ Đã dừng: ${esc(auto.stats.reason)}`}</span>
          <span>+${auto.stats.years} năm • +${auto.stats.tuvi} Tu Vi</span>
        </div>
      ` : ""}

      <div class="act-primary-row">
        <button class="btn btn-primary" data-action="next-year" ${lock?"disabled":""}>Qua 1 Năm <kbd>Space</kbd></button>
        <div class="auto-btn-group">
          <button class="btn ${auto.running?"btn-danger pulse":"btn-sec"}" data-action="toggle-auto" ${(!!S.activeEvent||!!S.pendingModal||S.dead)?"disabled":""}>
            ${auto.running ? "■ Dừng Bế Quan" : "Bế Quan Tự Dừng"} <kbd>F</kbd>
          </button>
          <button class="btn btn-sec btn-icon" data-action="toggle-auto-speed" title="Đổi tốc độ">${auto.speed==="ultra"?"⚡Cực Nhanh":"▶Nhanh"}</button>
          <button class="btn btn-sec btn-icon" data-action="toggle-auto-popover" title="Cài đặt điều kiện tự dừng">⚙</button>
        </div>
      </div>

      ${autoPopoverOpen ? `
        <div class="auto-popover">
          <div class="ap-title">Điều Kiện Tự Ngắt Bế Quan</div>
          <div class="ap-grid">
            ${[
              ["event","Gặp Kỳ Ngộ mới"],
              ["realmFull","Tu Vi viên mãn"],
              ["bottleneck","Chạm Bình Cảnh"],
              ["eraShift","Đổi Thiên Thời"],
              ["lowLife","Thọ Nguyên <10%"],
              ["injury","Đạo Thương ≥45"],
              ["duraLow","Pháp Bảo Rạn Nứt"]
            ].map(([k,lbl]) => `
              <label class="ap-item">
                <input type="checkbox" data-action="toggle-auto-stop" data-arg="${k}" ${auto.stops[k]?"checked":""}>
                <span>${lbl}</span>
              </label>
            `).join("")}
          </div>
        </div>
      ` : ""}

      <div class="act-secondary-row">
        ${canBt ? `
          <button class="btn btn-gold" data-action="breakthrough" ${S.bottleneck||auto.running?"disabled":""}>
            Đột Phá (${btPct}%${pityTxt}) <kbd>B</kbd>
          </button>
          <button class="btn btn-danger-outline" data-action="force-breakthrough" ${auto.running?"disabled":""}>
            Cường Hành (${forcePct}%)
          </button>
        ` : ""}
        <button class="btn btn-sec btn-sm" data-action="toggle-array" ${lock?"disabled":""}>
          ${S.arrayOn ? "✦ Tắt Tụ Linh Trận" : "Khai Trận Tụ Linh (+25%)"}
        </button>
        <button class="btn btn-sec btn-sm" data-action="rest-heal" ${lock||(S.injury===0&&S.toxicity===0)?"disabled":""}>
          Tĩnh Dưỡng (${healCost} LT)
        </button>
        ${canManualNear ? `<button class="btn btn-danger btn-sm" data-action="manual-neardeath">☠ Cấm Thuật Cận Tử</button>` : ""}
        <button class="btn btn-danger-outline btn-sm" data-action="open-modal" data-arg="suicide" ${S.dead||auto.running?"disabled":""} title="Chủ động binh giải, làm lại đời mới">
          ☠ Binh Giải
        </button>
      </div>
    `;
  }

  // ============================================================
  // RENDER CỘT PHẢI — 4 TAB (TÚI ĐAN / CÔNG PHÁP / PHÁP BẢO / ÂN OÁN)
  // ============================================================
  function renderRightPanel(S){
    const tabsHtml = `
      <div class="rtab-bar">
        <button class="rtab ${rightTab==="items"?"active":""}" data-action="right-tab" data-arg="items">Túi Đan</button>
        <button class="rtab ${rightTab==="manuals"?"active":""}" data-action="right-tab" data-arg="manuals">Tàng Kinh</button>
        <button class="rtab ${rightTab==="artifacts"?"active":""}" data-action="right-tab" data-arg="artifacts">Pháp Bảo</button>
        <button class="rtab ${rightTab==="relations"?"active":""}" data-action="right-tab" data-arg="relations">Ân Oán</button>
      </div>
    `;

    let body = "";
    if(rightTab === "items"){
      const owned = TTTK.ITEMS.filter(it => (S.items[it.id] || 0) > 0);
      const herbs = (S.materials && S.materials.herb) || 0;
      const ores = (S.materials && S.materials.ore) || 0;
      const subBar = `
        <div class="tk-sub-bar">
          <button class="btn-chip ${bagSub==="bag"?"active":""}" data-action="bag-sub" data-arg="bag">Túi Đan (${owned.length})</button>
          <button class="btn-chip ${bagSub==="alchemy"?"active":""}" data-action="bag-sub" data-arg="alchemy">🔥 Luyện Đan (🌿${herbs} • ⛏${ores})</button>
        </div>
      `;
      if(bagSub === "bag"){
        body = subBar + `
          <div class="bag-tools">
            <button class="btn btn-sec btn-sm" data-action="refine-pills">Luyện 2 Đan Thừa → Tinh Hoa Tu Sửa</button>
          </div>
          ${owned.length ? owned.map(it => {
            const r = TTTK.RARITY[it.rarity];
            return `<div class="inv-card" style="border-left:3px solid ${r.color}">
              <div class="inv-top">
                <b style="color:${r.color}">${esc(it.name)}</b>
                <span class="inv-qty">x${S.items[it.id]}</span>
              </div>
              <div class="inv-desc">${esc(it.desc)}</div>
              <div class="inv-acts"><button class="btn btn-sec btn-xs" data-action="use-item" data-arg="${it.id}">Sử Dụng</button></div>
            </div>`;
          }).join("") : `<div class="empty-hint">Túi đan hiện đang trống. Hãy khám phá Kỳ Ngộ hoặc tự Luyện Đan.</div>`}
        `;
      } else {
        const sc = S.sect ? TTTK.getById(TTTK.SECTS, S.sect.id) : null;
        const sectBonus = (sc && sc.alchemyBonus) || 0;
        const nt = E.getEffectiveStat("ngo_tinh");
        body = subBar + `
          <div class="empty-hint" style="margin-bottom:4px">Nguyên liệu hiện có: <b>🌿 ${herbs} Linh Thảo</b> • <b>⛏ ${ores} Tinh Thiết</b> (dùng cường hóa Pháp Bảo). Thành công có tỷ lệ ra <b>Cực Phẩm x2</b>!</div>
          ${TTTK.ALCHEMY_RECIPES.map(rc => {
            const rate = Math.min(95, Math.round((rc.baseRate + (nt - 10) * 0.008 + sectBonus) * 100));
            const can = herbs >= rc.herb && S.stones >= rc.stones;
            return `<div class="inv-card">
              <div class="inv-top"><b>🔥 ${esc(rc.name)}</b><span class="badge">Tỷ lệ ${rate}%</span></div>
              <div class="inv-desc">${esc(rc.desc)}</div>
              <div class="inv-acts"><button class="btn btn-primary btn-xs" data-action="craft-pill" data-arg="${rc.id}" ${can?"":"disabled"}>Khai Lò Luyện Đan</button></div>
            </div>`;
          }).join("")}
        `;
      }
    } else if(rightTab === "manuals"){
      const mIds = Object.keys(S.manuals);
      const sIds = Object.keys(S.skills || {});
      const subBar = `
        <div class="tk-sub-bar">
          <button class="btn-chip ${tangKinhSub==="manuals"?"active":""}" data-action="tk-sub" data-arg="manuals">Công Pháp (${mIds.length})</button>
          <button class="btn-chip ${tangKinhSub==="skills"?"active":""}" data-action="tk-sub" data-arg="skills">Võ Kỹ (${sIds.length})</button>
          <button class="btn-chip ${tangKinhSub==="combos"?"active":""}" data-action="tk-sub" data-arg="combos">Liên Chiêu (14)</button>
        </div>
      `;
      if(tangKinhSub === "manuals"){
        body = subBar + `
          <div class="empty-hint" style="margin-bottom:4px">Hợp Linh Căn: <b>+20% Tu Vi, +4% Đột Phá, +25% Lĩnh Ngộ</b> • Tương Sinh: <b>+10% Tu Vi, +2% Đột Phá</b> (không phạt tương khắc).</div>
          ${mIds.map(id => {
            const exp = S.manuals[id] || 0;
            const mm = E.getManualMods(id, exp);
            const m = mm.manual;
            if(!m) return "";
            const r = TTTK.RARITY[m.rarity];
            const isActive = S.activeManual === id;
            return `<div class="inv-card ${isActive?"active-card":""}" style="border-left:3px solid ${r.color}">
              <div class="inv-top">
                <b style="color:${r.color}">${esc(m.name)}</b>
                <span class="badge" style="color:${r.color};border-color:${r.color}">${esc(mm.lvInfo.name)}</span>
              </div>
              ${renderManualStatsGrid(id, exp)}
              <div class="inv-acts">
                ${isActive
                  ? `<span class="tag-active">★ Đang Chủ Tu</span>`
                  : `<button class="btn btn-primary btn-xs" data-action="switch-manual" data-arg="${id}">Chuyển Tu</button>
                     <button class="btn btn-sec btn-xs" data-action="sell-manual" data-arg="${id}">Bán Bản Chép (+${Math.round(m.price*0.45)} LT)</button>`}
              </div>
            </div>`;
          }).join("")}
        `;
      } else if(tangKinhSub === "skills"){
        body = subBar + `
          <div class="empty-hint" style="margin-bottom:4px">Võ Kỹ trùng hệ Linh Căn nhận <b>+25% hiệu lực & +25% tốc độ Lĩnh Ngộ</b> (Tương Sinh +12%).</div>
          ${sIds.map(id => {
            const exp = S.skills[id] || 0;
            const sm = E.getSkillMods(id, exp);
            const sk = sm.skill;
            if(!sk) return "";
            const r = TTTK.RARITY[sk.rarity];
            const isActive = S.activeSkill === id;
            return `<div class="inv-card ${isActive?"active-card":""}" style="border-left:3px solid ${r.color}">
              <div class="inv-top">
                <b style="color:${r.color}">${esc(sk.name)}</b>
                <span class="badge" style="color:${r.color};border-color:${r.color}">${esc(sm.lvInfo.name)}</span>
              </div>
              ${renderSkillStatsGrid(id, exp)}
              <div class="inv-acts">
                ${isActive
                  ? `<span class="tag-active">★ Đang Chủ Tu</span>`
                  : `<button class="btn btn-primary btn-xs" data-action="switch-skill" data-arg="${id}">Chuyển Tu</button>
                     <button class="btn btn-sec btn-xs" data-action="sell-skill" data-arg="${id}">Bán Bí Kíp (+${Math.round(sk.price*0.45)} LT)</button>`}
              </div>
            </div>`;
          }).join("")}
        `;
      } else {
        const curCb = E.getComboMods(S);
        body = subBar + `
          <div class="empty-hint" style="margin-bottom:4px">Ngoài 14 Tuyệt Thế Liên Chiêu dưới đây, ghép Công Pháp & Võ Kỹ <b>Đồng Hệ</b> (+12% Tu Vi, +3% Đột Phá, +10 Chiến Lực) hoặc <b>Tương Sinh</b> (+6% Tu Vi, +2% Đột Phá) cũng tự kích hoạt Cộng Minh!</div>
          ${curCb ? `<div class="combo-active-strip ${curCb.type==="signature"?"sig":""}" style="margin-bottom:4px"><b>Đang kích hoạt: ${esc(curCb.name)}</b><div class="combo-strip-desc">${esc(curCb.desc)}</div></div>` : ""}
          ${TTTK.COMBOS.map(cb => {
            const mDef = TTTK.getById(TTTK.MANUALS, cb.manual);
            const sDef = TTTK.getById(TTTK.SKILLS, cb.skill);
            const hasM = S.manuals[cb.manual] !== undefined;
            const hasS = S.skills[cb.skill] !== undefined;
            const isActive = S.activeManual === cb.manual && S.activeSkill === cb.skill;
            const r = TTTK.RARITY[cb.rarity];
            return `<div class="inv-card ${isActive?"active-card":""}" style="border-left:3px solid ${r.color}">
              <div class="inv-top">
                <b style="color:${r.color}">★ ${esc(cb.name)}</b>
                <span class="badge" style="color:${r.color};border-color:${r.color}">${esc(r.name.split(" ")[0])}</span>
              </div>
              <div class="combo-req-row">
                <span class="${hasM?"req-ok":"req-miss"}">${hasM?"✓":"○"} ${esc(mDef?mDef.name:cb.manual)}</span>
                <span class="${hasS?"req-ok":"req-miss"}">${hasS?"✓":"○"} ${esc(sDef?sDef.name:cb.skill)}</span>
              </div>
              <div class="inv-desc">${esc(cb.desc)}</div>
              <div class="inv-acts">
                ${isActive
                  ? `<span class="tag-active">★ Đang Kích Hoạt</span>`
                  : (hasM && hasS
                      ? `<button class="btn btn-gold btn-xs" data-action="activate-combo" data-arg="${cb.id}">⚡ Kích Hoạt Nhanh</button>`
                      : `<span class="empty-hint">Cần sở hữu đủ cặp để kích hoạt</span>`)}
              </div>
            </div>`;
          }).join("")}
        `;
      }
    } else if(rightTab === "artifacts"){
      const slotCard = (slot, label) => {
        const eq = S.equipped[slot];
        if(!eq) return `<div class="slot-empty">Ô ${label}: <i>Chưa trang bị</i></div>`;
        const def = TTTK.getById(TTTK.ARTIFACTS, eq.id);
        const r = TTTK.RARITY[def.rarity];
        const cracked = eq.dura <= 30;
        const missing = 100 - eq.dura;
        const repairCost = Math.max(15, Math.round(missing * (0.5 + r.tier * 0.45) * E.getPriceMult()));
        const enh = eq.enh || 0;
        const oreCost = 1 + enh;
        const enhCost = Math.round((70 + enh * 85) * E.getPriceMult());
        const ores = (S.materials && S.materials.ore) || 0;
        return `<div class="inv-card active-card" style="border-left:3px solid ${r.color}">
          <div class="inv-top">
            <b style="color:${r.color}">${esc(def.name)}${enh ? ` (+${enh})` : ""}</b>
            <span class="badge">${label}</span>
          </div>
          <div class="inv-desc">${esc(def.desc)}${enh ? ` <b>[Cường hóa +${enh*15}%]</b>` : ""}</div>
          <div class="dura-row">
            <span>Độ Bền: <b class="${cracked?"txt-danger":""}">${eq.dura}% ${cracked?"[Rạn Nứt -50%]":""}</b></span>
          </div>
          <div class="prog-bar sm"><div class="prog-fill ${cracked?"red":"green"}" style="width:${eq.dura}%"></div></div>
          <div class="inv-acts">
            ${enh < 5 ? `<button class="btn btn-gold btn-xs" data-action="enhance-art" data-arg="${slot}" ${(ores<oreCost||S.stones<enhCost)?"disabled":""}>⚒ Cường Hóa +${enh+1} (⛏${oreCost}, ${enhCost} LT)</button>` : `<span class="tag-active">★ Cường Hóa Tối Đa</span>`}
            ${eq.dura < 100 ? `<button class="btn btn-sec btn-xs" data-action="repair-stones" data-arg="${slot}">Tu Sửa (${repairCost} LT)</button>
            <button class="btn btn-sec btn-xs" data-action="repair-item" data-arg="${slot}" ${(S.items.tinh_hoa||0)<1?"disabled":""}>Tinh Hoa (${S.items.tinh_hoa||0})</button>` : ""}
          </div>
        </div>`;
      };
      body = `
        <div class="sub-sec-title">Pháp Bảo Đang Trang Bị</div>
        ${slotCard("defense", "Hộ Thân / Độ Kiếp")}
        ${slotCard("cultivate", "Tu Luyện / Cơ Duyên")}
        <div class="sub-sec-title" style="margin-top:10px">Kho Pháp Bảo (${S.artifacts.length})</div>
        ${S.artifacts.length ? S.artifacts.map(inst => {
          const def = TTTK.getById(TTTK.ARTIFACTS, inst.id);
          const r = TTTK.RARITY[def.rarity];
          return `<div class="inv-card" style="border-left:3px solid ${r.color}">
            <div class="inv-top"><b style="color:${r.color}">${esc(def.name)}</b><small>${inst.dura}%</small></div>
            <div class="inv-desc">${esc(def.desc)}</div>
            <div class="inv-acts">
              <button class="btn btn-primary btn-xs" data-action="equip-art" data-arg="${inst.uid}">Trang Bị</button>
              <button class="btn btn-sec btn-xs" data-action="sell-art" data-arg="${inst.uid}">Thanh Lý</button>
            </div>
          </div>`;
        }).join("") : `<div class="empty-hint">Chưa có Pháp Bảo dự bị trong kho.</div>`}
      `;
    } else {
      const subBar = `
        <div class="tk-sub-bar">
          <button class="btn-chip ${relSub==="sect"?"active":""}" data-action="rel-sub" data-arg="sect">🏛 Tông Môn</button>
          <button class="btn-chip ${relSub==="relations"?"active":""}" data-action="rel-sub" data-arg="relations">Ân Oán (${S.relations.length})</button>
          <button class="btn-chip ${relSub==="prodigy"?"active":""}" data-action="rel-sub" data-arg="prodigy">🏆 Thiên Kiêu</button>
        </div>
      `;
      if(relSub === "sect"){
        if(!S.sect){
          body = subBar + (S.realm < 1
            ? `<div class="empty-hint">Đạt cảnh giới <b>Luyện Khí</b> trở lên có thể bái nhập 1 trong 5 Đại Tông Môn (hoặc Khai Tông Lập Phái ở Hóa Thần+).</div>`
            : `<div class="empty-hint" style="margin-bottom:4px">Chọn 1 Tông Môn để bái nhập (nhận buff vĩnh viễn, bổng lộc hàng năm & nhiệm vụ đổi bảo vật):</div>` +
              TTTK.SECTS.map(sc => {
                const r = TTTK.RARITY[sc.rarity];
                return `<div class="inv-card" style="border-left:3px solid ${r.color}">
                  <div class="inv-top"><b style="color:${r.color}">🏛 ${esc(sc.name)}</b>${renderElemBadge(sc.elem)}</div>
                  <div class="inv-desc">${esc(sc.desc)}</div>
                  <div class="inv-acts"><button class="btn btn-primary btn-xs" data-action="join-sect" data-arg="${sc.id}">Bái Nhập Tông Môn</button></div>
                </div>`;
              }).join(""));
        } else {
          const sc = TTTK.getById(TTTK.SECTS, S.sect.id);
          const rk = TTTK.SECT_RANKS[S.sect.rank || 0];
          const nextRk = TTTK.SECT_RANKS[(S.sect.rank || 0) + 1];
          const wait = Math.max(0, (S.sect.lastMissionYear || 0) + 3 - S.year);
          body = subBar + `
            <div class="inv-card active-card">
              <div class="inv-top"><b>🏛 ${esc(S.sect.foundedName || (sc ? sc.name : "Tông Môn"))}</b><span class="badge">${esc(rk.name)}</span></div>
              <div class="inv-desc">${esc(sc ? sc.desc : "")}</div>
              <div class="kv-grid" style="margin-top:6px">
                <div class="kv"><span>Cống Hiến</span><b>${S.sect.contrib}</b></div>
                <div class="kv"><span>Bổng Lộc</span><b>+${rk.salary} LT/năm</b></div>
              </div>
              <div class="inv-acts">
                <button class="btn btn-primary btn-xs" data-action="sect-mission" ${wait>0?"disabled":""}>${wait>0?`Nhiệm Vụ (chờ ${wait} năm)`:"✦ Làm Nhiệm Vụ Tông Môn"}</button>
                ${nextRk ? `<button class="btn btn-gold btn-xs" data-action="sect-promote" ${(S.realm<nextRk.minRealm||S.sect.contrib<nextRk.needContrib)?"disabled":""}>Thăng ${esc(nextRk.name)} (${nextRk.needContrib} CH)</button>` : ""}
                ${(S.realm >= 5 && !S.sect.foundedName) ? `<button class="btn btn-danger-outline btn-xs" data-action="found-sect" ${S.stones<600?"disabled":""}>👑 Khai Tông Lập Phái (600 LT)</button>` : ""}
              </div>
            </div>
            <div class="sub-sec-title" style="margin-top:6px">Tàng Bảo Các Tông Môn (Đổi Cống Hiến)</div>
            <div class="inv-card">
              <div class="inv-acts" style="margin-top:0">
                <button class="btn btn-sec btn-xs" data-action="sect-buy" data-arg="herb" ${S.sect.contrib<40?"disabled":""}>🌿 3 Linh Thảo (40 CH)</button>
                <button class="btn btn-sec btn-xs" data-action="sect-buy" data-arg="ore" ${S.sect.contrib<50?"disabled":""}>⛏ 2 Tinh Thiết (50 CH)</button>
                <button class="btn btn-sec btn-xs" data-action="sect-buy" data-arg="tea" ${S.sect.contrib<90?"disabled":""}>🍵 Ngộ Đạo Trà (90 CH)</button>
                <button class="btn btn-gold btn-xs" data-action="sect-buy" data-arg="manual" ${S.sect.contrib<180?"disabled":""}>📜 Đổi Công Pháp Tông Môn (180 CH)</button>
              </div>
            </div>
          `;
        }
      } else if(relSub === "prodigy"){
        const myPow = E.getCombatPower();
        const board = (S.prodigies || []).map(p => Object.assign({}, p, { isMe: false }));
        board.push({ id:"me", name:S.name + " (Ngươi)", realm:S.realm, power:myPow, isMe:true });
        board.sort((a, b) => (b.realm - a.realm) || (b.power - a.power));
        body = subBar + `
          <div class="empty-hint" style="margin-bottom:4px">Các Thiên Kiêu cùng thời đại tự tu luyện & đột phá song song. Gửi chiến thư Khiêu Chiến để tranh danh đoạt bảo!</div>
          ${board.map((p, idx) => {
            const wait = p.isMe ? 0 : Math.max(0, (p.lastChallenged || 0) + 5 - S.year);
            return `<div class="inv-card ${p.isMe?"active-card":""}">
              <div class="inv-top">
                <b>#${idx+1} ${esc(p.name)}</b>
                <span class="badge">${TTTK.REALMS[p.realm].name} • CL ${p.power}</span>
              </div>
              ${p.isMe ? "" : `<div class="inv-acts"><button class="btn btn-danger-outline btn-xs" data-action="challenge-prodigy" data-arg="${esc(p.id)}" ${wait>0?"disabled":""}>${wait>0?`Hồi chiêu (${wait} năm)`:"⚔ Khiêu Chiến Luận Kiếm"}</button></div>`}
            </div>`;
          }).join("")}
        `;
      } else {
        const allies = S.relations.filter(r => r.type === "ally");
        const nemeses = S.relations.filter(r => r.type === "nemesis");
        const dualWait = S.partner ? Math.max(0, (S.partner.lastDualYear || 0) + 3 - S.year) : 0;
        body = subBar + `
          ${S.partner ? `
            <div class="inv-card active-card" style="border-left:3px solid var(--accent)">
              <div class="inv-top"><b>💕 Đạo Lữ: ${esc(S.partner.name)}</b><span class="badge">Song Tu</span></div>
              <div class="inv-desc">+15% Tu Vi, +3% Đột Phá, +10% Lĩnh Ngộ & Kháng Thương.</div>
              <div class="inv-acts"><button class="btn btn-primary btn-xs" data-action="dual-cultivate" ${dualWait>0?"disabled":""}>${dualWait>0?`Song Tu (chờ ${dualWait} năm)`:"💕 Song Tu (+Tu Vi & Hồi Phục)"}</button></div>
            </div>
          ` : ""}
          ${S.disciple ? `
            <div class="inv-card active-card">
              <div class="inv-top"><b>Đồ Đệ: ${esc(S.disciple.name)}</b><span class="badge">Hồi ${S.disciple.stage}/3</span></div>
              <div class="inv-desc">${S.disciple.stage===1?"Đang tu hành tại động phủ.":(S.disciple.stage===2?"Đang xuống núi lịch luyện tìm cơ duyên.":"Nhân quả sư đồ đã thành hình.")}</div>
            </div>
          ` : ""}
          <div class="sub-sec-title">Ân Nhân (${allies.length})</div>
          ${allies.length ? allies.map(r => `<div class="inv-card" style="border-left:3px solid #2d6a4f">
            <div class="inv-top"><b>${esc(r.name)}</b><small>${TTTK.REALMS[r.realm].name}</small></div>
            <div class="inv-desc">${esc(r.note)}</div>
            ${(!S.partner && !S.vows.includes("thien_sat")) ? `<div class="inv-acts"><button class="btn btn-sec btn-xs" data-action="bond-partner" data-arg="${esc(r.id)}">💕 Kết Duyên Đạo Lữ</button></div>` : ""}
          </div>`).join("") : `<div class="empty-hint">Chưa kết giao Ân Nhân nào.</div>`}
          <div class="sub-sec-title" style="margin-top:10px">Túc Địch (${nemeses.length})</div>
          ${nemeses.length ? nemeses.map(r => `<div class="inv-card" style="border-left:3px solid #b33a2b">
            <div class="inv-top"><b class="txt-danger">${esc(r.name)}</b><small>${TTTK.REALMS[r.realm].name}</small></div>
            <div class="inv-desc">${esc(r.note)}</div>
            <div class="inv-acts"><button class="btn btn-danger-outline btn-xs" data-action="challenge-nemesis" data-arg="${esc(r.id)}">⚔ Khiêu Chiến Trừ Họa</button></div>
          </div>`).join("") : `<div class="empty-hint">Chưa kết thù Túc Địch nào.</div>`}
        `;
      }
    }

    document.getElementById("rightPanel").innerHTML = tabsHtml + `<div class="rtab-body">${body}</div>`;
  }

  // ============================================================
  // RENDER MODAL BẮT BUỘC (LÔI KIẾP / SINH TỬ MÔN / VĂN BIA SỬ KÝ)
  // ============================================================
  function renderPendingModal(S){
    const host = document.getElementById("blockingModal");
    if(!S || !S.pendingModal){
      host.classList.add("hidden"); host.innerHTML = ""; return;
    }
    const M = S.pendingModal;
    host.classList.remove("hidden");

    if(M.type === "tribulation"){
      host.innerHTML = `
        <div class="modal-box trib-modal-box">
          <div class="modal-head"><h3>⚡ ${M.isLoose ? `Tán Tiên Chi Kiếp (${S.looseTribCount+1}/9)` : "Thiên Lôi Đại Kiếp"} — Đạo ${M.wave}/${M.total}</h3></div>
          <div class="modal-body">
            <div class="trib-visual ${M.lastStrike ? "trib-flash" : ""}">
              <svg class="trib-svg" viewBox="0 0 360 120" preserveAspectRatio="xMidYMid slice">
                <defs>
                  <radialGradient id="skyGlow" cx="50%" cy="20%" r="70%">
                    <stop offset="0%" stop-color="#4c1d95" stop-opacity="0.85"/>
                    <stop offset="100%" stop-color="#0f0b14" stop-opacity="1"/>
                  </radialGradient>
                  <radialGradient id="auraGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.75"/>
                    <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
                  </radialGradient>
                </defs>
                <rect width="360" height="120" fill="url(#skyGlow)"/>
                <ellipse cx="90" cy="22" rx="85" ry="24" fill="#1f1630" opacity="0.9"/>
                <ellipse cx="195" cy="18" rx="95" ry="26" fill="#271a3d" opacity="0.95"/>
                <ellipse cx="290" cy="24" rx="80" ry="22" fill="#1a1228" opacity="0.9"/>
                <polyline class="bolt bolt-main" points="180,14 166,46 186,52 170,88 182,102" fill="none" stroke="#e9d5ff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
                <polyline class="bolt bolt-glow" points="180,14 166,46 186,52 170,88 182,102" fill="none" stroke="#a855f7" stroke-width="8" stroke-linecap="round" opacity="0.45"/>
                <polyline class="bolt bolt-side" points="118,22 108,48 122,56 112,78" fill="none" stroke="#c084fc" stroke-width="1.8" opacity="0.7"/>
                <polyline class="bolt bolt-side" points="248,20 260,44 246,54 256,76" fill="none" stroke="#fcd34d" stroke-width="1.8" opacity="0.65"/>
                <circle cx="180" cy="100" r="26" fill="url(#auraGlow)"/>
                <circle cx="180" cy="94" r="6" fill="#fef3c7"/>
                <path d="M168,112 Q180,98 192,112 Z" fill="#fde68a" opacity="0.9"/>
              </svg>
              <div class="trib-vis-caption">Đạo Lôi ${M.wave}/${M.total} • Thiên Uy Giáng Thế</div>
            </div>
            <div class="prog-wrap">
              <div class="prog-label"><span>Nguyên Khí Hộ Thân</span><span>${M.hp}%</span></div>
              <div class="prog-bar"><div class="prog-fill ${M.hp<35?"red":"green"}" style="width:${M.hp}%"></div></div>
            </div>
            <div class="trib-log">${M.log.slice(-5).map(l => `<div>• ${esc(l)}</div>`).join("")}</div>
            <div class="trib-choices">
              <button class="ev-choice-btn" data-action="trib-tactic" data-arg="guard">
                <span class="ev-lbl"><b>Ngự Bảo Hộ Thân</b> — An toàn nhất, tiêu hao độ bền Pháp Bảo Hộ Thân.</span>
              </button>
              <button class="ev-choice-btn" data-action="trib-tactic" data-arg="burn">
                <span class="ev-lbl"><b>Thiêu Đốt Bản Nguyên</b> — Đốt ${S.looseImmortal?"15% Tu Vi":"8 năm Thọ Nguyên"} để giảm tối đa sát thương lôi kiếp.</span>
              </button>
              <button class="ev-choice-btn" data-action="trib-tactic" data-arg="swallow">
                <span class="ev-lbl"><b>Thôn Lôi Đoán Thể</b> — Cược mệnh! Thành công +1 Căn Cốt (≥2 lần kích hoạt Lôi Đình Tẩy Tủy), thất bại ăn đòn nặng.</span>
              </button>
            </div>
          </div>
        </div>
      `;
    } else if(M.type === "nearDeath"){
      host.innerHTML = `
        <div class="modal-box">
          <div class="modal-head"><h3>☠ SINH TỬ MÔN — CẤM THUẬT CẬN TỬ</h3></div>
          <div class="modal-body">
            <p class="nd-cause">${esc(M.cause)}</p>
            <p>Trước khoảnh khắc hồn phi phách tán, ngươi có thể thi triển cấm thuật nghịch thiên kéo dài đạo đồ:</p>
            <div class="trib-choices">
              ${M.canPossess ? `<button class="ev-choice-btn" data-action="neardeath-choice" data-arg="possess">
                <span class="ev-lbl"><b>Cấm Thuật Đoạt Xá (${S.possessCount}/2)</b> — Cược mệnh làm mới về 22 tuổi, gieo lại Linh Căn, -4 Tâm Cảnh & sinh Túc Địch cấp cao.</span>
              </button>` : ""}
              ${M.canLoose ? `<button class="ev-choice-btn" data-action="neardeath-choice" data-arg="loose">
                <span class="ev-lbl"><b>Binh Giải Tán Tiên (Nguyên Anh+)</b> — Bất tử tuổi già! Mỗi 50 năm gánh 1 đợt Tán Tiên Chi Kiếp (vượt 9 kiếp đạt Đại Kết Cục).</span>
              </button>` : ""}
              <button class="ev-choice-btn" data-action="neardeath-choice" data-arg="accept">
                <span class="ev-lbl"><b>An Nhiên Tọa Hóa</b> — Khép lại kiếp sống hiện tại, lưu Cổ Mộ & nhận Điểm Luân Hồi.</span>
              </button>
            </div>
          </div>
        </div>
      `;
    } else if(M.type === "combat"){
      const sk = TTTK.getById(TTTK.SKILLS, S.activeSkill);
      host.innerHTML = `
        <div class="modal-box">
          <div class="modal-head"><h3>⚔ ĐẤU PHÁP TƯƠNG TÁC — Hiệp ${M.round}/${M.maxRounds}</h3></div>
          <div class="modal-body">
            <div class="kv-grid" style="margin-bottom:8px">
              <div class="kv"><span>Ngươi</span><b>${M.playerHp}% HP</b></div>
              <div class="kv"><span>${esc(M.foeName)}</span><b class="txt-danger">${M.foeHp}% HP</b></div>
            </div>
            <div class="trib-log">${M.log.slice(-5).map(l => `<div>• ${esc(l)}</div>`).join("")}</div>
            <div class="trib-choices">
              <button class="ev-choice-btn" data-action="combat-tactic" data-arg="skill">
                <span class="ev-lbl"><b>⚔ Tung Võ Kỹ (${esc(sk ? sk.name : "Võ Kỹ")})</b> — Sát thương cao, có cơ hội Bạo Kích.</span>
              </button>
              <button class="ev-choice-btn" data-action="combat-tactic" data-arg="guard">
                <span class="ev-lbl"><b>🛡 Ngự Pháp Bảo</b> — Giảm mạnh sát thương nhận vào (hao nhẹ độ bền Pháp Bảo).</span>
              </button>
              <button class="ev-choice-btn" data-action="combat-tactic" data-arg="burst">
                <span class="ev-lbl"><b>🔥 Thiêu Đốt Linh Lực</b> — Tiêu hao 8% Tu Vi tung đòn tất sát dồn sát thương cực lớn!</span>
              </button>
            </div>
          </div>
        </div>
      `;
    } else if(M.type === "ending"){
      const luck = E.getLuckSummary();
      host.innerHTML = `
        <div class="modal-box">
          <div class="modal-head"><h3>📜 VĂN BIA SỬ KÝ — CHUNG KẾT KIẾP SỐNG</h3></div>
          <div class="modal-body">
            <div class="end-title">${esc(S.endingTitle)}</div>
            <div class="end-cause">${esc(S.deathCause)}</div>
            <div class="kv-grid" style="margin:12px 0">
              <div class="kv"><span>Cảnh Giới</span><b>${TTTK.REALMS[S.realm].name}</b></div>
              <div class="kv"><span>Tuổi / Năm</span><b>${S.age}t (${S.year} năm)</b></div>
              <div class="kv"><span>Nhân Phẩm</span><b>${esc(luck.rank)} (Z=${luck.z})</b></div>
              <div class="kv"><span>Điểm Luân Hồi</span><b>+${M.earnedRp} RP (x${M.vowMult.toFixed(2)})</b></div>
            </div>
            <div class="end-actions">
              <button class="btn btn-sec" data-action="copy-chronicle">📋 Sao Chép Biên Niên Sử</button>
              <button class="btn btn-sec" data-action="copy-seed">🔑 Sao Chép Seed (${esc(S.seed)})</button>
              ${(M.isGrand && E.getMeta().rpUnlocks && E.getMeta().rpUnlocks.rp_endless) ? `<button class="btn btn-gold" data-action="continue-endless">∞ Tiếp Tục Vô Tận Tiên Đồ</button>` : ""}
              <button class="btn btn-primary" data-action="back-to-start">✦ Tái Nhập Luân Hồi Điện</button>
            </div>
          </div>
        </div>
      `;
    }
  }

  // ============================================================
  // RENDER CÁC MODAL TIỆN ÍCH (ĐỒ GIÁM, ĐỒ LỤC, TIỀN KIẾP, CỔ MỘ, SAVE)
  // ============================================================
  function renderUtilityModal(){
    const host = document.getElementById("utilityModal");
    if(!openModal){ host.classList.add("hidden"); host.innerHTML = ""; return; }
    const meta = E.getMeta();
    const S = E.getState();
    host.classList.remove("hidden");

    let title = "", body = "";
    if(openModal === "codex"){
      title = `Đồ Giám 64 Thiên Phú & 8 Cộng Hưởng (${Object.keys(meta.seenTalents||{}).length}/64 đã gặp)`;
      const list = TTTK.TALENTS.filter(t => {
        if(codexRarity !== "all" && t.rarity !== codexRarity) return false;
        if(codexGroup !== "all" && t.group !== codexGroup) return false;
        if(codexSearch && !t.name.toLowerCase().includes(codexSearch.toLowerCase()) && !t.desc.toLowerCase().includes(codexSearch.toLowerCase())) return false;
        return true;
      });
      const seenM = meta.seenManuals || { m_dan_khi: true };
      const seenS = meta.seenSkills || { s_co_so_quyen: true };
      const seenA = meta.seenArtifacts || {};
      body = `
        <div class="codex-tabs">
          <button class="btn-chip ${codexSub==="talents"?"active":""}" data-action="codex-sub" data-arg="talents">Thiên Phú (${Object.keys(meta.seenTalents||{}).length}/64)</button>
          <button class="btn-chip ${codexSub==="fusions"?"active":""}" data-action="codex-sub" data-arg="fusions">Cộng Hưởng (${Object.keys(meta.discoveredFusions||{}).length}/8)</button>
          <button class="btn-chip ${codexSub==="manuals"?"active":""}" data-action="codex-sub" data-arg="manuals">Công Pháp (${Object.keys(seenM).length}/${TTTK.MANUALS.length})</button>
          <button class="btn-chip ${codexSub==="skills"?"active":""}" data-action="codex-sub" data-arg="skills">Võ Kỹ (${Object.keys(seenS).length}/${TTTK.SKILLS.length})</button>
          <button class="btn-chip ${codexSub==="artifacts"?"active":""}" data-action="codex-sub" data-arg="artifacts">Pháp Bảo (${Object.keys(seenA).length}/${TTTK.ARTIFACTS.length})</button>
        </div>
        ${codexSub === "talents" ? `
          <input type="text" id="codexSearchInp" class="text-input" value="${esc(codexSearch)}" placeholder="Tìm nhanh tên hoặc hiệu ứng thiên phú...">
          <div class="chip-row">
            <button class="btn-chip ${codexRarity==="all"?"active":""}" data-action="codex-rarity" data-arg="all">Mọi Phẩm</button>
            ${Object.keys(TTTK.RARITY).map(k => `<button class="btn-chip ${codexRarity===k?"active":""}" data-action="codex-rarity" data-arg="${k}" style="color:${TTTK.RARITY[k].color}">${TTTK.RARITY[k].name.split(" ")[0]}</button>`).join("")}
          </div>
          <div class="chip-row">
            <button class="btn-chip ${codexGroup==="all"?"active":""}" data-action="codex-group" data-arg="all">Mọi Nhóm</button>
            ${Object.keys(TTTK.GROUP_LABELS).map(g => `<button class="btn-chip ${codexGroup===g?"active":""}" data-action="codex-group" data-arg="${g}">${TTTK.GROUP_LABELS[g].split(" ")[0]}</button>`).join("")}
          </div>
          <div class="codex-grid">
            ${list.map(t => {
              const r = TTTK.RARITY[t.rarity];
              const seen = !!(meta.seenTalents && meta.seenTalents[t.id]);
              return `<div class="codex-item" style="border-left:3px solid ${r.color};background:${r.bg}">
                <div class="ci-top">
                  <b style="color:${r.color}">${esc(t.name)}</b>
                  <span>${seen ? `<span class="seen-tag">Đã Gặp</span>` : ""} <small>${TTTK.GROUP_LABELS[t.group].split(" ")[0]}</small></span>
                </div>
                <div class="ci-desc">${esc(t.desc)}</div>
              </div>`;
            }).join("")}
          </div>
        ` : codexSub === "fusions" ? `
          <div class="codex-grid">
            ${TTTK.TALENT_FUSIONS.map(f => {
              const seen = !!(meta.discoveredFusions && meta.discoveredFusions[f.id]);
              return `<div class="codex-item" style="border-left:3px solid #b33a2b">
                <div class="ci-top"><b style="color:#b33a2b">★ ${esc(f.name)}</b>${seen?`<span class="seen-tag">Đã Kích Hoạt</span>`:""}</div>
                <div class="ci-desc">${esc(f.desc)}</div>
              </div>`;
            }).join("")}
          </div>
        ` : codexSub === "manuals" ? `
          <div class="codex-grid">
            ${TTTK.MANUALS.map(m => {
              const r = TTTK.RARITY[m.rarity];
              const seen = !!seenM[m.id];
              return `<div class="codex-item" style="border-left:3px solid ${r.color};background:${r.bg}">
                <div class="ci-top"><b style="color:${r.color}">${esc(m.name)}</b><span>${seen?`<span class="seen-tag">Đã Sở Hữu</span>`:""} ${renderElemBadge(m.elem)}</span></div>
                <div class="ci-desc">+${Math.round(m.tuviPct*100)}% Tu Vi, +${Math.round(m.btPct*100)}% Đột Phá • ${esc(m.passive)}</div>
              </div>`;
            }).join("")}
          </div>
        ` : codexSub === "skills" ? `
          <div class="codex-grid">
            ${TTTK.SKILLS.map(sk => {
              const r = TTTK.RARITY[sk.rarity];
              const seen = !!seenS[sk.id];
              return `<div class="codex-item" style="border-left:3px solid ${r.color};background:${r.bg}">
                <div class="ci-top"><b style="color:${r.color}">${esc(sk.name)}</b><span>${seen?`<span class="seen-tag">Đã Sở Hữu</span>`:""} ${renderElemBadge(sk.elem)}</span></div>
                <div class="ci-desc">+${sk.combat} Chiến Lực • ${esc(sk.passive)}</div>
              </div>`;
            }).join("")}
          </div>
        ` : `
          <div class="codex-grid">
            ${TTTK.ARTIFACTS.map(a => {
              const r = TTTK.RARITY[a.rarity];
              const seen = !!seenA[a.id];
              return `<div class="codex-item" style="border-left:3px solid ${r.color};background:${r.bg}">
                <div class="ci-top"><b style="color:${r.color}">${esc(a.name)}</b><span>${seen?`<span class="seen-tag">Đã Sở Hữu</span>`:""} <small>${a.slot==="defense"?"Hộ Thân":"Tu Luyện"}</small></span></div>
                <div class="ci-desc">${esc(a.desc)}</div>
              </div>`;
            }).join("")}
          </div>
        `}
      `;
    } else if(openModal === "guide"){
      title = "Thiên Cơ Đồ Lục — Nhân Phẩm, Thiên Thời & Phím Tắt";
      const luck = E.getLuckSummary();
      const discEv = Object.keys(meta.discoveredEvents || {}).length;
      body = `
        <div class="guide-sec">
          <h4>1. Thống Kê Nhân Phẩm (RNG Luck Telemetry)</h4>
          <div class="kv-grid">
            <div class="kv"><span>Xếp Hạng</span><b>${esc(luck.rank)}</b></div>
            <div class="kv"><span>Z-Score / Số Quẻ</span><b>${luck.z} (${luck.rolls} quẻ)</b></div>
            <div class="kv"><span>Tỷ Lệ Thực / Kỳ Vọng</span><b>${luck.rate}% / ${luck.expRate}%</b></div>
            <div class="kv"><span>Kỳ Ngộ Độc Bản</span><b>${discEv} / ${TTTK.UNIQUE_EVENT_COUNT}</b></div>
          </div>
          ${luck.best ? `<div class="luck-note">Pha Hên Nhất: <b>${esc(luck.best.label)}</b> (tỷ lệ chỉ ${Math.round(luck.best.p*100)}%, năm ${luck.best.year})</div>` : ""}
          ${luck.worst ? `<div class="luck-note">Pha Đen Nhất: <b>${esc(luck.worst.label)}</b> (tỷ lệ tới ${Math.round(luck.worst.p*100)}%, năm ${luck.worst.year})</div>` : ""}
        </div>
        <div class="guide-sec">
          <h4>2. Bảng Tra 6 Thiên Thời Động</h4>
          ${TTTK.WORLD_ERAS.map(e => `<div class="era-row"><b style="color:${e.color}">${esc(e.name)}</b>: ${esc(e.desc)}</div>`).join("")}
        </div>
        <div class="guide-sec">
          <h4>3. Phím Tắt Bàn Phím (PC)</h4>
          <div class="hotkey-list">
            <span><kbd>Space</kbd> Qua 1 Năm / Tiếp tục</span>
            <span><kbd>F</kbd> Bật/Tắt Bế Quan</span>
            <span><kbd>B</kbd> Đột Phá</span>
            <span><kbd>1</kbd>–<kbd>4</kbd> Chọn nhánh Kỳ Ngộ</span>
            <span><kbd>Esc</kbd> Đóng cửa sổ / Bỏ qua Nghi Thức</span>
          </div>
        </div>
        <div class="guide-sec">
          <h4>4. Xóa Lưu Khẩn Cấp (Xác nhận 2 bước)</h4>
          <button class="btn ${wipeArmed?"btn-danger":"btn-sec"} btn-sm" data-action="wipe-save">
            ${wipeArmed ? "⚠ BẤM LẦN NỮA ĐỂ XÓA TOÀN BỘ DỮ LIỆU!" : "Xóa Toàn Bộ Dữ Liệu Lưu"}
          </button>
        </div>
      `;
    } else if(openModal === "history"){
      title = "Điện Đường Tiền Kiếp (10 Kiếp Gần Nhất)";
      const hist = meta.history || [];
      body = hist.length ? hist.map((h, i) => `
        <div class="inv-card">
          <div class="inv-top"><b>#${i+1} ${esc(h.name)} — ${esc(h.realmName)}</b><span class="badge">+${h.rp} RP</span></div>
          <div class="inv-desc">${esc(h.ending)} (${esc(h.cause)}) • Thọ ${h.age}t • Nhân Phẩm: ${esc(h.luckRank)}</div>
          <div class="inv-acts">
            <button class="btn btn-sec btn-xs" data-action="replay-seed" data-arg="${esc(h.seed)}">↻ Tái Chơi Seed (${esc(h.seed)})</button>
          </div>
        </div>
      `).join("") : `<div class="empty-hint">Chưa có tiền kiếp nào được ghi chép.</div>`;
    } else if(openModal === "tombs"){
      title = "Cổ Mộ Tiền Kiếp (Có Thể Gặp Lại Ở Kiếp Sau)";
      const tombs = meta.tombs || [];
      body = tombs.length ? tombs.map(t => `
        <div class="inv-card">
          <div class="inv-top"><b>${esc(t.name)} (${esc(t.realmName)})</b><span class="badge">${t.looted?"Đã Khai Quật":"Chưa Khám Phá"}</span></div>
          <div class="inv-desc">Tọa hóa năm ${t.age} tuổi. Có thể tự kích hoạt sự kiện Phát Hiện Cổ Mộ ở kiếp sau.</div>
          <div class="inv-acts"><button class="btn btn-sec btn-xs" data-action="delete-tomb" data-arg="${esc(t.id)}">Xóa Cổ Mộ</button></div>
        </div>
      `).join("") : `<div class="empty-hint">Chưa có Cổ Mộ nào. Tử vong từ Trúc Cơ trở lên sẽ tự lưu Cổ Mộ tiền kiếp.</div>`;
    } else if(openModal === "save"){
      title = "Xuất / Nhập Mã Lưu Checksum (TTTK25:)";
      const code = E.exportSaveCode();
      body = `
        <p class="inv-desc">Hỗ trợ tương thích ngược các mã từ <b>TTTK19:</b> đến <b>TTTK25:</b>.</p>
        <textarea id="saveExportTa" class="save-ta" readonly>${esc(code)}</textarea>
        <div class="inv-acts" style="margin-bottom:12px">
          <button class="btn btn-primary btn-sm" data-action="copy-save">Sao Chép Mã Lưu</button>
          <button class="btn btn-sec btn-sm" data-action="download-save">Tải Tệp .txt</button>
          ${S ? `<button class="btn btn-sec btn-sm" data-action="copy-chronicle">Sao Chép Biên Niên Sử</button>` : ""}
        </div>
        <label class="field-label">Dán Mã Lưu Để Nhập:
          <textarea id="saveImportTa" class="save-ta" placeholder="Dán chuỗi TTTK25:... vào đây"></textarea>
        </label>
        <div class="inv-acts">
          <button class="btn btn-gold btn-sm" data-action="import-save">Nhập Mã Lưu</button>
        </div>
      `;
    } else if(openModal === "suicide"){
      title = "☠ Xác Nhận Binh Giải — Làm Lại Đời Mới";
      body = `
        <p style="margin-top:0">Ngươi có chắc muốn <b>Binh Giải Tán Công</b> kết thúc ngay kiếp sống hiện tại không?</p>
        <p class="inv-desc">Kiếp này sẽ khép lại ngay lập tức (vẫn tính Điểm Luân Hồi RP, lưu Điện Đường Tiền Kiếp và Cổ Mộ nếu từ Trúc Cơ trở lên) để ngươi tái nhập Luân Hồi Điện tạo đời mới.</p>
        <div class="end-actions" style="margin-top:14px">
          <button class="btn btn-sec" data-action="close-modal">Hủy Bỏ</button>
          <button class="btn btn-danger" data-action="confirm-suicide">☠ Xác Nhận Binh Giải</button>
        </div>
      `;
    } else if(openModal === "rpShop"){
      title = `🛒 Cửa Hàng Luân Hồi (Hiện có: ${meta.rp} RP)`;
      const unlocks = meta.rpUnlocks || {};
      body = `
        <p class="inv-desc" style="margin-top:0">Tiêu Điểm Luân Hồi (RP) để mở khóa đặc quyền vĩnh viễn cho mọi kiếp sau (không làm mất điểm thưởng khởi đầu đã đạt).</p>
        ${TTTK.RP_SHOP.map(pk => {
          const owned = !!unlocks[pk.id];
          return `<div class="inv-card ${owned?"active-card":""}">
            <div class="inv-top"><b>${esc(pk.name)}</b><span class="badge">${owned ? "★ Đã Mở Khóa" : `${pk.cost} RP`}</span></div>
            <div class="inv-desc">${esc(pk.desc)}</div>
            <div class="inv-acts">
              ${owned ? `<span class="tag-active">Đã kích hoạt vĩnh viễn</span>` : `<button class="btn btn-gold btn-xs" data-action="buy-rp-perk" data-arg="${pk.id}" ${meta.rp < pk.cost ? "disabled" : ""}>Mở Khóa (${pk.cost} RP)</button>`}
            </div>
          </div>`;
        }).join("")}
      `;
    } else if(openModal === "world" && S){
      title = "🗺 Bản Đồ Ngũ Vực & Động Phủ Tu Hành";
      const travelCost = Math.round((25 + S.realm * 15) * E.getPriceMult());
      const ab = S.abode || { field: 0, furnace: 0, array: 0 };
      body = `
        <div class="guide-sec">
          <h4>1. Bản Đồ Ngũ Vực (Phí di chuyển: ${travelCost} LT)</h4>
          <div class="codex-grid">
            ${TTTK.REGIONS.map(rg => {
              const here = S.regionId === rg.id;
              return `<div class="inv-card ${here?"active-card":""}" style="border-left:3px solid ${rg.color}">
                <div class="inv-top"><b style="color:${rg.color}">${esc(rg.name)}</b>${here?`<span class="seen-tag">Đang Ở Đây</span>`:""}</div>
                <div class="inv-desc">${esc(rg.desc)}</div>
                ${here ? "" : `<div class="inv-acts"><button class="btn btn-primary btn-xs" data-action="travel-region" data-arg="${rg.id}" ${S.stones<travelCost?"disabled":""}>Di Chuyển (${travelCost} LT)</button></div>`}
              </div>`;
            }).join("")}
          </div>
        </div>
        <div class="guide-sec">
          <h4>2. Nâng Cấp Động Phủ (Linh Thạch hiện có: 💎 ${S.stones} LT)</h4>
          ${TTTK.ABODE_UPGRADES.map(u => {
            const lv = ab[u.id] || 0;
            const cost = Math.round((u.baseCost + lv * u.costStep) * E.getPriceMult());
            return `<div class="inv-card" style="margin-bottom:6px">
              <div class="inv-top"><b>${u.icon} ${esc(u.name)}</b><span class="badge">Cấp ${lv}/${u.maxLv}</span></div>
              <div class="inv-desc">${esc(u.desc)}</div>
              <div class="inv-acts">
                ${lv >= u.maxLv ? `<span class="tag-active">★ Đã Đạt Cấp Tối Đa</span>` : `<button class="btn btn-gold btn-xs" data-action="upgrade-abode" data-arg="${u.id}" ${S.stones<cost?"disabled":""}>Nâng Cấp Cấp ${lv+1} (${cost} LT)</button>`}
              </div>
            </div>`;
          }).join("")}
        </div>
      `;
    }

    host.innerHTML = `
      <div class="modal-box modal-wide">
        <div class="modal-head">
          <h3>${esc(title)}</h3>
          <button class="btn-mini" data-action="close-modal">✕</button>
        </div>
        <div class="modal-body">${body}</div>
      </div>
    `;
  }

  // ============================================================
  // RENDER TỔNG THỂ
  // ============================================================
  function renderTopMenuDrawer(S){
    const drawer = document.getElementById("topMenuDrawer");
    const btn = document.getElementById("btnTopMenu");
    if(!drawer) return;
    if(btn) btn.textContent = topMenuOpen ? "✕" : "☰";
    if(!topMenuOpen){
      drawer.classList.add("hidden");
      drawer.innerHTML = "";
      return;
    }
    drawer.classList.remove("hidden");
    drawer.innerHTML = `
      <div class="tmd-grid">
        <button class="btn btn-sec btn-sm" data-action="open-modal" data-arg="codex">📖 Đồ Giám</button>
        <button class="btn btn-sec btn-sm" data-action="open-modal" data-arg="guide">🧭 Đồ Lục</button>
        <button class="btn btn-sec btn-sm" data-action="open-modal" data-arg="tombs">🪦 Cổ Mộ</button>
        <button class="btn btn-sec btn-sm" data-action="open-modal" data-arg="history">⏳ Tiền Kiếp</button>
        <button class="btn btn-sec btn-sm" data-action="open-modal" data-arg="save">💾 Sao Lưu</button>
        <button class="btn btn-gold btn-sm" data-action="open-modal" data-arg="rpShop">🛒 Shop RP</button>
        ${(S && !S.dead) ? `<button class="btn btn-sec btn-sm" data-action="open-modal" data-arg="world">🗺 Ngũ Vực</button>` : ""}
        <button class="btn btn-sec btn-sm" data-action="toggle-haptic">${(E.getMeta().settings && E.getMeta().settings.haptic === false) ? "🔕 Rung: Tắt" : "📳 Rung: Bật"}</button>
        <button class="btn btn-sec btn-sm" data-action="toggle-bgm">${(E.getMeta().settings && E.getMeta().settings.bgm === false) ? "🔇 Nhạc: Tắt" : "🎵 Nhạc: Bật"}</button>
        <button class="btn btn-sec btn-sm" data-action="toggle-sfx">${(E.getMeta().settings && E.getMeta().settings.sfx === false) ? "🔇 Âm: Tắt" : "🔊 Âm: Bật"}</button>
        ${(S && !S.dead) ? `<button class="btn btn-danger-outline btn-sm" data-action="open-modal" data-arg="suicide">☠ Binh Giải</button>` : ""}
      </div>
    `;
  }

  function render(){
    applySettings();
    const S = E.getState();
    const startEl = document.getElementById("startScreen");
    const gameEl = document.getElementById("gameWorkspace");
    const mobNav = document.getElementById("mobileNav");

    if(!S){
      startEl.classList.remove("hidden");
      gameEl.classList.add("hidden");
      mobNav.classList.add("hidden");
      renderStartScreen();
    } else {
      startEl.classList.add("hidden");
      gameEl.classList.remove("hidden");
      mobNav.classList.remove("hidden");

      // Quản lý hiển thị 3 cột trên Mobile (<960px)
      document.getElementById("leftPanel").classList.toggle("mob-active", mobileTab === "stats");
      document.getElementById("centerPanel").classList.toggle("mob-active", mobileTab === "log");
      document.getElementById("rightPanel").classList.toggle("mob-active", mobileTab === "bag");

      // Cập nhật trạng thái nút 3 tab đáy & chấm đỏ thông báo Kỳ Ngộ
      document.querySelectorAll("#mobileNav .mnav-btn").forEach(btn => {
        const arg = btn.getAttribute("data-arg");
        btn.classList.toggle("active", arg === mobileTab);
      });
      const dot = document.getElementById("mobLogDot");
      if(dot) dot.classList.toggle("hidden", !(S.activeEvent && mobileTab !== "log"));

      renderLeftPanel(S);
      renderCenterPanel(S);
      renderRightPanel(S);
    }
    renderTopMenuDrawer(S);
    renderPendingModal(S);
    renderUtilityModal();
  }

  // ============================================================
  // EVENT DELEGATION 100% & PHÍM TẮT PC
  // ============================================================
  function bindEvents(){
    document.addEventListener("click", (e) => {
      if(topMenuOpen && !e.target.closest("#topMenuDrawer") && !e.target.closest("#btnTopMenu")){
        topMenuOpen = false;
        renderTopMenuDrawer(E.getState());
      }
      const btn = e.target.closest("[data-action]");
      if(!btn || btn.disabled) return;
      const act = btn.getAttribute("data-action");
      const arg = btn.getAttribute("data-arg");
      const S = E.getState();
      const meta = E.getMeta();

      switch(act){
        // Start Screen
        case "gen-seed": startDraft.seed = E.randomSeedString(); render(); break;
        case "alloc-add": {
          const total = 28 + (meta.bonusPoints || 0);
          const spent = TTTK.STAT_KEYS.reduce((s,k)=>s+startDraft.alloc[k],0);
          if(spent < total && startDraft.alloc[arg] < 18){ startDraft.alloc[arg]++; render(); }
          break;
        }
        case "alloc-sub":
          if(startDraft.alloc[arg] > 1){ startDraft.alloc[arg]--; render(); }
          break;
        case "alloc-balance": {
          const total = 28 + (meta.bonusPoints || 0);
          const base = Math.floor(total / 5);
          let rem = total - base * 5;
          TTTK.STAT_KEYS.forEach(k => { startDraft.alloc[k] = base + (rem-- > 0 ? 1 : 0); });
          render(); break;
        }
        case "alloc-random": {
          const total = 28 + (meta.bonusPoints || 0);
          TTTK.STAT_KEYS.forEach(k => startDraft.alloc[k] = 2);
          let rem = total - 10;
          while(rem > 0){
            const k = TTTK.STAT_KEYS[Math.floor(Math.random()*5)];
            if(startDraft.alloc[k] < 16){ startDraft.alloc[k]++; rem--; }
          }
          render(); break;
        }
        case "toggle-vow": {
          const idx = startDraft.vows.indexOf(arg);
          if(idx >= 0) startDraft.vows.splice(idx, 1); else startDraft.vows.push(arg);
          render(); break;
        }
        case "start-life": {
          const nameEl = document.getElementById("inpName");
          const seedEl = document.getElementById("inpSeed");
          if(nameEl) startDraft.name = nameEl.value;
          if(seedEl) startDraft.seed = seedEl.value;
          const total = 28 + (meta.bonusPoints || 0);
          let spentNow = TTTK.STAT_KEYS.reduce((s,k) => s + (startDraft.alloc[k] || 0), 0);
          let idxAuto = 0;
          while(spentNow < total && idxAuto < 100){
            const k = TTTK.STAT_KEYS[idxAuto % TTTK.STAT_KEYS.length];
            if(startDraft.alloc[k] < 18){ startDraft.alloc[k]++; spentNow++; }
            idxAuto++;
          }
          eventCollapsed = false;
          autoPopoverOpen = false;
          logLimit = 120;
          mobileTab = "log"; // Mobile mở thẳng tab Nhật Ký
          E.startNewLife(startDraft);
          break;
        }
        case "back-to-start":
          startDraft.seed = "";
          eventCollapsed = false;
          autoPopoverOpen = false;
          openModal = null;
          E.returnToStart();
          break;

        // Top bar & Settings
        case "font-size": E.setSetting("fontSize", arg); break;
        case "cycle-font": {
          const order = ["sm", "md", "lg"];
          const cur = (meta.settings && meta.settings.fontSize) || "md";
          const next = order[(order.indexOf(cur) + 1) % order.length];
          const names = { sm:"Nhỏ", md:"Vừa", lg:"Lớn" };
          E.setSetting("fontSize", next);
          toast(`Cỡ chữ: ${names[next]}`);
          break;
        }
        case "toggle-top-menu": topMenuOpen = !topMenuOpen; render(); break;
        case "toggle-theme": E.setSetting("darkMode", !meta.settings.darkMode); break;
        case "open-modal": openModal = arg; topMenuOpen = false; wipeArmed = false; render(); break;
        case "close-modal": openModal = null; wipeArmed = false; render(); break;
        case "confirm-suicide":
          openModal = null;
          topMenuOpen = false;
          E.voluntaryReincarnate();
          break;
        case "copy-seed": if(S) copyText(S.seed, `Đã sao chép Mã Seed: ${S.seed}`); break;
        case "copy-chronicle": if(S) copyText(E.buildChronicleText(), "Đã sao chép Biên Niên Sử!"); break;

        // Ceremony controls
        case "cer-speed": TTTK.Ceremony.toggleSpeed(); break;
        case "cer-sound": TTTK.Ceremony.toggleSound(); break;
        case "cer-skip": TTTK.Ceremony.skip(); break;
        case "cer-enter": TTTK.Ceremony.finish(); break;

        // Core gameplay
        case "next-year": E.advanceYear(); break;
        case "toggle-auto": E.toggleAuto(); break;
        case "toggle-auto-speed": E.setAutoSpeed(E.getAutoState().speed === "fast" ? "ultra" : "fast"); break;
        case "toggle-auto-popover": autoPopoverOpen = !autoPopoverOpen; render(); break;
        case "breakthrough": E.attemptBreakthrough(false); break;
        case "force-breakthrough": E.attemptBreakthrough(true); break;
        case "toggle-array": E.toggleArray(); break;
        case "rest-heal": E.restAndHeal(); break;
        case "manual-neardeath": E.openManualNearDeath(); break;
        case "event-choice": E.resolveEventChoice(Number(arg)); break;
        case "toggle-event-collapse": eventCollapsed = !eventCollapsed; render(); break;
        case "trib-tactic": E.chooseTribulationTactic(arg); break;
        case "neardeath-choice": E.resolveNearDeath(arg); break;

        // Log & Tabs
        case "mobile-tab": mobileTab = arg; render(); break;
        case "right-tab": rightTab = arg; render(); break;
        case "log-filter": logFilter = arg; logLimit = 120; render(); break;
        case "load-older": logLimit += 120; render(); break;
        case "scroll-bottom": {
          const ll = document.getElementById("logList");
          if(ll) ll.scrollTop = ll.scrollHeight;
          break;
        }

        // Right panel actions
        case "use-item": E.useItem(arg); break;
        case "refine-pills": E.refinePillsToRepair(); break;
        case "tk-sub": tangKinhSub = arg; render(); break;
        case "switch-manual": E.switchManual(arg); break;
        case "sell-manual": E.sellManualCopy(arg); break;
        case "switch-skill": E.switchSkill(arg); break;
        case "sell-skill": E.sellSkillCopy(arg); break;
        case "activate-combo": E.activateCombo(arg); break;
        case "equip-art": E.equipArtifact(arg); break;
        case "sell-art": E.sellArtifact(arg); break;
        case "repair-stones": E.repairEquipped(arg, false); break;
        case "repair-item": E.repairEquipped(arg, true); break;
        case "bag-sub": bagSub = arg; render(); break;
        case "rel-sub": relSub = arg; render(); break;
        case "craft-pill": E.craftPill(arg); break;
        case "enhance-art": E.enhanceArtifact(arg); break;
        case "join-sect": E.joinSect(arg); break;
        case "sect-mission": E.doSectMission(); break;
        case "sect-promote": E.promoteSectRank(); break;
        case "found-sect": E.foundOwnSect(); break;
        case "sect-buy": E.buySectReward(arg); break;
        case "toggle-haptic": {
          const cur = !(meta.settings && meta.settings.haptic === false);
          E.setSetting("haptic", !cur);
          toast(!cur ? "Đã bật rung phản hồi (Haptic)" : "Đã tắt rung phản hồi");
          break;
        }
        case "toggle-bgm": {
          const cur = !(meta.settings && meta.settings.bgm === false);
          E.setSetting("bgm", !cur);
          if(TTTK.Audio){
            TTTK.Audio.syncSettings(E.getMeta().settings);
            if(!cur) TTTK.Audio.startBgm(); else TTTK.Audio.stopBgm();
          }
          toast(!cur ? "Đã bật nhạc nền Cổ Phong" : "Đã tắt nhạc nền");
          break;
        }
        case "toggle-sfx": {
          const cur = !(meta.settings && meta.settings.sfx === false);
          E.setSetting("sfx", !cur);
          if(TTTK.Audio) TTTK.Audio.syncSettings(E.getMeta().settings);
          toast(!cur ? "Đã bật hiệu ứng âm thanh" : "Đã tắt hiệu ứng âm thanh");
          break;
        }
        case "combat-tactic": E.chooseCombatTactic(arg); break;
        case "challenge-nemesis": E.challengeNemesis(arg); break;
        case "bond-partner": E.bondPartner(arg); break;
        case "dual-cultivate": E.dualCultivate(); break;
        case "continue-endless": E.continueEndless(); break;
        case "buy-rp-perk": {
          const res = E.buyRpPerk(arg);
          toast(res.msg);
          break;
        }
        case "travel-region": E.travelRegion(arg); break;
        case "upgrade-abode": E.upgradeAbode(arg); break;
        case "challenge-prodigy": E.challengeProdigy(arg); break;

        // Modals
        case "codex-sub": codexSub = arg; render(); break;
        case "codex-rarity": codexRarity = arg; render(); break;
        case "codex-group": codexGroup = arg; render(); break;
        case "replay-seed":
          openModal = null;
          startDraft.seed = arg;
          E.returnToStart();
          toast(`Đã nạp Seed ${arg} vào Luân Hồi Điện!`);
          break;
        case "delete-tomb": E.deleteTomb(arg); break;
        case "copy-save": copyText(E.exportSaveCode(), "Đã sao chép Mã Lưu TTTK25!"); break;
        case "download-save": {
          const blob = new Blob([E.exportSaveCode()], { type:"text/plain;charset=utf-8" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = `trong_sinh_tu_tien_save.txt`;
          a.click();
          toast("Đã tải xuống tệp lưu .txt!");
          break;
        }
        case "import-save": {
          const ta = document.getElementById("saveImportTa");
          const res = E.importSaveCode(ta ? ta.value : "");
          toast(res.msg);
          if(res.ok){ openModal = null; render(); }
          break;
        }
        case "wipe-save":
          if(!wipeArmed){ wipeArmed = true; render(); }
          else { wipeArmed = false; openModal = null; startDraft.alloc = { can_cot:6, ngo_tinh:6, khi_van:6, tam_canh:5, co_duyen:5 }; startDraft.vows = []; startDraft.seed = ""; E.wipeAllSaves(); toast("Đã xóa toàn bộ dữ liệu lưu."); }
          break;
      }
    });

    // Input & Checkbox Delegation
    document.addEventListener("change", (e) => {
      if(e.target.id === "chkCeremony"){
        E.setSetting("ceremony", e.target.checked);
      } else if(e.target.getAttribute("data-action") === "toggle-auto-stop"){
        E.toggleAutoStop(e.target.getAttribute("data-arg"));
      }
    });

    document.addEventListener("input", (e) => {
      if(e.target.id === "inpName") startDraft.name = e.target.value;
      else if(e.target.id === "inpSeed") startDraft.seed = e.target.value;
      else if(e.target.id === "codexSearchInp"){ codexSearch = e.target.value; renderUtilityModal(); const i=document.getElementById("codexSearchInp"); if(i){i.focus(); i.selectionStart=i.selectionEnd=i.value.length;} }
    });

    // Nút Xuống Cuối Nhật Ký khi cuộn lên
    const ll = document.getElementById("logList");
    if(ll){
      ll.addEventListener("scroll", () => {
        const btn = document.getElementById("btnScrollBottom");
        if(!btn) return;
        const far = (ll.scrollHeight - ll.scrollTop - ll.clientHeight) > 140;
        btn.classList.toggle("hidden", !far);
      });
    }

    // Phím tắt PC (Space, F, B, 1-4, Esc)
    document.addEventListener("keydown", (e) => {
      if(["INPUT","TEXTAREA"].includes(document.activeElement.tagName)) return;

      if(TTTK.Ceremony && TTTK.Ceremony.isRunning()){
        if(e.key === "Escape"){ e.preventDefault(); TTTK.Ceremony.skip(); }
        else if(e.key === " " || e.key === "Enter"){
          const ft = document.getElementById("ceremonyFooter");
          if(ft && !ft.classList.contains("hidden")){ e.preventDefault(); TTTK.Ceremony.finish(); }
        }
        return;
      }

      if(e.key === "Escape" && openModal){ openModal = null; render(); return; }
      const S = E.getState();
      if(!S || S.dead || openModal || S.pendingModal) return;

      if(S.activeEvent && ["1","2","3","4","5"].includes(e.key)){
        const idx = Number(e.key) - 1;
        if(idx < S.activeEvent.choices.length){ e.preventDefault(); E.resolveEventChoice(idx); }
        return;
      }
      if(e.code === "Space" && !S.activeEvent){
        e.preventDefault();
        if(!E.getAutoState().running) E.advanceYear();
      } else if((e.key === "f" || e.key === "F") && !S.activeEvent){
        e.preventDefault(); E.toggleAuto();
      } else if((e.key === "b" || e.key === "B") && !S.activeEvent){
        const r = TTTK.REALMS[S.realm];
        if(S.tuvi >= r.need && !S.bottleneck){ e.preventDefault(); E.attemptBreakthrough(false); }
      }
    });
  }

  function init(){
    E.loadAll();
    E.setOnChange(render);
    bindEvents();
    render();
  }

  return { init, render };
})();

// Khởi chạy an toàn + Cứu hộ lỗi toàn cục
window.addEventListener("error", function(ev){
  const box = document.getElementById("rescueBanner");
  if(box){
    box.classList.remove("hidden");
    const msg = document.getElementById("rescueMsg");
    if(msg) msg.textContent = "Phát hiện lỗi chạy script: " + (ev.message || "Không xác định");
  }
});

document.addEventListener("DOMContentLoaded", function(){
  try{
    TTTK.UI.init();
  }catch(err){
    const box = document.getElementById("rescueBanner");
    if(box){
      box.classList.remove("hidden");
      const msg = document.getElementById("rescueMsg");
      if(msg) msg.textContent = "Lỗi khởi tạo: " + err.message;
    }
  }
});

})(window);
