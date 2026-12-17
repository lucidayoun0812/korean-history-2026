// 방 화면: 인물 인사 → 퀴즈 3개 → 호랑이의 연결 고리 질문 → 통과
// 지도(app.js)가 window.Room.open(번호, 다시하기여부)로 부릅니다.
(function () {
  const DATA = window.ROOM_DATA;
  const REVIEW_KEY = "hwacheop.review";
  const HINT_KEY = "hwacheop.hints";
  const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const S = (n) => window.Sound && window.Sound.sfx(n);
  const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  let overlay, roomIdx, step, onDone;

  function open(i, opts = {}) {
    roomIdx = i; step = 0; onDone = opts.onDone;
    close(true);
    overlay = el(`<div class="room" role="dialog" aria-modal="true" aria-label="${i + 1}번 방"></div>`);
    document.body.appendChild(overlay);
    document.body.classList.add("in-room");
    window.Sound && window.Sound.startMusic(i);
    render();
  }

  function close(silent) {
    if (overlay) { overlay.remove(); window.Sound && window.Sound.stopMusic(); }
    overlay = null;
    document.body.classList.remove("in-room");
    if (!silent && onDone) onDone(false);
  }

  // 0 인사, 1~3 퀴즈, 4 연결 고리, 5 통과
  const STEPS = ["인사", "문제 1", "문제 2", "문제 3", "연결 고리", "통과"];

  function frame(inner) {
    const r = DATA[roomIdx], meta = window.ROOMS[roomIdx];
    overlay.innerHTML = "";
    const top = el(`
      <header class="room-top">
        <button class="room-back" type="button">← 병풍 지도로</button>
        <div class="room-name"><span class="chap" style="--c:${window.CHAPTERS[meta.ch].color}">${window.CHAPTERS[meta.ch].name}</span>
          <b>${roomIdx + 1}번 방 · ${meta.title}</b></div>
        <div class="sound-ctl">
          <button type="button" class="snd" data-snd="music" aria-pressed="${window.Sound?.music}">♪ 음악</button>
          <button type="button" class="snd" data-snd="sfx" aria-pressed="${window.Sound?.effects}">효과음</button>
          ${window.Sound ? `<small class="now-playing">${esc(window.Sound.track(roomIdx).title)} · Kevin MacLeod (CC BY 4.0)</small>` : ""}
        </div>
        <ol class="steps">${STEPS.map((s, k) => `<li class="${k < step ? "past" : k === step ? "now" : ""}">${s}</li>`).join("")}</ol>
      </header>`);
    top.querySelector(".room-back").onclick = () => close();
    top.querySelectorAll("[data-snd]").forEach(b => b.onclick = () => { const on = window.Sound.toggle(b.dataset.snd); b.setAttribute("aria-pressed", on); if (on) S("tap"); });
    overlay.appendChild(top);
    const body = el(`<main class="room-body"></main>`);
    body.appendChild(inner);
    overlay.appendChild(body);
    overlay.scrollTop = 0;
    const f = body.querySelector("h2, .focus-first"); if (f) { f.setAttribute("tabindex", "-1"); f.focus({ preventScroll: true }); }
  }

  function render() {
    if (step === 0) return intro();
    if (step <= 3) return quiz(DATA[roomIdx].quizzes[step - 1]);
    if (step === 4) return bridge();
    return clear();
  }
  function next() { step++; S("page"); render(); }

  // ───── 인사 ─────
  function intro() {
    const r = DATA[roomIdx], p = r.person, meta = window.ROOMS[roomIdx];
    const lines = r.story;
    const box = el(`
      <section class="intro">
        <figure class="portrait" data-name="${esc(p.name)}"><img src="img/people/${p.img}.webp" alt="${esc(p.name)} 그림" onerror="this.parentNode.classList.add('missing')"></figure>
        <div class="speech">
          <p class="who"><b>${esc(p.name)}</b><span>${esc(p.role)}</span></p>
          <h2 class="greet">${esc(r.greeting)}</h2>
          <div class="lines"></div>
          <ul class="kw">${meta.keys.split(" · ").map(k => `<li>${esc(k)}</li>`).join("")}</ul>
          <div class="intro-actions">
            <button class="btn ghost" type="button" data-all>한 번에 보기</button>
            <button class="btn" type="button" data-next>다음 이야기 ▶</button>
          </div>
        </div>
      </section>`);
    const holder = box.querySelector(".lines"), nextBtn = box.querySelector("[data-next]"), allBtn = box.querySelector("[data-all]");
    let shown = 0;
    const show = () => {
      holder.appendChild(el(`<p class="line">${esc(lines[shown])}</p>`));
      if (shown) S("pick");
      shown++;
      if (shown >= lines.length) { nextBtn.textContent = "문제 풀러 가기 ▶"; allBtn.hidden = true; }
    };
    show();
    nextBtn.onclick = () => shown < lines.length ? show() : next();
    allBtn.onclick = () => { while (shown < lines.length) show(); };
    frame(box);
  }

  // ───── 퀴즈 공통 ─────
  function quiz(q) {
    const p = DATA[roomIdx].person;
    let wrong = 0, hintLevel = 0;
    const box = el(`
      <section class="quiz">
        <div class="scroll-card">
          <div class="rod top"></div>
          <div class="paper">
            <p class="q-tag">${typeName(q.type)} · ${step} / 3</p>
            <h2 class="q-text">${esc(q.prompt)}</h2>
            <div class="q-area"></div>
            <div class="feedback" aria-live="polite"></div>
            <div class="q-actions">
              <button class="btn ghost" type="button" data-hint>까순이에게 힌트 듣기 (0/3)</button>
              <button class="btn" type="button" data-check>확인</button>
            </div>
          </div>
          <div class="rod bottom"></div>
        </div>
        <aside class="side-guide">
          <span class="avatar" role="img" aria-label="${esc(p.name)}" style="background-image:url(img/people/${p.img}.webp),url(img/char-magpie.webp);background-position:${p.face},center;background-size:${p.zoom||"280%"} auto,cover"></span>
          <p><b>${esc(p.name)}</b> ${esc(p.cheer)}</p>
          <div class="hint-box" aria-live="polite"></div>
        </aside>
      </section>`);
    const area = box.querySelector(".q-area"), fb = box.querySelector(".feedback");
    const hintBtn = box.querySelector("[data-hint]"), checkBtn = box.querySelector("[data-check]");
    const hintBox = box.querySelector(".hint-box");
    const widget = WIDGETS[q.type](q, area);

    hintBtn.onclick = () => {
      if (hintLevel >= 3) return;
      hintLevel++; S("hint");
      const msg = hintLevel <= 2 ? q.hints[hintLevel - 1] : widget.narrow();
      hintBox.appendChild(el(`<p class="hint"><img src="img/char-magpie.webp" alt=""><span><b>까순이 ${hintLevel}단계</b> ${esc(msg)}</span></p>`));
      hintBtn.textContent = `까순이에게 힌트 듣기 (${hintLevel}/3)`;
      if (hintLevel >= 3) hintBtn.disabled = true;
      const used = JSON.parse(localStorage.getItem(HINT_KEY) || "{}");
      used[`${roomIdx + 1}-${step}`] = hintLevel; localStorage.setItem(HINT_KEY, JSON.stringify(used));
    };

    checkBtn.onclick = () => {
      if (checkBtn.dataset.done) return next();
      const res = widget.check();
      if (res === null) { S("tap"); fb.className = "feedback warn"; fb.textContent = "아직 답을 다 고르지 않았어요."; return; }
      if (res) {
        S("correct"); window.Sound && window.Sound.duck(true); setTimeout(() => window.Sound && window.Sound.duck(false), 1600);
        fb.className = "feedback ok";
        fb.innerHTML = `<span class="stamp">通</span><span><b>맞았어요!</b> ${esc(q.explanation)} <a href="${window.SOURCE_URL}" target="_blank" rel="noopener">우리역사넷에서 더 알아보기</a></span>`;
        widget.lock();
        checkBtn.textContent = step < 3 ? "다음 문제 ▶" : "문지기에게 가기 ▶";
        checkBtn.dataset.done = "1";
        hintBtn.disabled = true;
      } else {
        wrong++; S("wrong");
        box.querySelector(".scroll-card").classList.remove("shake"); void box.offsetWidth; box.querySelector(".scroll-card").classList.add("shake");
        fb.className = "feedback no";
        if (wrong >= 2) {
          fb.innerHTML = `<b>해설 카드</b> ${esc(q.explanation)} <br><small>이 문제는 마지막 방의 복습 문제로 다시 만나요. 해설을 읽고 한 번 더 도전해 보세요.</small>`;
          const rev = new Set(JSON.parse(localStorage.getItem(REVIEW_KEY) || "[]"));
          rev.add(`${roomIdx + 1}-${step}`); localStorage.setItem(REVIEW_KEY, JSON.stringify([...rev]));
        } else {
          fb.textContent = "앗, 문이 덜컹거려요. 다시 생각해 볼까요? 힌트를 들어도 좋아요. (점수는 깎이지 않아요)";
        }
      }
    };
    frame(box);
  }
  const typeName = (t) => ({ choice: "반닫이 서랍 고르기", order: "병풍 순서 맞추기", match: "끈으로 짝 잇기", lock: "자물쇠 열기" }[t]);

  // ───── 유형별 위젯 ─────
  const WIDGETS = {
    choice(q, area) {
      const order = shuffle(q.options.map((_, k) => k));
      let picked = null;
      const wrap = el(`<div class="drawers" role="radiogroup"></div>`);
      order.forEach((k, n) => {
        const b = el(`<button type="button" class="drawer" role="radio" aria-checked="false" data-k="${k}"><span class="knob">${"가나다라마"[n]}</span>${esc(q.options[k])}</button>`);
        b.onclick = () => { if (wrap.dataset.locked) return; wrap.querySelectorAll(".drawer").forEach(d => { d.classList.remove("on"); d.setAttribute("aria-checked", "false"); }); b.classList.add("on"); b.setAttribute("aria-checked", "true"); picked = k; S("pick"); };
        wrap.appendChild(b);
      });
      area.appendChild(wrap);
      return {
        check: () => picked === null ? null : picked === q.answer,
        narrow: () => {
          const wrongs = shuffle([...wrap.querySelectorAll(".drawer")].filter(d => +d.dataset.k !== q.answer)).slice(0, q.options.length - 2);
          wrongs.forEach(d => { d.disabled = true; d.classList.add("gone"); d.classList.remove("on"); if (+d.dataset.k === picked) picked = null; });
          return "서랍 두 개만 남겨 두었어요. 둘 중 하나예요!";
        },
        lock: () => { wrap.dataset.locked = 1; wrap.querySelector(`[data-k="${q.answer}"]`).classList.add("right"); },
      };
    },

    order(q, area) {
      // 탭해서 차례로 놓기 (끌어놓기 대신 태블릿에서 확실히 되는 방식)
      const pool = shuffle(q.items.map((t, k) => ({ t, k })));
      const placed = [];
      const wrap = el(`<div class="order">
        <ol class="panels">${q.items.map((_, n) => `<li class="slot" data-n="${n}"><span class="num">${n + 1}</span><span class="txt">빈 폭</span></li>`).join("")}</ol>
        <p class="sub">아래 카드를 일어난 차례대로 눌러 병풍에 끼우세요. 끼운 폭을 누르면 빠져요.</p>
        <div class="cards"></div></div>`);
      const cards = wrap.querySelector(".cards"), slots = wrap.querySelectorAll(".slot");
      const draw = () => {
        slots.forEach((s, n) => { const it = placed[n]; s.classList.toggle("filled", !!it); s.querySelector(".txt").textContent = it ? it.t : "빈 폭"; });
        cards.innerHTML = "";
        pool.filter(p => !placed.includes(p)).forEach(p => {
          const b = el(`<button type="button" class="card">${esc(p.t)}</button>`);
          b.onclick = () => { if (wrap.dataset.locked) return; placed.push(p); S("place"); draw(); };
          cards.appendChild(b);
        });
      };
      slots.forEach((s, n) => s.onclick = () => { if (wrap.dataset.locked || !placed[n] || placed[n].fixed) return; placed.splice(n); S("tap"); draw(); });
      draw(); area.appendChild(wrap);
      return {
        check: () => placed.length < q.items.length ? null : placed.every((p, n) => p.k === n),
        narrow: () => {
          placed.length = 0; const first = pool.find(p => p.k === 0); first.fixed = true; placed.push(first); draw();
          return `첫 번째 폭은 「${q.items[0]}」이에요. 제가 끼워 두었어요.`;
        },
        lock: () => { wrap.dataset.locked = 1; wrap.classList.add("right"); },
      };
    },

    match(q, area) {
      const lefts = q.pairs.map((p, k) => ({ t: p[0], k })), rights = shuffle(q.pairs.map((p, k) => ({ t: p[1], k })));
      const links = {}; // 왼쪽 k → 오른쪽 k
      let sel = null;
      const COLORS = ["#B8432F", "#2F5D7C", "#55734A", "#8A5A2B"];
      const wrap = el(`<div class="match">
        <div class="col left">${lefts.map(l => `<button type="button" class="tag" data-l="${l.k}">${esc(l.t)}</button>`).join("")}</div>
        <div class="col right">${rights.map(r => `<button type="button" class="scroll-tag" data-r="${r.k}">${esc(r.t)}</button>`).join("")}</div>
        <p class="sub">왼쪽을 누른 뒤 짝이 되는 오른쪽 두루마리를 누르세요. 같은 색 끈이 이어져요.</p></div>`);
      const paint = () => {
        wrap.querySelectorAll("[data-l]").forEach(b => { const k = +b.dataset.l; const c = links[k] != null ? COLORS[k % 4] : ""; b.style.setProperty("--tie", c); b.classList.toggle("tied", links[k] != null); b.classList.toggle("sel", sel === k); });
        wrap.querySelectorAll("[data-r]").forEach(b => { const rk = +b.dataset.r; const lk = Object.keys(links).find(l => links[l] === rk); b.style.setProperty("--tie", lk != null ? COLORS[lk % 4] : ""); b.classList.toggle("tied", lk != null); });
      };
      wrap.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { if (wrap.dataset.locked) return; const k = +b.dataset.l; if (links[k] != null && !links[k + "f"]) delete links[k]; sel = k; S("tap"); paint(); });
      wrap.querySelectorAll("[data-r]").forEach(b => b.onclick = () => {
        if (wrap.dataset.locked || sel === null) return;
        const rk = +b.dataset.r;
        Object.keys(links).forEach(l => { if (links[l] === rk && !links[l + "f"]) delete links[l]; });
        if (Object.values(links).includes(rk)) return;
        links[sel] = rk; sel = null; S("place"); paint();
      });
      area.appendChild(wrap); paint();
      return {
        check: () => lefts.some(l => links[l.k] == null) ? null : lefts.every(l => links[l.k] === l.k),
        narrow: () => { Object.keys(links).forEach(k => delete links[k]); links[0] = 0; links["0f"] = true; paint(); return `「${q.pairs[0][0]}」의 짝은 「${q.pairs[0][1]}」이에요. 제가 이어 두었어요.`; },
        lock: () => { wrap.dataset.locked = 1; wrap.classList.add("right"); },
      };
    },

    lock(q, area) {
      const n = q.answer.length;
      const vals = Array(n).fill(0);
      const wrap = el(`<div class="padlock"><div class="dials">${vals.map((_, k) => `
        <div class="dial"><button type="button" aria-label="${k + 1}번째 숫자 올리기" data-up="${k}">▲</button><output data-v="${k}">0</output><button type="button" aria-label="${k + 1}번째 숫자 내리기" data-dn="${k}">▼</button></div>`).join("")}</div>
        <div class="shackle" aria-hidden="true"></div>
        <label class="sub">숫자판을 돌리거나, 바로 입력하세요: <input inputmode="numeric" maxlength="${n}" class="direct" aria-label="자물쇠 번호 입력"></label></div>`);
      const out = (k) => wrap.querySelector(`[data-v="${k}"]`);
      const fixed = new Set();
      const set = (k, v) => { if (fixed.has(k)) return; vals[k] = (v + 10) % 10; out(k).textContent = vals[k]; };
      wrap.querySelectorAll("[data-up]").forEach(b => b.onclick = () => { if (!wrap.dataset.locked) { set(+b.dataset.up, vals[+b.dataset.up] + 1); S("dial"); } });
      wrap.querySelectorAll("[data-dn]").forEach(b => b.onclick = () => { if (!wrap.dataset.locked) { set(+b.dataset.dn, vals[+b.dataset.dn] - 1); S("dial"); } });
      const direct = wrap.querySelector(".direct");
      direct.oninput = () => { S("dial"); direct.value = direct.value.replace(/\D/g, ""); [...direct.value].forEach((d, k) => set(k, +d)); };
      // 처음엔 '18', '19' 같은 앞자리를 맞추기 쉽게 1로 시작
      set(0, 1);
      area.appendChild(wrap);
      return {
        check: () => vals.join("") === q.answer,
        narrow: () => { [0, 1].forEach(k => { fixed.delete(k); set(k, +q.answer[k]); fixed.add(k); out(k).classList.add("fixed"); }); return `앞의 두 자리 「${q.answer.slice(0, 2)}」는 제가 맞춰 두었어요.`; },
        lock: () => { wrap.dataset.locked = 1; wrap.classList.add("open"); },
      };
    },
  };

  // ───── 연결 고리 (문지기 호랑이) ─────
  function bridge() {
    const b = DATA[roomIdx].bridge;
    let wrong = 0;
    const box = el(`
      <section class="bridge">
        <figure class="tiger"><img src="img/char-tiger.webp" alt="문지기 호랑이"></figure>
        <div class="gate">
          <p class="who"><b>문지기 호랑이</b><span>다음 방으로 가는 문</span></p>
          <h2>어흥! 이 문을 지나려면 내 물음에 답해야 하지. ${esc(b.prompt)}</h2>
          <div class="opts">${b.options.map((o, k) => `<button type="button" class="btn opt" data-k="${k}">${esc(o)}</button>`).join("")}</div>
          <p class="feedback" aria-live="polite"></p>
        </div>
      </section>`);
    const fb = box.querySelector(".feedback");
    setTimeout(() => S("tiger"), 250);
    box.querySelectorAll(".opt").forEach(o => o.onclick = () => {
      if (+o.dataset.k === b.answer) {
        box.classList.add("passed"); S("gate");
        fb.className = "feedback ok";
        fb.innerHTML = `<span class="stamp">通</span><span>허허, 맞았구나! 길을 비켜 주마. <b>두루마리에 화살표가 그려졌어요:</b> ${esc(b.link)}</span>`;
        box.querySelectorAll(".opt").forEach(x => x.disabled = true);
        const go = el(`<button type="button" class="btn big">문 열고 나가기 ▶</button>`);
        go.onclick = next; box.querySelector(".gate").appendChild(go); go.focus();
      } else {
        wrong++; S("wrong"); o.disabled = true; o.classList.add("gone");
        fb.className = "feedback no";
        fb.textContent = wrong >= 2 ? "힌트를 주지. 바로 앞 방에서 들은 이야기의 끝, 그다음에 일어난 일이란다." : "어흥, 아니야! 다시 생각해 보렴.";
      }
    });
    frame(box);
  }

  // ───── 통과 ─────
  function clear() {
    const r = DATA[roomIdx], meta = window.ROOMS[roomIdx];
    const last = roomIdx === DATA.length - 1;
    const box = el(`
      <section class="clear">
        <div class="seal-big" aria-hidden="true">通</div>
        <h2>${roomIdx + 1}번 방 「${esc(meta.title)}」 통과!</h2>
        ${r.item ? `<p class="got">열쇠 유물을 얻었어요 · <b>${esc(r.item)}</b> <small>(책가도 보관함에 놓였어요)</small></p>` : `<p class="got">열두 방을 모두 지났어요. 이제 <b>최종 방</b>의 문이 열립니다.</p>`}
        <div class="scroll-strip">
          <div class="cell"><span class="yr">${esc(meta.year)}</span><b>${esc(meta.title)}</b><small>${esc(meta.keys)}</small></div>
          <div class="arrow-ink">→<small>${esc(r.bridge.link)}</small></div>
          <div class="cell next">${last ? "<b>화첩 밖으로</b>" : `<span class="yr">${esc(window.ROOMS[roomIdx + 1].year)}</span><b>${esc(window.ROOMS[roomIdx + 1].title)}</b><small>다음 방</small>`}</div>
        </div>
        <p class="farewell"><span class="avatar" aria-hidden="true" style="background-image:url(img/people/${r.person.img}.webp),url(img/char-magpie.webp);background-position:${r.person.face},center;background-size:${r.person.zoom||"280%"} auto,cover"></span> <span><b>${esc(r.person.name)}</b> ${esc(r.person.bye)}</span></p>
        <button type="button" class="btn big" data-map>병풍 지도로 돌아가기</button>
      </section>`);
    S("clear"); window.Sound && window.Sound.duck(true); setTimeout(() => window.Sound && window.Sound.duck(false), 3200);
    box.querySelector("[data-map]").onclick = () => { const cb = onDone; close(true); cb && cb(true); };
    frame(box);
  }

  // ───── 최종 방: 모션그래픽 영상 자동 재생 ─────
  function openFinale(opts = {}) {
    roomIdx = -1; step = 0; onDone = opts.onDone;
    close(true);
    overlay = el(`<div class="room finale-room" role="dialog" aria-modal="true" aria-label="최종 방"></div>`);
    overlay.innerHTML = `
      <header class="room-top">
        <button class="room-back" type="button">← 병풍 지도로</button>
        <div class="room-name"><span class="chap" style="--c:#2b2622">최종 방</span><b>화첩을 덮고 대청마루로</b></div>
      </header>
      <main class="room-body">
        <section class="finale-stage">
          <div class="screen">
            <video class="finale-video" poster="video/finale-poster.jpg" autoplay playsinline webkit-playsinline controls preload="auto">
              <source src="video/finale.mp4" type="video/mp4">
            </video>
            <button type="button" class="big-play" hidden aria-label="영상 재생"><span>▶</span><b>영상 보기</b></button>
            <button type="button" class="btn ghost unmute" hidden>🔊 소리 켜기</button>
          </div>
          <div class="finale-text">
            <p class="who"><b>김홍도</b><span>화첩의 주인</span></p>
            <h2 class="greet">열두 방을 모두 지나왔구려. 그대가 완성한 역사 두루마리를 내가 받아 두겠소.</h2>
            <p class="line">1876년 강화도 조약에서 민주화 이후까지, 흩어졌던 사건들이 이제 제자리를 찾았소. 화첩 밖 세상에서도 이 이야기를 기억해 주시오.</p>
            <div class="intro-actions">
              <button class="btn ghost" type="button" data-replay>▶ 다시 보기</button>
              <button class="btn" type="button" data-map>병풍 지도로 돌아가기</button>
            </div>
          </div>
        </section>
      </main>`;
    document.body.appendChild(overlay);
    document.body.classList.add("in-room");
    const v = overlay.querySelector("video"), unmute = overlay.querySelector(".unmute"), big = overlay.querySelector(".big-play");
    let userPaused = false;
    // 영상을 처음으로 되돌리기: 아직 불러오기 전이면 건드리지 않음(사파리 등에서 오류로 재생이 멈추는 것 방지)
    const rewind = () => { try { if (v.readyState > 0 && v.currentTime > 0) v.currentTime = 0; } catch (e) {} };
    const tryPlay = () => { try { const p = v.play(); return p && p.then ? p : Promise.resolve(); } catch (e) { return Promise.reject(e); } };
    // ① 소리와 함께 → ② 막히면 음소거로 → ③ 그래도 막히면 가운데 큰 재생 버튼
    const play = (fromTap) => {
      userPaused = false; rewind(); v.muted = false; big.hidden = true;
      return tryPlay().catch(() => {
        if (fromTap) throw 0;
        v.muted = true; unmute.hidden = false;
        return tryPlay();
      }).catch(() => { v.muted = false; unmute.hidden = true; big.hidden = false; });
    };
    big.onclick = () => play(true);
    unmute.onclick = () => { v.muted = false; unmute.hidden = true; tryPlay().catch(() => { big.hidden = false; }); };
    // 큰 재생 버튼은 영상의 실제 상태를 따라감: 멈춰 있으면 보이고, 재생 중이면 숨김
    const sync = () => { big.hidden = !v.paused; };
    v.addEventListener("playing", sync);
    v.addEventListener("pause", () => { if (!v.ended) userPaused = true; sync(); });
    setTimeout(() => { if (overlay && overlay.contains(v)) sync(); }, 1500);
    v.addEventListener("ended", () => { big.querySelector("b").textContent = "다시 보기"; big.hidden = false; });
    // 불러오기가 늦게 끝나는 브라우저: 준비되면 한 번 더 재생 시도
    v.addEventListener("canplay", () => { if (v.paused && !v.ended && !userPaused && overlay && overlay.contains(v)) play(); }, { once: true });
    v.addEventListener("error", () => { big.hidden = false; }, true);
    overlay.querySelector("[data-replay]").onclick = () => play(true);
    const back = () => { v.pause(); const cb = onDone; close(true); cb && cb(); };
    overlay.querySelector(".room-back").onclick = back;
    overlay.querySelector("[data-map]").onclick = back;
    S("gate");
    play();
  }

  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && overlay) close(); });
  window.Room = { open, openFinale };
})();
