(function(global){
"use strict";
const TTTK = global.TTTK = global.TTTK || {};

TTTK.Audio = (function(){
  let ctx = null;
  let bgmTimer = null;
  let bgmEnabled = true;
  let sfxEnabled = true;
  let bgmRunning = false;
  let stepIdx = 0;

  // Thang âm Ngũ Cung cổ phong (D Pentatonic: D4, E4, F#4, A4, B4, D5, E5, F#5, A5)
  const NOTES = [293.66, 329.63, 369.99, 440.00, 493.88, 587.33, 659.25, 739.99, 880.00];
  const BASS  = [146.83, 164.81, 220.00, 196.00];
  const MOTIF = [0, 2, 3, 5, 4, 3, 2, 1, 0, 3, 5, 6, 5, 3, 2, 0];

  function ensureCtx(){
    try{
      const AC = global.AudioContext || global.webkitAudioContext;
      if(!AC) return null;
      if(!ctx) ctx = new AC();
      if(ctx.state === "suspended") ctx.resume();
      return ctx;
    }catch(_){ return null; }
  }

  function playPluck(freq, vol, dur, type){
    const c = ensureCtx();
    if(!c) return;
    try{
      const now = c.currentTime;
      const osc = c.createOscillator();
      const filter = c.createBiquadFilter();
      const gain = c.createGain();

      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, now);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(freq * 3.2, now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.1), now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }catch(_){}
  }

  function scheduleNextNote(){
    if(!bgmRunning || !bgmEnabled || document.hidden) return;
    const baseIdx = MOTIF[stepIdx % MOTIF.length];
    const jitter = Math.random() < 0.25 ? (Math.random() < 0.5 ? 1 : -1) : 0;
    const idx = Math.max(0, Math.min(NOTES.length - 1, baseIdx + jitter));
    playPluck(NOTES[idx], 0.038, 1.9, "triangle");

    // Đệm tiếng đàn trầm mỗi 4 phách
    if(stepIdx % 4 === 0){
      const bFreq = BASS[(stepIdx / 4) % BASS.length | 0];
      playPluck(bFreq, 0.028, 2.8, "sine");
    }
    stepIdx++;
    const delay = 1050 + Math.floor(Math.random() * 650);
    bgmTimer = setTimeout(scheduleNextNote, delay);
  }

  function startBgm(){
    if(!bgmEnabled || bgmRunning) return;
    if(!ensureCtx()) return;
    bgmRunning = true;
    clearTimeout(bgmTimer);
    scheduleNextNote();
  }

  function stopBgm(){
    bgmRunning = false;
    clearTimeout(bgmTimer);
    bgmTimer = null;
  }

  function syncSettings(settings){
    const s = settings || {};
    bgmEnabled = s.bgm !== false;
    sfxEnabled = s.sfx !== false;
    if(!bgmEnabled) stopBgm();
  }

  function playSfx(kind){
    if(!sfxEnabled) return;
    const c = ensureCtx();
    if(!c) return;
    try{
      const now = c.currentTime;
      if(kind === "breakthrough"){
        [392.0, 493.88, 587.33, 783.99].forEach((f, i) => {
          setTimeout(() => playPluck(f, 0.065, 0.85, "triangle"), i * 85);
        });
      } else if(kind === "thunder"){
        // Tiếng sấm rền bằng white noise qua bộ lọc thông thấp
        const bufSize = Math.floor(c.sampleRate * 0.65);
        const buf = c.createBuffer(1, bufSize, c.sampleRate);
        const data = buf.getChannelData(0);
        for(let i=0;i<bufSize;i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.38));
        const src = c.createBufferSource();
        src.buffer = buf;
        const filt = c.createBiquadFilter();
        filt.type = "lowpass";
        filt.frequency.setValueAtTime(950, now);
        filt.frequency.exponentialRampToValueAtTime(110, now + 0.6);
        const g = c.createGain();
        g.gain.setValueAtTime(0.14, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
        src.connect(filt); filt.connect(g); g.connect(c.destination);
        src.start(now);
      } else if(kind === "sword"){
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(1200, now);
        osc.frequency.exponentialRampToValueAtTime(280, now + 0.14);
        g.gain.setValueAtTime(0.045, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(g); g.connect(c.destination);
        osc.start(now); osc.stop(now + 0.17);
      } else if(kind === "pill"){
        playPluck(659.25, 0.055, 0.45, "sine");
        setTimeout(() => playPluck(880.0, 0.055, 0.55, "sine"), 90);
      }
    }catch(_){}
  }

  // Tự động kích hoạt BGM ở lần chạm đầu tiên của người chơi (chuẩn trình duyệt)
  function unlockOnce(){
    if(bgmEnabled && !bgmRunning) startBgm();
  }
  document.addEventListener("pointerdown", unlockOnce, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if(document.hidden){
      clearTimeout(bgmTimer);
    } else if(bgmRunning && bgmEnabled){
      scheduleNextNote();
    }
  });

  return { startBgm, stopBgm, syncSettings, playSfx };
})();

})(window);
