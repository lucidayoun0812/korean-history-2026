// 김홍도의 화첩을 탈출하라 — 연표 지도 화면
const CHAPTERS = {
  1: { name: "1장 개항과 국권 수호", color: "var(--ch1)" },
  2: { name: "2장 일제강점기", color: "var(--ch2)" },
  3: { name: "3장 광복과 정부 수립", color: "var(--ch3)" },
  4: { name: "4장 독재와 민주화", color: "var(--ch4)" },
  5: { name: "5장 민주화 이후", color: "var(--ch5)" },
};

// PRD 2장 '장·방 구성' 표를 그대로 옮김. 그림은 모두 위키미디어 공용의 퍼블릭 도메인 작품.
const ROOMS = [
  { ch: 1, year: "1876", title: "개항과 개화의 갈림길", keys: "강화도 조약 · 개화와 척사 · 임오군란·갑신정변", item: "척화비 탁본",
    img: "r01-naruteo", pos: "50% 30%", alt: "김홍도 「나룻배」. 사람과 소를 가득 태운 나룻배" },
  { ch: 1, year: "1894", title: "동학과 대한제국", keys: "동학농민운동 · 갑오·을미개혁 · 독립협회와 대한제국", item: "독립문 머릿돌",
    img: "r02-nongali", pos: "50% 55%", alt: "김홍도 「논갈이」. 소를 몰아 논을 가는 농민들" },
  { ch: 1, year: "1905", title: "국권을 지켜라", keys: "을사늑약·헤이그 특사 · 의병 항전 · 신민회·국채보상운동", item: "국채보상운동 의연금 영수증",
    img: "r03-seodang", pos: "50% 50%", alt: "김홍도 「서당」. 훈장 앞에서 공부하는 아이들" },
  { ch: 2, year: "1910", title: "통치의 세 얼굴", keys: "헌병경찰통치 · 문화통치 · 민족말살통치", item: "토지조사사업 측량 깃발",
    img: "r04-byeotajak", pos: "50% 45%", alt: "김홍도 「벼 타작」. 볏단을 내리치는 농민과 누워 지켜보는 마름" },
  { ch: 2, year: "1919", title: "만세와 임시정부", keys: "3·1 운동 · 대한민국 임시정부 · 신간회·문화 운동", item: "독립 선언서",
    img: "r05-jangteogil", pos: "70% 60%", alt: "김홍도 「장터길」. 장에서 돌아가는 사람들의 행렬" },
  { ch: 2, year: "1930년대", title: "소록도의 길", keys: "강제 격리 · 인권 침해 · 자치회와 권리 투쟁", item: "녹산초등학교 공책",
    img: "r06-yeonhwado", pos: "50% 45%", alt: "민화 「연화도」. 둥근 화면 속 연꽃 — 기억과 추모의 상징" },
  { ch: 2, year: "1932", title: "무장 독립투쟁", keys: "의열단 · 한인애국단 · 한국광복군", item: "윤봉길의 회중시계",
    img: "r07-hwalssogi", pos: "40% 40%", alt: "김홍도 「활쏘기」. 활시위를 당기는 사람" },
  { ch: 3, year: "1945", title: "광복과 분단", keys: "신탁통치 논란 · 좌우합작·남북협상 · 5·10 총선거", item: "5·10 총선거 투표함",
    img: "r08-mudong", pos: "50% 55%", alt: "김홍도 「무동」. 악사들의 연주에 맞춰 춤추는 아이" },
  { ch: 3, year: "1950", title: "전쟁과 4·19", keys: "6·25 전쟁과 정전 · 3·15 부정선거 · 4·19 혁명", item: "4·19 태극기",
    img: "r09-haengsang", pos: "50% 40%", alt: "김홍도 「행상」. 짐을 지고 길을 떠나는 부부" },
  { ch: 4, year: "1961", title: "성장과 유신", keys: "경제 개발·새마을 운동 · 전태일 · 유신과 부마민주항쟁", item: "새마을 깃발",
    img: "r10-daejanggan", pos: "50% 50%", alt: "김홍도 「대장간」. 쇠를 두드리는 대장장이들" },
  { ch: 4, year: "1980", title: "광주에서 6월까지", keys: "12·12 사태 · 5·18 민주화운동 · 6월 민주항쟁", item: "“호헌 철폐” 머리띠",
    img: "r11-ssireum", pos: "50% 50%", alt: "김홍도 「씨름」. 둥글게 모여 앉은 사람들" },
  { ch: 5, year: "1988", title: "평화의 광장", keys: "서울올림픽·외환위기 극복 · 남북 합의 · 평화적 정권 교체", item: "최종 연표 완성",
    img: "r12-sipjangsaeng", pos: "50% 40%", alt: "민화 「십장생도」 부분. 소나무 아래 사슴 — 평화와 장수의 상징" },
];

