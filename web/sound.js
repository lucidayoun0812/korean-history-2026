// 소리: 방마다 배경음악(영화음악풍 기악곡) + 전통 악기 느낌의 효과음
// 효과음은 파일 없이 Web Audio로 그때그때 만듭니다(가야금·장구·북·징·박).
// 1~2장(개항~일제강점기)은 가야금, 3~5장(광복~민주화)은 맑은 종·피아노 소리로 시대 느낌을 바꿉니다.
(function () {
  const PREF_KEY = "hwacheop.sound";
  const pref = Object.assign({ music: true, sfx: true }, JSON.parse(localStorage.getItem(PREF_KEY) || "{}"));
  const savePref = () => localStorage.setItem(PREF_KEY, JSON.stringify(pref));

  // 방별 배경음악: Kevin MacLeod (incompetech.com), CC BY 4.0
  const MUSIC = [
    { file: "m01", title: "Crusade" },            // 흥선대원군: 무겁고 비장한 금관
    { file: "m02", title: "Five Armies" },        // 전봉준: 몰아치는 봉기의 북소리
    { file: "m03", title: "Noble Race" },         // 안중근: 결연한 오케스트라
    { file: "m04", title: "Heroic Age" },         // 방정환: 밝고 씩씩한 행진
    { file: "m05", title: "Rynos Theme" },        // 유관순: 작게 시작해 크게 터지는 만세
    { file: "m06", title: "Hero Down" },          // 한하운: 슬프지만 꺾이지 않는
    { file: "m07", title: "Prelude and Action" }, // 윤봉길: 긴장이 쌓이는 현악
    { file: "m08", title: "Majestic Hills" },     // 김구: 광복의 웅장함과 분단의 그늘
    { file: "m09", title: "The Escalation" },     // 김주열: 점점 커지는 4·19의 물결
    { file: "m10", title: "Undaunted" },          // 전태일: 쿵쿵 울리는 공장과 굽히지 않는 마음
    { file: "m11", title: "Unity" },              // 이한열: 하나로 모이는 6월의 함성
    { file: "m12", title: "Long Road Ahead" },    // 김대중: 먼 길 끝의 희망
  ];
  const MUSIC_VOL = 0.32;

  let ctx = null, master = null, era = "old";
  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.8;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp); comp.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // ── 소리 재료 ──
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone(freq, t, { type = "sine", a = 0.005, d = 0.4, vol = 0.3, slide = 0, out = master } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + a + d);
    env(g, t, a, vol, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + 0.05);
  }
  let noiseBuf = null;
  function noise(t, { d = 0.2, vol = 0.3, type = "bandpass", freq = 1000, q = 1, a = 0.002 } = {}) {
    if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    env(g, t, a, vol, d); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + a + d + 0.05);
  }
  // 가야금: 빠르게 사라지는 배음 + 살짝 꺾이는 음
  function pluck(freq, t, vol = 0.22) {
    if (era === "old") {
      tone(freq, t, { type: "triangle", d: 0.9, vol });
      tone(freq * 2, t, { type: "sine", d: 0.35, vol: vol * 0.45 });
      tone(freq * 3.01, t, { type: "sine", d: 0.15, vol: vol * 0.25 });
      const o = ctx.createOscillator(), g = ctx.createGain(); // 농현(떨림)
      o.frequency.setValueAtTime(freq, t + 0.12); o.frequency.linearRampToValueAtTime(freq * 1.03, t + 0.3); o.frequency.linearRampToValueAtTime(freq, t + 0.5);
      env(g, t + 0.1, 0.02, vol * 0.3, 0.6); o.connect(g); g.connect(master); o.start(t + 0.1); o.stop(t + 0.8);
    } else { // 근현대: 맑은 종·피아노
      tone(freq, t, { type: "sine", d: 1.1, vol });
      tone(freq * 2, t, { type: "sine", d: 0.6, vol: vol * 0.3 });
      tone(freq * 4.2, t, { type: "sine", d: 0.25, vol: vol * 0.12 });
    }
  }
  const drum = (t, f = 110, vol = 0.6, d = 0.45) => { tone(f, t, { d, vol, slide: 0.45 }); noise(t, { d: 0.05, vol: vol * 0.25, freq: 900, q: 0.7 }); }; // 북·장구 '덩'
  const clap = (t, vol = 0.35) => { noise(t, { d: 0.05, vol: vol * 2.5, freq: 2200, q: 2 }); tone(1300, t, { d: 0.05, vol: vol * 0.8 }); }; // 박(나무 딱따기)
  function gong(t, vol = 0.35) { // 징: 서로 어긋난 배음이 길게 울림
    [1, 1.47, 2.02, 2.76, 3.9].forEach((m, k) => tone(118 * m, t, { a: 0.02, d: 3.2 - k * 0.45, vol: vol / (k + 1.3), slide: 0.985 }));
    noise(t, { d: 0.12, vol: vol * 0.3, freq: 600, q: 0.8 });
  }
  // 평조(궁상각치우) 음계
  const PENTA = [293.7, 329.6, 392.0, 440.0, 493.9, 587.3, 659.3, 784.0];

  const SFX = {
    tap()    { const t = ctx.currentTime; clap(t, 0.22); },
    pick()   { const t = ctx.currentTime; pluck(PENTA[2 + Math.floor(Math.random() * 4)], t, 0.18); },
    place()  { const t = ctx.currentTime; drum(t, 150, 0.35, 0.25); pluck(PENTA[Math.floor(Math.random() * 5)], t + 0.02, 0.12); },
    dial()   { const t = ctx.currentTime; clap(t, 0.15); },
    page()   { const t = ctx.currentTime; noise(t, { d: 0.35, vol: 0.12, type: "highpass", freq: 2500, a: 0.08 }); },
    hint()   { const t = ctx.currentTime; [0, 0.13].forEach(dt => tone(2300, t + dt, { d: 0.09, vol: 0.12, slide: 1.35 })); }, // 까치 소리
    correct(){ const t = ctx.currentTime; drum(t, 120, 0.5); [0, 2, 4, 5].forEach((n, k) => pluck(PENTA[n + 1], t + 0.08 + k * 0.09, 0.2)); clap(t + 0.45, 0.25); },
    wrong()  { const t = ctx.currentTime; drum(t, 90, 0.5, 0.35); drum(t + 0.16, 75, 0.45, 0.5); },     // 둥-둥
    stamp()  { const t = ctx.currentTime; drum(t, 70, 0.7, 0.4); clap(t, 0.3); },
    tiger()  { const t = ctx.currentTime; noise(t, { d: 0.9, vol: 0.35, type: "lowpass", freq: 260, q: 4, a: 0.15 }); tone(70, t, { a: 0.15, d: 0.8, vol: 0.25, slide: 0.7, type: "sawtooth" }); },
    gate()   { const t = ctx.currentTime; gong(t, 0.3); },
    clear()  { const t = ctx.currentTime; drum(t, 100, 0.6); drum(t + 0.22, 100, 0.6); gong(t + 0.45, 0.4); [0, 1, 2, 3, 4, 5, 7].forEach((n, k) => pluck(PENTA[n], t + 0.55 + k * 0.1, 0.2)); },
  };
  function sfx(name) { if (!pref.sfx || !ac()) return; try { SFX[name] && SFX[name](); } catch (e) { /* 소리 실패는 무시 */ } }

  // ── 배경음악 ──
  let bgm = null, current = -1;
  function fadeTo(a, vol, ms, then) { // 곡마다 따로 페이드(이전 곡이 꺼지는 중에 새 곡이 커져도 서로 방해하지 않게)
    clearInterval(a._fade);
    const start = a.volume, t0 = performance.now();
    a._fade = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      a.volume = Math.max(0, Math.min(1, start + (vol - start) * k));
      if (k >= 1) { clearInterval(a._fade); then && then(); }
    }, 40);
  }
  function startMusic(i) {
    current = i;
    era = (window.ROOMS && window.ROOMS[i] && window.ROOMS[i].ch >= 2) ? "new" : "old";
    if (!pref.music) return;
    stopMusic(true);
    const m = MUSIC[i]; if (!m) return;
    bgm = new Audio(`audio/bgm/${m.file}.mp3`);
    bgm.loop = true; bgm.volume = 0; bgm.preload = "auto";
    const p = bgm.play(); if (p && p.catch) p.catch(() => {});
    fadeTo(bgm, MUSIC_VOL, 1800);
  }
  function stopMusic(now) {
    const a = bgm; bgm = null; if (!a) return;
    if (now) { clearInterval(a._fade); a.pause(); return; }
    fadeTo(a, 0, 900, () => a.pause());
  }
  function duck(on) { if (bgm) fadeTo(bgm, on ? MUSIC_VOL * 0.35 : MUSIC_VOL, 400); }

  function toggle(kind) {
    pref[kind] = !pref[kind]; savePref();
    if (kind === "music") { if (pref.music && current >= 0) startMusic(current); else stopMusic(); }
    return pref[kind];
  }

  window.Sound = {
    sfx, startMusic, stopMusic: () => { current = -1; stopMusic(); }, duck, toggle,
    get music() { return pref.music; }, get effects() { return pref.sfx; },
    get nowPlaying() { return bgm && !bgm.paused ? { src: bgm.src.split("/").pop(), time: +bgm.currentTime.toFixed(1), volume: +bgm.volume.toFixed(2) } : null; },
    track: (i) => MUSIC[i],
  };
})();
