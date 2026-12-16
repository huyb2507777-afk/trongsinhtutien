(function(global){
"use strict";
const TTTK = global.TTTK = global.TTTK || {};

// ============================================================
// NGHI THỨC NHẬP THẾ — CANVAS 60FPS + WEB AUDIO NGŨ CUNG
// ============================================================
TTTK.Ceremony = (function(){
  let rafId = null;
  let timers = [];
  let running = false;
  let speed = 1;
  let soundOn = true;
  let onCompleteCb = null;
  let payload = null;
  let particles = [];
  let shockwaves = [];
  let angle = 0;
  let audioCtx = null;

  function playTone(freq, dur, type, vol){
    if(!soundOn) return;
    try{
      const AC = global.AudioContext || global.webkitAudioContext;
      if(!AC) return;
      if(!audioCtx) audioCtx = new AC();
      if(audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(vol || 0.06, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    }catch(_){}
  }

  // Thang âm Ngũ Cung (Cung-Thương-Giốc-Chủy-Vũ)
  const PENTA = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3];
  function playRarityChime(rarity){
    const tier = (TTTK.RARITY[rarity] || {tier:1}).tier;
    if(tier >= 6){ // Chu Sa (Đỏ)
      playTone(392, 0.45, "triangle", 0.09);
      setTimeout(()=>playTone(523.3, 0.55, "triangle", 0.09), 90);
      setTimeout(()=>playTone(659.3, 0.75, "sine", 0.10), 190);
    } else if(tier >= 5){ // Cam Kim
      playTone(329.6, 0.38, "triangle", 0.08);
      setTimeout(()=>playTone(523.3, 0.50, "sine", 0.08), 100);
    } else {
      playTone(PENTA[Math.min(PENTA.length-1, tier+1)], 0.25, "sine", 0.05);
    }
  }

  function spawnBurst(color, count){
    const cv = document.getElementById("ceremonyCanvas");
    if(!cv) return;
    const cx = cv.width / 2, cy = cv.height / 2;
    shockwaves.push({ x:cx, y:cy, r:16, maxR:Math.min(cv.width, cv.height)*0.55, color:color, alpha:0.9 });
    for(let i=0;i<(count||28);i++){
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 4.5;
      particles.push({
        x:cx, y:cy, vx:Math.cos(a)*spd, vy:Math.sin(a)*spd,
        size: 1.8 + Math.random()*3.2, color:color, alpha:1, burst:true
      });
    }
  }

  function startCanvas(){
    const cv = document.getElementById("ceremonyCanvas");
    if(!cv) return;
    const ctx = cv.getContext("2d");
    function resize(){
      cv.width = window.innerWidth;
      cv.height = window.innerHeight;
    }
    resize();
    particles = [];
    shockwaves = [];
    for(let i=0;i<42;i++){
      particles.push({
        x: Math.random()*cv.width,
        y: Math.random()*cv.height,
        vx: (Math.random()-0.5)*0.3,
        vy: -0.35 - Math.random()*0.8,
        size: 1.2 + Math.random()*2.2,
        color: Math.random() < 0.35 ? "#e0a952" : "#d8ccb4",
        alpha: 0.25 + Math.random()*0.45,
        burst: false
      });
    }

    function frame(){
      if(!running) return;
      if(cv.width !== window.innerWidth || cv.height !== window.innerHeight) resize();
      const w = cv.width, h = cv.height, cx = w/2, cy = h/2;
      ctx.clearRect(0, 0, w, h);

      // Nền mực trầm ấm
      const bg = ctx.createRadialGradient(cx, cy, 30, cx, cy, Math.max(w, h)*0.7);
      bg.addColorStop(0, "rgba(44, 34, 24, 0.92)");
      bg.addColorStop(1, "rgba(18, 14, 11, 0.97)");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Thiên Cơ Bàn xoay chậm
      angle += 0.004 * speed;
      const R = Math.min(w, h) * 0.30;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.strokeStyle = "rgba(214, 174, 102, 0.22)";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, R*0.78, 0, Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, R*0.42, 0, Math.PI*2); ctx.stroke();
      // 8 Phương Bát Quái
      for(let i=0;i<8;i++){
        const a = i * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a)*R*0.42, Math.sin(a)*R*0.42);
        ctx.lineTo(Math.cos(a)*R, Math.sin(a)*R);
        ctx.stroke();
      }
      ctx.restore();

      // Vòng xoay ngược bên trong
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-angle * 1.45);
      ctx.strokeStyle = "rgba(179, 58, 43, 0.22)";
      ctx.setLineDash([6, 8]);
      ctx.beginPath(); ctx.arc(0, 0, R*0.60, 0, Math.PI*2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Sóng xung kích
      for(let i=shockwaves.length-1; i>=0; i--){
        const sw = shockwaves[i];
        sw.r += 5.5 * speed;
        sw.alpha -= 0.022 * speed;
        if(sw.alpha <= 0){ shockwaves.splice(i,1); continue; }
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI*2); ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Hạt linh khí & hạt nổ
      for(let i=particles.length-1; i>=0; i--){
        const p = particles[i];
        p.x += p.vx * speed;
        p.y += p.vy * speed;
        if(p.burst){
          p.alpha -= 0.018 * speed;
          if(p.alpha <= 0){ particles.splice(i,1); continue; }
        } else {
          if(p.y < -10){ p.y = h + 10; p.x = Math.random()*w; }
          if(p.x < -10) p.x = w + 10;
          if(p.x > w + 10) p.x = -10;
        }
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI*2); ctx.fill();
        ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(frame);
    }
    rafId = requestAnimationFrame(frame);
  }

  function clearTimers(){
    timers.forEach(t => clearTimeout(t));
    timers = [];
  }

  function schedule(fn, ms){
    const id = setTimeout(fn, Math.round(ms / speed));
    timers.push(id);
    return id;
  }

  function esc(s){
    return String(s == null ? "" : s).replace(/[&<>"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
  }

  function renderRootElemBadges(elems){
    if(!elems || !elems.length) return "";
    if(elems.length >= 9) return `<div class="cer-elem-row"><span class="elem-tag" style="color:#ff8c7a;border-color:#d45242">✦ Cửu Hệ Hỗn Độn (Hợp Mọi Hệ)</span></div>`;
    return `<div class="cer-elem-row">${elems.map(id => {
      const el = TTTK.ELEMENTS[id];
      return el ? `<span class="elem-tag" style="color:${el.color};border-color:${el.color}">Hệ ${esc(el.name)}</span>` : "";
    }).join("")}</div>`;
  }

  function showSummaryNow(){
    clearTimers();
    if(!payload) return;
    const stage = document.getElementById("ceremonyStage");
    const footer = document.getElementById("ceremonyFooter");
    const root = TTTK.getById(TTTK.SPIRIT_ROOTS, payload.rootId);
    const rootR = TTTK.RARITY[root.rarity];
    const tObjs = payload.talents.map(id => TTTK.getById(TTTK.TALENTS, id)).filter(Boolean);
    const fusions = payload.fusions || [];

    stage.innerHTML = `
      <div class="cer-step-title">THIÊN MỆNH KHAI KIẾP — ĐẠO THỂ ĐÃ ĐỊNH</div>
      <div class="cer-seed-line">Mã Seed: <strong>${esc(payload.seed)}</strong> • Đạo Hiệu: <strong>${esc(payload.name)}</strong></div>
      <div class="cer-root-box cer-revealed" style="border-color:${rootR.color}">
        <div class="cer-root-label">LINH CĂN THIÊN PHÚ</div>
        <div class="cer-root-name" style="color:${rootR.color}">${esc(root.name)}</div>
        ${renderRootElemBadges(payload.rootElems)}
        <div class="cer-root-desc">${esc(root.desc)}</div>
        <span class="cer-stamp">ĐÃ ĐỊNH</span>
      </div>
      <div class="cer-talents-grid">
        ${tObjs.map(t => {
          const r = TTTK.RARITY[t.rarity];
          return `<div class="cer-tcard cer-revealed" style="border-color:${r.color};background:${r.bg}">
            <div class="cer-tcard-head">
              <span class="cer-badge" style="color:${r.color};border-color:${r.color}">${esc(r.name.split(" ")[0])}</span>
              <span class="cer-group">${esc((TTTK.GROUP_LABELS[t.group]||"").split(" ")[0])}</span>
            </div>
            <div class="cer-tcard-name" style="color:${r.color}">${esc(t.name)}</div>
            <div class="cer-tcard-desc">${esc(t.desc)}</div>
          </div>`;
        }).join("")}
      </div>
      ${fusions.length ? `
        <div class="cer-fusion-box">
          <div class="cer-fusion-title">★ ẤN CỘNG HƯỞNG BIẾN DỊ ĐỎ KÍCH HOẠT ★</div>
          ${fusions.map(f => `<div><strong>${esc(f.name)}</strong> — ${esc(f.desc)}</div>`).join("")}
        </div>
      ` : ""}
    `;
    footer.classList.remove("hidden");
  }

  function play(data, onComplete){
    payload = data;
    onCompleteCb = onComplete;
    running = true;
    clearTimers();
    if(rafId){ cancelAnimationFrame(rafId); rafId = null; }

    const overlay = document.getElementById("ceremonyOverlay");
    const stage = document.getElementById("ceremonyStage");
    const footer = document.getElementById("ceremonyFooter");
    const speedBtn = document.getElementById("cerSpeedBtn");
    const soundBtn = document.getElementById("cerSoundBtn");
    if(speedBtn) speedBtn.textContent = `Tốc độ: ${speed}x`;
    if(soundBtn) soundBtn.textContent = soundOn ? "Âm: Bật" : "Âm: Tắt";

    overlay.classList.remove("hidden");
    footer.classList.add("hidden");
    startCanvas();

    const root = TTTK.getById(TTTK.SPIRIT_ROOTS, data.rootId);
    const rootR = TTTK.RARITY[root.rarity];
    const tObjs = data.talents.map(id => TTTK.getById(TTTK.TALENTS, id)).filter(Boolean);
    const fusions = data.fusions || [];

    // Bước 1: Khai Mở Luân Hồi
    playTone(261.6, 0.35, "sine", 0.06);
    stage.innerHTML = `
      <div class="cer-step-title">BƯỚC I • KHAI MỞ LUÂN HỒI</div>
      <div class="cer-seed-line">Thiên Cơ Bàn chuyển động — Mã Seed: <strong>${esc(data.seed)}</strong></div>
      <div class="cer-root-box" id="cerRootBox">
        <div class="cer-root-label">ĐANG TỤ LINH TRẮC CĂN...</div>
        <div class="cer-root-name" id="cerRootReel">???</div>
        <div id="cerRootElems"></div>
        <div class="cer-root-desc" id="cerRootDesc">Gieo quẻ ngũ hành tìm bản mệnh linh căn</div>
      </div>
      <div class="cer-talents-grid" id="cerTalentGrid">
        <div class="cer-tcard cer-hidden" id="cerT0"><div class="cer-tcard-name">Quẻ Thứ Nhất</div></div>
        <div class="cer-tcard cer-hidden" id="cerT1"><div class="cer-tcard-name">Quẻ Thứ Hai</div></div>
        <div class="cer-tcard cer-hidden" id="cerT2"><div class="cer-tcard-name">Quẻ Thứ Ba</div></div>
      </div>
      <div id="cerFusionSlot"></div>
    `;

    // Bước 2: Cuộn 8 Linh Căn giảm tốc
    const reelEl = document.getElementById("cerRootReel");
    let step = 0;
    const totalTicks = 12;
    function tickReel(){
      if(!running) return;
      if(step < totalTicks){
        const rItem = TTTK.SPIRIT_ROOTS[step % TTTK.SPIRIT_ROOTS.length];
        if(reelEl){
          reelEl.textContent = rItem.name;
          reelEl.style.color = TTTK.RARITY[rItem.rarity].color;
        }
        playTone(PENTA[step % 5], 0.08, "sine", 0.03);
        step++;
        schedule(tickReel, 65 + step * 16);
      } else {
        const box = document.getElementById("cerRootBox");
        const desc = document.getElementById("cerRootDesc");
        if(box){
          box.classList.add("cer-revealed");
          box.style.borderColor = rootR.color;
          const st = document.createElement("span");
          st.className = "cer-stamp"; st.textContent = "ĐÃ ĐỊNH";
          box.appendChild(st);
          if(rootR.tier >= 5){ box.classList.add("cer-shake"); spawnBurst(rootR.color, 36); }
          else spawnBurst("#d6ae66", 16);
        }
        if(reelEl){ reelEl.textContent = root.name; reelEl.style.color = rootR.color; }
        const reSlot = document.getElementById("cerRootElems");
        if(reSlot) reSlot.innerHTML = renderRootElemBadges(data.rootElems);
        if(desc) desc.textContent = root.desc;
        playRarityChime(root.rarity);

        // Bước 3: Lật từng thẻ trong 3 Thiên Phú
        tObjs.forEach((t, idx) => {
          schedule(() => {
            if(!running) return;
            const card = document.getElementById("cerT" + idx);
            if(!card) return;
            const r = TTTK.RARITY[t.rarity];
            card.classList.remove("cer-hidden");
            card.classList.add("cer-revealed");
            card.style.borderColor = r.color;
            card.style.background = r.bg;
            card.innerHTML = `
              <div class="cer-tcard-head">
                <span class="cer-badge" style="color:${r.color};border-color:${r.color}">${esc(r.name.split(" ")[0])}</span>
                <span class="cer-group">${esc((TTTK.GROUP_LABELS[t.group]||"").split(" ")[0])}</span>
              </div>
              <div class="cer-tcard-name" style="color:${r.color}">${esc(t.name)}</div>
              <div class="cer-tcard-desc">${esc(t.desc)}</div>
            `;
            playRarityChime(t.rarity);
            if(r.tier >= 5){
              card.classList.add("cer-shake");
              spawnBurst(r.color, r.tier >= 6 ? 48 : 30);
            } else {
              spawnBurst(r.color, 12);
            }
          }, 550 + idx * 620);
        });

        // Bước 4: Ấn Cộng Hưởng Biến Dị Đỏ (nếu có) & hiện nút Nhập Thế
        schedule(() => {
          if(!running) return;
          if(fusions.length){
            const slot = document.getElementById("cerFusionSlot");
            if(slot){
              slot.innerHTML = `<div class="cer-fusion-box cer-shake">
                <div class="cer-fusion-title">★ ẤN CỘNG HƯỞNG BIẾN DỊ ĐỎ KÍCH HOẠT ★</div>
                ${fusions.map(f => `<div><strong>${esc(f.name)}</strong> — ${esc(f.desc)}</div>`).join("")}
              </div>`;
            }
            spawnBurst("#b33a2b", 55);
            playRarityChime("red");
          }
          const ft = document.getElementById("ceremonyFooter");
          if(ft) ft.classList.remove("hidden");
        }, 550 + tObjs.length * 620 + 300);
      }
    }
    schedule(tickReel, 480);
  }

  function skip(){
    if(!running) return;
    showSummaryNow();
  }

  function toggleSpeed(){
    speed = speed === 1 ? 2 : 1;
    const btn = document.getElementById("cerSpeedBtn");
    if(btn) btn.textContent = `Tốc độ: ${speed}x`;
  }

  function toggleSound(){
    soundOn = !soundOn;
    const btn = document.getElementById("cerSoundBtn");
    if(btn) btn.textContent = soundOn ? "Âm: Bật" : "Âm: Tắt";
  }

  function finish(){
    if(!running) return;
    running = false;
    clearTimers();
    if(rafId) cancelAnimationFrame(rafId);
    rafId = null;
    const overlay = document.getElementById("ceremonyOverlay");
    if(overlay) overlay.classList.add("hidden");
    const cb = onCompleteCb;
    onCompleteCb = null;
    if(typeof cb === "function") cb();
  }

  return {
    play, skip, finish, toggleSpeed, toggleSound,
    isRunning: () => running
  };
})();

})(window);