const STORE = "hwacheop.progress";
// 방마다 '통과(通)' 화면까지 실제로 간 기록. 숫자만 바꿔서는 방이 열리지 않게,
// 1번 방부터 차례로 통과한 방의 개수만 진행도로 인정합니다.
const PASSED = "hwacheop.passed";
const passed = new Set((() => { try { return JSON.parse(localStorage.getItem(PASSED) || "[]"); } catch { return []; } })());
const countCleared = () => { let n = 0; while (n < 12 && passed.has(n + 1)) n++; return n; };
let cleared = countCleared();
const allCleared = () => countCleared() === 12; // 12번 「평화의 광장」까지 모두 통과
function savePassed() { localStorage.setItem(PASSED, JSON.stringify([...passed].sort((a, b) => a - b))); localStorage.setItem(STORE, cleared); }
savePassed(); // 예전 방식(숫자만 저장)으로 남은 값은 이 기록으로 덮어씀
window.ROOMS = ROOMS;
window.CHAPTERS = CHAPTERS;

const list = document.getElementById("stations");
const road = document.getElementById("road");
const toast = document.getElementById("toast");

function render() {
  list.innerHTML = "";
  ROOMS.forEach((r, i) => {
    const state = i < cleared ? "done" : i === cleared ? "open" : "locked";
    const row = Math.floor(i / 3);
    const col = row % 2 === 0 ? i % 3 : 2 - (i % 3); // 지그재그(뱀) 순서
    const li = document.createElement("li");
    li.className = `station ${state}`;
    li.style.setProperty("--c", CHAPTERS[r.ch].color);
    li.style.gridRow = row + 1;
    li.style.gridColumn = col + 1;
    const label = { done: "通", open: "입장 가능", locked: "🔒" }[state];
    li.innerHTML = `
      <button class="vignette" aria-label="${i + 1}번 방 ${r.title} (${{ done: "완료", open: "입장 가능", locked: "잠김" }[state]})">
        <img src="img/${r.img}.webp" alt="${r.alt}" style="object-position:${r.pos}" loading="lazy">
      </button>
      <span class="state" aria-hidden="true">${label}</span>
      <span class="year">${r.year}</span>
      <div class="text">
        <span class="chap">${CHAPTERS[r.ch].name}</span>
        <h3><span class="no">${i + 1}</span>${r.title}</h3>
        <p class="keys">${r.keys}</p>
        <p class="host">맞이하는 사람 · <b>${window.ROOM_DATA[i].person.name}</b></p>
        ${state === "done" && window.ROOM_DATA[i].item ? `<p class="item">얻은 유물 · ${window.ROOM_DATA[i].item}</p>` : ""}
      </div>`;
    li.querySelector(".vignette").addEventListener("click", () => enter(i, state));
    list.appendChild(li);
  });
  document.getElementById("progressText").textContent = `${cleared} / 12 방`;
  document.getElementById("itemCount").textContent = Math.min(cleared, 11);
  const exit = document.getElementById("exitCard");
  const finaleOpen = allCleared();
  exit.setAttribute("aria-disabled", finaleOpen ? "false" : "true");
  exit.classList.toggle("open", finaleOpen);
  exit.querySelector(".state").hidden = !finaleOpen;
  exit.setAttribute("aria-label", finaleOpen ? "최종 방 화첩을 덮고 대청마루로 (입장 가능)" : "최종 방 (잠김: 열두 방을 모두 통과하면 열려요)");
  renderScroll();
  requestAnimationFrame(drawRoad);
}

function markPassed(i) { passed.add(i + 1); cleared = countCleared(); savePassed(); }

function enter(i, state) {
  if (state === "locked") return say(`앞 방(${i}번)을 먼저 풀어야 이 문이 열려요.`);
  window.Room.open(i, {
    onDone(passed) {
      if (passed && i === cleared) {
        markPassed(i);
        say(cleared < 12 ? `${cleared + 1}번 방의 문이 열렸어요!` : "열두 방을 모두 지났어요! 최종 방의 문이 열렸어요.");
      }
      render();
      const target = list.children[Math.min(cleared, 11)];
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
    },
  });
}

// ───── 역사 두루마리 (화면 아래 고정) ─────
function renderScroll() {
  const track = document.getElementById("scrollTrack");
  if (!track) return;
  if (!cleared) { track.innerHTML = `<p class="empty">방을 통과할 때마다 이곳에 두루마리 칸이 펼쳐져요.</p>`; return; }
  let html = "";
  for (let i = 0; i < cleared; i++) {
    const r = ROOMS[i], d = window.ROOM_DATA[i];
    if (i === 0 || ROOMS[i - 1].ch !== r.ch) html += `<div class="chap-cell" style="--c:${CHAPTERS[r.ch].color}">${CHAPTERS[r.ch].name}</div>`;
    html += `<div class="cell"><span class="yr">${r.year}</span><b>${r.title}</b><small>${r.keys}</small></div>`;
    html += `<div class="arrow-ink">→<small>${d.bridge.link}</small></div>`;
  }
  track.innerHTML = html;
}

let timer;
function say(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

// 연도 배지 중심을 이어 황금 두루마리 길을 그림
function drawRoad() {
  const box = road.getBoundingClientRect();
  const pts = [...list.children]
    .map(li => li.querySelector(".year").getBoundingClientRect())
    .map(r => ({ x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top }));
  if (!pts.length) return;
  const narrow = pts.every(p => Math.abs(p.x - pts[0].x) < 4); // 한 줄(세로) 배치
  const exL = 22, exR = box.width - 22, r = 36;
  // 줄이 바뀔 때는 양쪽 여백까지 곧게 간 뒤 모서리를 둥글게 꺾어 내려감 (글자를 가로지르지 않게)
  const bend = (a, b, ex) => {
    const s = ex > a.x ? 1 : -1;
    return ` L ${ex - s * r} ${a.y} Q ${ex} ${a.y} ${ex} ${a.y + r} L ${ex} ${b.y - r} Q ${ex} ${b.y} ${ex - s * r} ${b.y} L ${b.x} ${b.y}`;
  };
  const start = narrow ? `M ${pts[0].x} ${pts[0].y - 40}` : `M ${exL} ${pts[0].y}`;
  const segs = [];
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k];
    if (narrow || Math.abs(a.y - b.y) < 10) segs.push(` L ${b.x} ${b.y}`);
    else segs.push(bend(a, b, a.x > box.width / 2 ? exR : exL));
  }
  // 마지막 방 → 최종 방 카드로 이어지는 꼬리와 화살표
  const last = pts[pts.length - 1];
  const exitBox = document.getElementById("exitCard").getBoundingClientRect();
  const tailY = exitBox.top - box.top - 26;
  const ax = narrow ? last.x : Math.max(exitBox.left - box.left + 60, last.x + 80);
  const tail = narrow
    ? ` L ${last.x} ${tailY}`
    : bend(last, { x: ax, y: tailY }, last.x < box.width / 2 ? exL : exR);
  const head = `${start} L ${pts[0].x} ${pts[0].y}`;
  const d = head + segs.join("") + tail;
  const doneD = head + segs.slice(0, Math.min(cleared, segs.length)).join("") + (cleared >= 12 ? tail : "");
  // 화살촉: 넓은 화면은 오른쪽(최종 방 쪽), 좁은 화면은 아래쪽을 가리킴
  const arrow = narrow
    ? `${last.x - 20},${tailY - 2} ${last.x + 20},${tailY - 2} ${last.x},${tailY + 22}`
    : `${ax - 2},${tailY - 21} ${ax - 2},${tailY + 21} ${ax + 26},${tailY}`;
  road.innerHTML = `
    <path class="edge" d="${d}"/>
    <path class="body" d="${d}"/>
    <path class="line" d="${d}"/>
    ${cleared > 0 ? `<path class="done" d="${doneD}"/>` : ""}
    <polygon class="arrow" points="${arrow}"/>`;
}

window.addEventListener("resize", () => requestAnimationFrame(drawRoad));
document.fonts?.ready.then(drawRoad);
document.getElementById("exitCard").addEventListener("click", e => {
  e.preventDefault();
  if (!allCleared()) return say(`열두 방을 모두 통과해야 마지막 문이 열려요. (지금 ${countCleared()} / 12 방)`);
  window.Room.openFinale({ onDone() { document.getElementById("exitCard").focus(); } });
});
// 시연용 단축키(주소 끝에 ?demo 를 붙였을 때만): ] 다음 방 통과, [ 되돌리기
if (new URLSearchParams(location.search).has("demo")) {
  window.addEventListener("keydown", e => {
    if (e.key === "]" && cleared < 12) { markPassed(cleared); render(); }
    if (e.key === "[" && cleared > 0) { passed.delete(cleared); cleared = countCleared(); savePassed(); render(); }
  });
}
render();
