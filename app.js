/* ==========================================================================
   [01. 기본 설정 & 상수]
   ========================================================================== */
const API_URL = "https://script.google.com/macros/s/AKfycbw1ySt9GCP5f7zO81kGQOYO3QSWwHmAIxzqwMvPD96KVRA3eplXrCU-YyNXXAUKJ_M/exec";

const MEMBERS = ["아빠", "엄마", "찬희", "찬영이"];
const MEMBER_ICONS = { "아빠": "👨", "엄마": "👩", "찬희": "🧑", "찬영이": "👦" };
const USER_KEY = "BaroKeeperUser";
const CACHE_KEY = "BaroKeeperCache_v4";
const PIN_SESSION_KEY = "BaroKeeperPinOk";
// 가족 생일/생신 목록 (아빠는 음력 2월 9일 -> 양력 매핑표 사용)
const DAD_LUNAR_2_9_SOLAR = {
  2026: "2026-03-27",
  2027: "2027-03-16",
  2028: "2028-03-04",
  2029: "2029-03-23",
  2030: "2030-03-12",
  2031: "2031-03-02",
  2032: "2032-03-20",
  2033: "2033-03-09",
  2034: "2034-03-28",
  2035: "2035-03-18"
};
const FAMILY_BIRTHDAYS = [
  { name: "아빠 생신", month: 2, day: 9, isLunar: true, icon: "👨" },
  { name: "엄마 생신", month: 6, day: 9, isLunar: false, icon: "👩" },
  { name: "찬희 생일", month: 11, day: 30, isLunar: false, icon: "🧑" },
  { name: "찬영이 생일", month: 11, day: 3, isLunar: false, icon: "👦" },
  { name: "배라 생일", month: 10, day: 14, isLunar: false, icon: "🐶" }
];
const DEFAULT_TARGET_WEIGHT = 7.0;
const DEFAULT_FAV_SNACKS = ["닭가슴살 져키", "덴탈껌", "고구마 큐브", "트릿"];
const DEFAULT_RULES = {
  walkBase: 30,
  walkPerMin: 1,
  walkPer100m: 1,
  withBaeraBonus: 50,
  personalCost: 100
};
const hasApi = API_URL && API_URL.startsWith("https://script.google.com/");


/* ==========================================================================
   [02. 유틸리티 함수]
   ========================================================================== */
const esc = (str) => String(str ?? "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const makeId = () => `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
const formatLocalDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const todayStr = () => formatLocalDate(new Date());
const formatKg = (val) => {
  const n = Number(val);
  return Number.isInteger(Math.round(n * 100) / 10) ? n.toFixed(1) : n.toFixed(2);
};
const toMin = (hhmm) => {
  const [h, m] = (hhmm || "00:00").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};
const toHHMM = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const dayLabel = (dateStr) => {
  const d = new Date(dateStr + "T00:00:00");
  const dow = ["일", "월", "화", "수", "목", "금", "토"][d.getDay()];
  return `${d.getMonth() + 1}/${d.getDate()}(${dow})`;
};
const nowTimeStr = () => {
  const n = new Date();
  return `${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`;
};


/* ==========================================================================
   [03. 앱 상태(State) & 전역 변수]
   ========================================================================== */
const defaultSharedState = {
  version: 1,
  updatedAt: 0,
  points: {
    "아빠": { earned: 1000, spent: 0 },
    "엄마": { earned: 1000, spent: 0 },
    "찬희": { earned: 1000, spent: 0 },
    "찬영이": { earned: 1000, spent: 0 }
  },
  weight: { value: 0, date: "" },
  weightHistory: [],
  targetWeight: DEFAULT_TARGET_WEIGHT,
  photoAlbumUrl: "",
  favoriteSnacks: [...DEFAULT_FAV_SNACKS],
  rules: { ...DEFAULT_RULES },
  familyPin: "",
  snacks: [],
  hospital: [],
  schedules: [],
  walks: [],
  pointLogs: [],
  eventLogs: [],
  deletedIds: [],
  activeWalk: null,
  lastAddress: ""
};

let currentUser = localStorage.getItem(USER_KEY) || null;
let state = loadCache();
let calView = new Date();
let weekOffset = 0;
let detailDateStr = todayStr();
let walkTimerId = null;
let watchId = null;
let wakeLock = null;
let lastPos = null;
let audioCtx = null;
let isSaving = false;
let lastSaveTs = 0;


/* ==========================================================================
   [04. 데이터 병합 & 구글 시트 동기화]
   ========================================================================== */
function ensureIds(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.map((item, idx) => ({
    ...item,
    id: item.id || `legacy_${idx}_${item.date || item.time || ""}_${item.who || ""}`,
    updatedAt: item.updatedAt || 0
  }));
}

function mergeState(rawObj) {
  const base = structuredClone(defaultSharedState);
  if (!rawObj || typeof rawObj !== "object") return base;
  const merged = { ...base, ...rawObj };
  merged.points = { ...base.points, ...(rawObj.points || {}) };
  MEMBERS.forEach(m => { if (!merged.points[m]) merged.points[m] = { earned: 1000, spent: 0 }; });
  merged.weight = { ...base.weight, ...(rawObj.weight || {}) };
  const tw = parseFloat(rawObj.targetWeight);
  merged.targetWeight = (!isNaN(tw) && tw > 0) ? tw : DEFAULT_TARGET_WEIGHT;
  merged.photoAlbumUrl = String(rawObj.photoAlbumUrl || "");
  merged.favoriteSnacks = Array.isArray(rawObj.favoriteSnacks) ? rawObj.favoriteSnacks.filter(Boolean) : [...DEFAULT_FAV_SNACKS];
  merged.rules = { ...DEFAULT_RULES, ...(rawObj.rules || {}) };
  merged.familyPin = String(rawObj.familyPin || "");
  merged.deletedIds = Array.isArray(rawObj.deletedIds) ? rawObj.deletedIds : [];
  merged.snacks = ensureIds(rawObj.snacks);
  merged.hospital = ensureIds(rawObj.hospital);
  merged.schedules = ensureIds(rawObj.schedules);
  merged.walks = ensureIds(rawObj.walks);
  merged.weightHistory = ensureIds(rawObj.weightHistory);
  if (merged.weightHistory.length === 0 && merged.weight.value > 0 && merged.weight.date) {
    merged.weightHistory.push({ id: `init_${merged.weight.date}`, date: merged.weight.date, value: merged.weight.value, updatedAt: Date.now() });
  }
  merged.pointLogs = ensureIds(rawObj.pointLogs);
  merged.eventLogs = ensureIds(rawObj.eventLogs);
  return merged;
}

function mergeArrayById(localArr, remoteArr, deletedSet) {
  const map = new Map();
  [...ensureIds(remoteArr), ...ensureIds(localArr)].forEach(item => {
    if (deletedSet.has(item.id)) return;
    const prev = map.get(item.id);
    if (!prev || (item.updatedAt || 0) >= (prev.updatedAt || 0)) map.set(item.id, item);
  });
  return Array.from(map.values());
}

function mergeStates(local, remote) {
  const delSet = new Set([...(local.deletedIds || []), ...(remote.deletedIds || [])].slice(-250));
  const newer = (local.updatedAt || 0) >= (remote.updatedAt || 0) ? local : remote;
  const result = mergeState(newer);
  result.deletedIds = Array.from(delSet);
  result.snacks = mergeArrayById(local.snacks, remote.snacks, delSet).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  result.hospital = mergeArrayById(local.hospital, remote.hospital, delSet).sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.updatedAt || 0) - (a.updatedAt || 0));
  result.schedules = mergeArrayById(local.schedules, remote.schedules, delSet);
  result.walks = mergeArrayById(local.walks, remote.walks, delSet).sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.updatedAt || 0) - (a.updatedAt || 0));
  result.weightHistory = mergeArrayById(local.weightHistory, remote.weightHistory, delSet).sort((a, b) => (a.date || "").localeCompare(b.date || "") || (a.updatedAt || 0) - (b.updatedAt || 0));
  result.pointLogs = mergeArrayById(local.pointLogs, remote.pointLogs, delSet).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 200);
  result.eventLogs = mergeArrayById(local.eventLogs, remote.eventLogs, delSet).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 100);
  result.version = Math.max(local.version || 0, remote.version || 0) + 1;
  result.updatedAt = Math.max(local.updatedAt || 0, remote.updatedAt || 0, Date.now());
  return result;
}

function loadCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? mergeState(JSON.parse(raw)) : structuredClone(defaultSharedState);
  } catch {
    return structuredClone(defaultSharedState);
  }
}

async function saveState() {
  state.updatedAt = Date.now();
  state.version = (state.version || 0) + 1;
  localStorage.setItem(CACHE_KEY, JSON.stringify(state));
  if (!hasApi) return;

  isSaving = true;
  lastSaveTs = Date.now();
  const btn = document.getElementById("syncBtn");
  btn.textContent = "⏳ 저장 중";

  try {
    try {
      const checkRes = await fetch(`${API_URL}?action=get&t=${Date.now()}`, { method: "GET", cache: "no-store" });
      const checkJson = await checkRes.json();
      const remote = checkJson && checkJson.data !== undefined ? checkJson.data : checkJson;
      if (remote && (remote.updatedAt || 0) > lastSaveTs - 60000 && remote.version > (state.version - 1)) {
        state = mergeStates(state, mergeState(remote));
        localStorage.setItem(CACHE_KEY, JSON.stringify(state));
      }
    } catch {}

    await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(state)
    });
    btn.textContent = "🔄 동기화";
  } catch {
    btn.textContent = "⚠️ 실패";
    toast("구글 시트 저장에 실패했어요.");
  } finally {
    isSaving = false;
  }
}

function syncFromCloud(showMsg = false) {
  if (!hasApi || isSaving) return;
  const reqTs = Date.now();
  const btn = document.getElementById("syncBtn");
  btn.textContent = "⏳ 확인 중";

  fetch(`${API_URL}?action=get&t=${reqTs}`, { method: "GET", cache: "no-store" })
    .then(res => res.json())
    .then(resJson => {
      if (reqTs < lastSaveTs || isSaving) return;
      btn.textContent = "🔄 동기화";
      const remote = resJson && resJson.data !== undefined ? resJson.data : resJson;
      if (remote && resJson.ok !== false) {
        state = mergeState(remote);
        localStorage.setItem(CACHE_KEY, JSON.stringify(state));
        renderAll();
        checkPinLock();
        if (showMsg) toast("최신 가족 데이터로 동기화 완료!");
      }
    })
    .catch(() => {
      btn.textContent = "⚠️ 실패";
      if (showMsg) toast("네트워크 상태를 확인해 주세요.");
    });
}


/* ==========================================================================
   [05. 공통 UI / 이벤트 로그 / 구글 포토 / 모달 / 설정]
   ========================================================================== */
function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.style.display = "block";
  setTimeout(() => { el.style.display = "none"; }, 2200);
}

function addEventLog(category, text) {
  if (!Array.isArray(state.eventLogs)) state.eventLogs = [];
  state.eventLogs.unshift({
    id: makeId(),
    date: todayStr(),
    time: nowTimeStr(),
    who: currentUser || "가족",
    category,
    text,
    updatedAt: Date.now()
  });
  if (state.eventLogs.length > 100) state.eventLogs = state.eventLogs.slice(0, 100);
}

// 다가오는 가족 생일/생신 목록 및 D-Day 계산
function getUpcomingFamilyBirthdays() {
  const now = new Date();
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return FAMILY_BIRTHDAYS.map(b => {
    let target;
    let labelDate;
    if (b.isLunar) {
      const y = now.getFullYear();
      const sThis = DAD_LUNAR_2_9_SOLAR[y];
      const sNext = DAD_LUNAR_2_9_SOLAR[y + 1];
      let dThis = sThis ? new Date(sThis + "T00:00:00") : new Date(y, b.month - 1, b.day);
      if (dThis < todayMid) {
        target = sNext ? new Date(sNext + "T00:00:00") : new Date(y + 1, b.month - 1, b.day);
      } else {
        target = dThis;
      }
      labelDate = `음력 ${b.month}/${b.day} (양력 ${target.getMonth() + 1}/${target.getDate()})`;
    } else {
      target = new Date(now.getFullYear(), b.month - 1, b.day);
      if (target < todayMid) target.setFullYear(now.getFullYear() + 1);
      labelDate = `${b.month}월 ${b.day}일`;
    }
    const dDay = Math.round((target - todayMid) / 86400000);
    return { ...b, dDay, labelDate, targetStr: formatLocalDate(target) };
  }).sort((a, b) => a.dDay - b.dDay);
}

// 한 달 전(30일), 일주일 전(7일), 하루 전(1일), 당일(0일) 팝업 알람 체크
function checkBirthdayAlerts() {
  const today = todayStr();
  const storageKey = "BaroKeeperBdayAlertShown";
  let shownMap = {};
  try { shownMap = JSON.parse(localStorage.getItem(storageKey) || "{}"); } catch {}

  const list = getUpcomingFamilyBirthdays();
  const alerts = list.filter(b => b.dDay === 30 || b.dDay === 7 || b.dDay === 1 || b.dDay === 0);
  if (!alerts.length) return;

  const newAlerts = alerts.filter(b => !shownMap[`${today}_${b.name}_${b.dDay}`]);
  if (!newAlerts.length) return;

  const lines = newAlerts.map(b => {
    const prefix = b.dDay === 0 ? "오늘 🎉" : b.dDay === 1 ? "하루 전 (내일)" : b.dDay === 7 ? "일주일 전" : "한 달 전";
    return `• ${b.icon} ${b.name} — ${prefix} (${b.labelDate})`;
  });

  newAlerts.forEach(b => { shownMap[`${today}_${b.name}_${b.dDay}`] = true; });
  localStorage.setItem(storageKey, JSON.stringify(shownMap));

  alert(`🎂 가족 생일/생신 알람\n\n${lines.join("\n")}`);
}

function openEventsModal() {
  const impBox = document.getElementById("importantEventsBox");
  const listBox = document.getElementById("simpleEventsList");
  const bdays = getUpcomingFamilyBirthdays();

  let impHtml = bdays.map(b => {
    const isSoon = b.dDay <= 7;
    const isMonth = b.dDay === 30;
    const badgeText = b.dDay === 0 ? "오늘! 🎉" : b.dDay === 1 ? "내일 (D-1)" : `D-${b.dDay}`;
    const badgeCls = b.dDay === 0 || isSoon ? "badge-orange" : isMonth ? "badge-green" : "badge-blue";
    return `
      <div class="event-highlight">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>${b.icon} ${esc(b.name)} <span class="list-sub">(${esc(b.labelDate)})</span></strong>
          <span class="badge ${badgeCls}">${badgeText}</span>
        </div>
      </div>`;
  }).join("");

  const overlaps = calcAloneOverlap(todayStr());
  if (overlaps.length) {
    impHtml += `
      <div class="event-highlight warn">
        <strong>⚠️ 오늘 배라 혼자 있는 시간</strong>
        <div class="list-sub" style="color:var(--red); margin-top:2px;">${overlaps.join(", ")}</div>
      </div>`;
  }

  const nextHosp = state.hospital.find(h => h.nextDate);
  if (nextHosp) {
    impHtml += `
      <div class="event-highlight">
        <strong>🏥 다음 병원 예정일: ${esc(nextHosp.nextDate)}</strong>
        <div class="list-sub">${esc(nextHosp.vaccine || "정기 진료")}</div>
      </div>`;
  }
  impBox.innerHTML = impHtml;

  const logs = state.eventLogs || [];
  listBox.innerHTML = logs.length
    ? logs.slice(0, 30).map(ev => `
        <div class="list-item">
          <div>
            <strong>${esc(ev.category)}</strong> <span class="list-sub">${esc(ev.who)} · ${esc(ev.date)} ${esc(ev.time)}</span>
            <div class="list-sub">${esc(ev.text)}</div>
          </div>
        </div>`).join("")
    : `<div class="list-sub">아직 기록된 활동 이벤트가 없습니다.</div>`;

  openModal("eventsModal");
}

function openBaeraPhotos() {
  const url = (state.photoAlbumUrl || "").trim();
  if (url && url.startsWith("http")) {
    window.open(url, "_blank", "noopener,noreferrer");
  } else {
    toast("⚙️ 설정에서 구글 포토 앨범 링크를 먼저 등록해 주세요!");
    openSettingsModal();
  }
}

function openModal(id) { document.getElementById(id).classList.add("open"); }
function closeModal(id) { document.getElementById(id).classList.remove("open"); }
function openLoginModal() { openModal("loginModal"); }
function selectUser(name) {
  currentUser = name;
  localStorage.setItem(USER_KEY, name);
  closeModal("loginModal");
  addEventLog("로그인", `${name}님이 접속했어요.`);
  saveState(); renderAll();
  toast(`${name}님으로 접속했어요!`);
}

function switchTab(tab) {
  document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
  document.getElementById("tab-" + tab).classList.add("active");
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function switchWalletSubtab(mode) {
  const isWalk = mode === "walk";
  document.getElementById("walletSubWalk").style.display = isWalk ? "block" : "none";
  document.getElementById("walletSubPoints").style.display = isWalk ? "none" : "block";
  document.getElementById("subtabWalkBtn").classList.toggle("active", isWalk);
  document.getElementById("subtabPointsBtn").classList.toggle("active", !isWalk);
}

function checkPinLock() {
  if (state.familyPin && sessionStorage.getItem(PIN_SESSION_KEY) !== state.familyPin) openModal("pinModal");
}
function verifyFamilyPin() {
  const v = document.getElementById("pinVerifyInput").value.trim();
  if (v === state.familyPin) {
    sessionStorage.setItem(PIN_SESSION_KEY, v);
    closeModal("pinModal");
    toast("잠금이 해제되었어요!");
  } else {
    toast("PIN 번호가 일치하지 않습니다.");
  }
}

function renderFavSnackManageList() {
  const box = document.getElementById("favSnackManageList");
  if (!box) return;
  const list = state.favoriteSnacks || [];
  box.innerHTML = list.length
    ? list.map((name, idx) => `<span class="fav-manage-chip">${esc(name)}<button type="button" onclick="removeFavoriteSnack(${idx})">×</button></span>`).join("")
    : `<span class="list-sub">등록된 자주 주는 간식이 없습니다.</span>`;
}
function addFavoriteSnack() {
  const input = document.getElementById("newFavSnackInput");
  const name = input.value.trim();
  if (!name) return toast("간식 이름을 입력해 주세요.");
  if (!Array.isArray(state.favoriteSnacks)) state.favoriteSnacks = [];
  if (state.favoriteSnacks.includes(name)) return toast("이미 등록된 간식입니다.");
  state.favoriteSnacks.push(name);
  input.value = "";
  renderFavSnackManageList();
}
function removeFavoriteSnack(idx) {
  state.favoriteSnacks.splice(idx, 1);
  renderFavSnackManageList();
}

function openSettingsModal() {
  const r = state.rules || DEFAULT_RULES;
  document.getElementById("ruleTargetWeight").value = formatKg(state.targetWeight || DEFAULT_TARGET_WEIGHT);
  document.getElementById("rulePhotoAlbumUrl").value = state.photoAlbumUrl || "";
  document.getElementById("newFavSnackInput").value = "";
  renderFavSnackManageList();
  document.getElementById("ruleWalkBase").value = r.walkBase;
  document.getElementById("ruleWalkMin").value = r.walkPerMin;
  document.getElementById("ruleWalk100m").value = r.walkPer100m;
  document.getElementById("ruleWithBaera").value = r.withBaeraBonus;
  document.getElementById("rulePersonalCost").value = r.personalCost;
  document.getElementById("ruleFamilyPin").value = state.familyPin || "";
  openModal("settingsModal");
}

function saveSettings() {
  const tw = parseFloat(document.getElementById("ruleTargetWeight").value);
  if (!isNaN(tw) && tw > 0 && tw <= 100) state.targetWeight = +tw.toFixed(2);
  state.photoAlbumUrl = document.getElementById("rulePhotoAlbumUrl").value.trim();
  state.rules = {
    walkBase: Math.max(0, Number(document.getElementById("ruleWalkBase").value) || 0),
    walkPerMin: Math.max(0, Number(document.getElementById("ruleWalkMin").value) || 0),
    walkPer100m: Math.max(0, Number(document.getElementById("ruleWalk100m").value) || 0),
    withBaeraBonus: Math.max(0, Number(document.getElementById("ruleWithBaera").value) || 0),
    personalCost: Math.max(0, Number(document.getElementById("rulePersonalCost").value) || 0)
  };
  state.familyPin = document.getElementById("ruleFamilyPin").value.trim();
  if (state.familyPin) sessionStorage.setItem(PIN_SESSION_KEY, state.familyPin);
  addEventLog("설정 변경", "가족 규칙 및 설정을 저장했어요.");
  saveState(); closeModal("settingsModal"); renderAll();
  toast("설정 저장 완료!");
}


/* ==========================================================================
   [06. 아날로그 금속 클리커 사운드 (최대 음량)]
   ========================================================================== */
function triggerAnalogClick(ctx, dest, startTime, freq, volume) {
  const duration = 0.024, sampleRate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.floor(sampleRate * duration), sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.0026));
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass"; bp.frequency.setValueAtTime(freq, startTime); bp.Q.setValueAtTime(2.6, startTime);
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(1.8 * volume, startTime);
  nGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
  noise.connect(bp); bp.connect(nGain); nGain.connect(dest);
  noise.start(startTime); noise.stop(startTime + duration);

  const ping = ctx.createOscillator(), pGain = ctx.createGain();
  ping.type = "triangle"; ping.frequency.setValueAtTime(freq * 0.72, startTime);
  ping.frequency.exponentialRampToValueAtTime(freq * 0.34, startTime + 0.012);
  pGain.gain.setValueAtTime(0.75 * volume, startTime);
  pGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.013);
  ping.connect(pGain); pGain.connect(dest);
  ping.start(startTime); ping.stop(startTime + 0.014);
}

function playClicker() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const masterGain = audioCtx.createGain();
    masterGain.gain.value = 3.0; // 최대 음량 증폭
    const comp = audioCtx.createDynamicsCompressor();
    comp.threshold.value = -6;
    comp.ratio.value = 12;
    masterGain.connect(comp);
    comp.connect(audioCtx.destination);

    const now = audioCtx.currentTime;
    triggerAnalogClick(audioCtx, masterGain, now, 3200, 1.0);
    triggerAnalogClick(audioCtx, masterGain, now + 0.058, 4100, 0.9);
  } catch {}
  addEventLog("클리커", "배라 클리커를 눌렀어요! (딱-깍)");
  saveState();
  toast("딱-깍! 잘했어요 배라 🐶");
}


/* ==========================================================================
   [07. 포인트 관리 & 로그 & 양도 & 랭킹]
   ========================================================================== */
function getBalance(user) {
  const p = state.points[user] || { earned: 0, spent: 0 };
  return p.earned - p.spent;
}
function addPointLog(who, delta, reason) {
  if (!delta) return;
  state.pointLogs.unshift({ id: makeId(), date: todayStr(), who, delta, reason, updatedAt: Date.now() });
  if (state.pointLogs.length > 200) state.pointLogs = state.pointLogs.slice(0, 200);
}
function renderPointsSection() {
  const sel = document.getElementById("transferTo");
  const me = currentUser || "찬희";
  sel.innerHTML = MEMBERS.filter(m => m !== me).map(m => `<option value="${m}">${MEMBER_ICONS[m]} ${m}</option>`).join("");
  const logBox = document.getElementById("pointLogList");
  const logs = state.pointLogs || [];
  logBox.innerHTML = logs.length
    ? logs.slice(0, 50).map(l => `
        <div class="list-item">
          <div><strong>${MEMBER_ICONS[l.who] || ""} ${esc(l.who)}</strong><div class="list-sub">${esc(l.date)} · ${esc(l.reason)}</div></div>
          <strong style="color:${l.delta > 0 ? "var(--green)" : "var(--red)"};">${l.delta > 0 ? "+" : ""}${l.delta}P</strong>
        </div>`).join("")
    : `<div class="list-sub">아직 기록된 포인트 변동 내역이 없습니다.</div>`;
}
function transferPoints() {
  const from = currentUser || "찬희";
  const to = document.getElementById("transferTo").value;
  const amount = Math.floor(Number(document.getElementById("transferAmount").value));
  const memo = document.getElementById("transferMemo").value.trim();
  if (!to || from === to) return toast("받는 가족을 선택해 주세요.");
  if (isNaN(amount) || amount <= 0) return toast("올바른 양도 점수를 입력해 주세요.");
  if (getBalance(from) < amount) return toast("보유 점수가 부족합니다.");
  state.points[from].spent += amount;
  state.points[to].earned += amount;
  addPointLog(from, -amount, `${to}에게 양도${memo ? " (" + memo + ")" : ""}`);
  addPointLog(to, amount, `${from}에게 받음${memo ? " (" + memo + ")" : ""}`);
  addEventLog("포인트 양도", `${from} → ${to} ${amount}P`);
  document.getElementById("transferAmount").value = "";
  document.getElementById("transferMemo").value = "";
  saveState(); renderAll();
  toast(`${to}에게 ${amount}P 양도 완료!`);
}
function openRankingModal() {
  const earned = [...MEMBERS].sort((a, b) => state.points[b].earned - state.points[a].earned);
  const spent = [...MEMBERS].sort((a, b) => state.points[b].spent - state.points[a].spent);
  document.getElementById("rankEarnedList").innerHTML = earned.map((m, i) => `<div class="list-item"><span>${i + 1}등 ${MEMBER_ICONS[m]} ${m}</span><strong>${state.points[m].earned}P</strong></div>`).join("");
  document.getElementById("rankSpentList").innerHTML = spent.map((m, i) => `<div class="list-item"><span>${i + 1}등 ${MEMBER_ICONS[m]} ${m}</span><strong>${state.points[m].spent}P</strong></div>`).join("");
  openModal("rankingModal");
}


/* ==========================================================================
   [08. 배라 상태 - 몸무게 & 홈 목표 몸무게 요약 & 간식 CRUD]
   ========================================================================== */
function renderHomeWeightCard(targetW) {
  const box = document.getElementById("homeWeightCard");
  if (!box) return;
  const targetLabel = formatKg(targetW);
  const hasWeight = state.weight && state.weight.value > 0;
  const curW = hasWeight ? Number(state.weight.value) : 0;
  const badge = !hasWeight
    ? `<span class="badge badge-blue">측정 전</span>`
    : curW > targetW
      ? `<span class="badge badge-red">+${(curW - targetW).toFixed(2)}kg 초과</span>`
      : `<span class="badge badge-green">정상 범위</span>`;

  box.innerHTML = `
    <div class="card-title"><span>⚖️ 배라 목표 몸무게</span>${badge}</div>
    <div class="summary-row">
      <div class="summary-box"><div class="label">현재 체중</div><div class="val">${hasWeight ? curW.toFixed(2) + "kg" : "-"}</div></div>
      <div class="summary-box"><div class="label">목표 체중</div><div class="val">${targetLabel}kg</div></div>
      <div class="summary-box"><div class="label">차이</div><div class="val">${hasWeight ? (curW > targetW ? "+" : "") + (curW - targetW).toFixed(2) + "kg" : "-"}</div></div>
    </div>`;
}

function renderWeightChart(targetW) {
  const box = document.getElementById("weightChartBox");
  const listEl = document.getElementById("weightHistoryList");
  const data = [...(state.weightHistory || [])]
    .sort((a, b) => (a.date || "").localeCompare(b.date || "") || (a.updatedAt || 0) - (b.updatedAt || 0))
    .slice(-12);

  if (!data.length) {
    box.innerHTML = `<div class="list-sub">몸무게를 측정하면 변화 추세 그래프가 그려집니다.</div>`;
    listEl.innerHTML = "";
    return;
  }

  const W = 340, H = 140, padX = 28, padY = 20;
  const vals = data.map(d => Number(d.value));
  const minV = Math.min(...vals, targetW) - 0.5;
  const maxV = Math.max(...vals, targetW) + 0.5;
  const range = Math.max(0.5, maxV - minV);
  const toX = (i) => data.length === 1 ? W / 2 : padX + (i / (data.length - 1)) * (W - padX * 2);
  const toY = (v) => H - padY - ((v - minV) / range) * (H - padY * 2);
  const pts = data.map((d, i) => `${toX(i).toFixed(1)},${toY(Number(d.value)).toFixed(1)}`).join(" ");
  const targetY = toY(targetW).toFixed(1);

  const circles = data.map((d, i) => {
    const x = toX(i).toFixed(1), y = toY(Number(d.value)).toFixed(1);
    return `
      <circle cx="${x}" cy="${y}" r="4" fill="#E58E35" stroke="#fff" stroke-width="1.5" />
      <text x="${x}" y="${Number(y) - 8}" text-anchor="middle" font-size="9" fill="#4E3629" font-weight="bold">${Number(d.value).toFixed(1)}</text>
      <text x="${x}" y="${H - 5}" text-anchor="middle" font-size="9" fill="#8C6D58">${esc((d.date || "").slice(5))}</text>`;
  }).join("");

  box.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" class="weight-chart-svg">
      <line x1="${padX}" y1="${targetY}" x2="${W - padX}" y2="${targetY}" stroke="#4E8AD8" stroke-dasharray="4 3" stroke-width="1.2" />
      <text x="${W - padX}" y="${Number(targetY) - 4}" text-anchor="end" font-size="9" fill="#4E8AD8" font-weight="bold">목표 ${formatKg(targetW)}kg</text>
      ${data.length > 1 ? `<polyline fill="none" stroke="#E58E35" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${pts}" />` : ""}
      ${circles}
    </svg>`;

  listEl.innerHTML = [...data].reverse().slice(0, 5).map(w => `
    <div class="list-item">
      <div><strong>${Number(w.value).toFixed(2)} kg</strong> <span class="list-sub">· ${esc(w.date)}</span></div>
      <button class="mini-btn del" onclick="deleteWeightEntry('${esc(w.id)}')">삭제</button>
    </div>`).join("");
}

function openTargetWeightModal() {
  document.getElementById("targetWeightInput").value = formatKg(state.targetWeight || DEFAULT_TARGET_WEIGHT);
  openModal("targetWeightModal");
}
function saveTargetWeight() {
  const val = parseFloat(document.getElementById("targetWeightInput").value);
  if (isNaN(val) || val <= 0 || val > 100) return toast("올바른 목표 몸무게를 입력해 주세요.");
  state.targetWeight = +val.toFixed(2);
  addEventLog("목표 체중", `배라 목표 체중을 ${formatKg(state.targetWeight)}kg으로 변경`);
  saveState(); closeModal("targetWeightModal"); renderAll();
  toast(`목표 몸무게 ${formatKg(state.targetWeight)}kg 설정 완료!`);
}
function openWeightModal() { openModal("weightModal"); }
function saveWeight() {
  const a = parseFloat(document.getElementById("wWith").value);
  const b = parseFloat(document.getElementById("wWithout").value);
  if (isNaN(a) || isNaN(b) || a <= b) return toast("올바른 몸무게를 입력해 주세요.");
  const value = +(a - b).toFixed(2), date = todayStr();
  state.weight = { value, date };
  state.weightHistory.push({ id: makeId(), date, value, updatedAt: Date.now() });
  addEventLog("몸무게 측정", `${value}kg 기록`);
  saveState(); closeModal("weightModal"); renderAll();
  toast(`배라 몸무게 ${value}kg 기록 완료!`);
}
function deleteWeightEntry(id) {
  if (!confirm("이 몸무게 기록을 삭제할까요?")) return;
  state.weightHistory = state.weightHistory.filter(x => x.id !== id);
  state.deletedIds.push(id);
  const last = [...state.weightHistory].sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.updatedAt || 0) - (a.updatedAt || 0))[0];
  state.weight = last ? { value: last.value, date: last.date } : { value: 0, date: "" };
  saveState(); renderAll();
}

function renderFavSnackQuickButtons(selectedName = "") {
  const box = document.getElementById("favSnackQuickButtons");
  if (!box) return;
  const list = state.favoriteSnacks || [];
  box.innerHTML = list.length
    ? list.map(name => `<button type="button" class="select-chip ${selectedName === name ? "active" : ""}" onclick="pickFavSnack('${esc(name).replace(/'/g, "\\'")}')">${esc(name)}</button>`).join("")
    : `<span class="list-sub">⚙️ 설정에서 자주 주는 간식을 추가해 보세요.</span>`;
}
function pickFavSnack(name) { document.getElementById("snackName").value = name; renderFavSnackQuickButtons(name); }
function pickSnackCount(n) { document.getElementById("snackCount").value = n; syncSnackCountChips(); }
function syncSnackCountChips() {
  const v = Number(document.getElementById("snackCount").value) || 0;
  document.querySelectorAll("#snackCountButtons .select-chip").forEach((btn, idx) => btn.classList.toggle("active", idx + 1 === v));
}
function pickSnackReason(reason) {
  document.getElementById("snackMemo").value = reason;
  document.querySelectorAll("#snackReasonButtons .select-chip").forEach(btn => btn.classList.toggle("active", btn.textContent.trim() === reason));
}
function openSnackModal(editId = "") {
  document.getElementById("snackEditId").value = editId;
  if (editId) {
    const s = state.snacks.find(x => x.id === editId);
    document.getElementById("snackModalTitle").textContent = "🦴 간식 기록 수정";
    document.getElementById("snackName").value = s ? s.name : "";
    document.getElementById("snackCount").value = s && s.count ? s.count : 1;
    document.getElementById("snackMemo").value = s ? (s.memo || "") : "";
    renderFavSnackQuickButtons(s ? s.name : "");
    pickSnackReason(s ? (s.memo || "") : "");
  } else {
    document.getElementById("snackModalTitle").textContent = "🦴 배라 간식 기록";
    document.getElementById("snackName").value = "";
    document.getElementById("snackCount").value = 1;
    document.getElementById("snackMemo").value = "";
    renderFavSnackQuickButtons("");
    document.querySelectorAll("#snackReasonButtons .select-chip").forEach(btn => btn.classList.remove("active"));
  }
  syncSnackCountChips();
  openModal("snackModal");
}
function saveSnack() {
  const name = document.getElementById("snackName").value.trim();
  if (!name) return toast("간식 이름을 선택하거나 입력해 주세요.");
  const count = Math.max(1, Math.floor(Number(document.getElementById("snackCount").value) || 1));
  const editId = document.getElementById("snackEditId").value;
  const memo = document.getElementById("snackMemo").value.trim();
  if (editId) {
    const idx = state.snacks.findIndex(x => x.id === editId);
    if (idx >= 0) state.snacks[idx] = { ...state.snacks[idx], name, count, memo, updatedAt: Date.now() };
  } else {
    state.snacks.unshift({ id: makeId(), name, count, memo, who: currentUser || "가족", time: nowTimeStr(), updatedAt: Date.now() });
    addEventLog("간식 급여", `${name} ${count}개${memo ? " (" + memo + ")" : ""}`);
  }
  saveState(); closeModal("snackModal"); renderAll();
  toast(`${name} ${count}개 기록 완료!`);
}
function deleteSnack(id) {
  if (!confirm("이 간식 기록을 삭제할까요?")) return;
  state.snacks = state.snacks.filter(x => x.id !== id);
  state.deletedIds.push(id);
  saveState(); renderAll();
}


/* ==========================================================================
   [09. 병원 일기 CRUD]
   ========================================================================== */
function renderHospitalSummaryInto(targetId) {
  const box = document.getElementById(targetId);
  const latest = state.hospital.find(h => h.nextDate) || state.hospital[0];
  if (!latest || !latest.nextDate) {
    box.innerHTML = `<div class="card-title"><span>🏥 다음 병원 & 예방접종</span></div><div class="list-sub">예정된 병원 방문일이 없습니다.</div>`;
    return;
  }
  const diffDays = Math.floor((new Date(todayStr()) - new Date(latest.nextDate)) / 86400000);
  let badge = `<span class="badge badge-blue">🔵 예정</span>`;
  if (diffDays >= 30) badge = `<span class="badge badge-red">🔴 한 달 이상 지남</span>`;
  else if (diffDays > 0) badge = `<span class="badge badge-orange">🟠 예정일 지남</span>`;
  box.innerHTML = `
    <div class="card-title"><span>🏥 다음 병원 & 예방접종</span>${badge}</div>
    <div style="font-size:14px; font-weight:800;">${esc(latest.nextDate)}</div>
    <div class="list-sub">접종 예정: ${esc(latest.vaccine || "기록 없음")}</div>`;
}
function openHospitalModal(editId = "") {
  document.getElementById("hospitalEditId").value = editId;
  if (editId) {
    const h = state.hospital.find(x => x.id === editId);
    document.getElementById("hospitalModalTitle").textContent = "📔 병원 기록 수정";
    document.getElementById("hNote").value = h ? h.note : "";
    document.getElementById("hNextDate").value = h ? (h.nextDate || "") : "";
    document.getElementById("hVaccine").value = h ? (h.vaccine || "") : "";
  } else {
    document.getElementById("hospitalModalTitle").textContent = "📔 병원 일기 기록";
    document.getElementById("hNote").value = "";
    document.getElementById("hNextDate").value = "";
    document.getElementById("hVaccine").value = "";
  }
  openModal("hospitalModal");
}
function saveHospital() {
  const note = document.getElementById("hNote").value.trim();
  if (!note) return toast("문진 내용을 입력해 주세요.");
  const editId = document.getElementById("hospitalEditId").value;
  const nextDate = document.getElementById("hNextDate").value;
  const vaccine = document.getElementById("hVaccine").value.trim();
  if (editId) {
    const idx = state.hospital.findIndex(x => x.id === editId);
    if (idx >= 0) state.hospital[idx] = { ...state.hospital[idx], note, nextDate, vaccine, updatedAt: Date.now() };
  } else {
    state.hospital.unshift({ id: makeId(), date: todayStr(), note, nextDate, vaccine, updatedAt: Date.now() });
    addEventLog("병원 일기", note);
  }
  saveState(); closeModal("hospitalModal"); renderAll();
}
function deleteHospital(id) {
  if (!confirm("이 진료 기록을 삭제할까요?")) return;
  state.hospital = state.hospital.filter(x => x.id !== id);
  state.deletedIds.push(id);
  saveState(); renderAll();
}


/* ==========================================================================
   [10. 외출 캘린더 & 한 줄 주간 보기 & 날짜 세부창 팝업]
   ========================================================================== */
function getCurrentMemberStatus() {
  const d = todayStr(), hhmm = nowTimeStr();
  const result = {};
  MEMBERS.forEach(m => {
    const active = state.schedules.find(s => s.date === d && s.who === m && s.start <= hhmm && hhmm <= s.end);
    result[m] = active ? { out: true, returnTime: active.end, type: active.type } : { out: false };
  });
  return result;
}
function calcAloneOverlap(dateStr) {
  const outByMember = {};
  MEMBERS.forEach(m => { outByMember[m] = []; });
  state.schedules.forEach(s => {
    if (s.date !== dateStr || s.type === "withBaera") return;
    const st = toMin(s.start), en = toMin(s.end);
    if (en > st && outByMember[s.who]) outByMember[s.who].push([st, en]);
  });
  if (MEMBERS.some(m => outByMember[m].length === 0)) return [];
  const intervals = []; let startM = null;
  for (let t = 0; t < 1440; t++) {
    const allOut = MEMBERS.every(m => outByMember[m].some(([a, b]) => a <= t && t < b));
    if (allOut && startM === null) startM = t;
    else if (!allOut && startM !== null) { intervals.push([startM, t]); startM = null; }
  }
  if (startM !== null) intervals.push([startM, 1440]);
  return intervals.map(([a, b]) => `${toHHMM(a)}~${toHHMM(b)}`);
}
function changeWeek(delta) { weekOffset += delta; renderWeeklyFamilySchedule(); }
function resetWeekToday() { weekOffset = 0; renderWeeklyFamilySchedule(); }
function renderWeeklyFamilySchedule() {
  const box = document.getElementById("weeklyScheduleAndAlone");
  const titleEl = document.getElementById("weekTitle");
  if (!box || !titleEl) return;
  const now = new Date();
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() + weekOffset * 7);
  const weekEnd = new Date(weekStart); weekEnd.setDate(weekStart.getDate() + 6);
  const labelPrefix = weekOffset === 0 ? "이번 주" : weekOffset === -1 ? "지난 주" : weekOffset === 1 ? "다음 주" : `${weekStart.getMonth() + 1}월`;
  titleEl.textContent = `${labelPrefix} (${weekStart.getMonth() + 1}/${weekStart.getDate()}~${weekEnd.getMonth() + 1}/${weekEnd.getDate()})`;

  const dows = ["일", "월", "화", "수", "목", "금", "토"];
  let html = `<div class="week-strip-grid">`;
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart); d.setDate(weekStart.getDate() + i);
    const ds = formatLocalDate(d), isToday = ds === todayStr();
    const isWarn = calcAloneOverlap(ds).length > 0;
    const dayItems = state.schedules.filter(s => s.date === ds).sort((a, b) => (a.start || "").localeCompare(b.start || ""));
    const chipsHtml = dayItems.slice(0, 2).map(s => `<div class="ws-chip ${esc(s.type)}">${esc(s.memo ? s.memo : s.who)}</div>`).join("");
    const moreHtml = dayItems.length > 2 ? `<div class="ws-more">+${dayItems.length - 2}</div>` : "";
    html += `<div class="week-strip-col ${isToday ? "today" : ""} ${isWarn ? "warn" : ""}" onclick="openDayDetailModal('${ds}')">
      <span class="ws-dow">${dows[i]}</span>
      <span class="ws-date">${d.getDate()}</span>
      <div class="ws-chips">${chipsHtml}${moreHtml}</div>
      <span style="font-size:9px; margin-top:auto;">${isWarn ? "⚠️" : ""}</span>
    </div>`;
  }
  box.innerHTML = html + `</div>`;
}
function openDayDetailModal(ds) { detailDateStr = ds; renderDayDetailModal(); openModal("dayDetailModal"); }
function moveDetailDay(delta) {
  const d = new Date(detailDateStr + "T00:00:00"); d.setDate(d.getDate() + delta);
  detailDateStr = formatLocalDate(d); renderDayDetailModal();
}
function addScheduleFromDetail() { closeModal("dayDetailModal"); openScheduleModal(detailDateStr); }
function renderDayDetailModal() {
  document.getElementById("dayDetailTitle").textContent = `${detailDateStr === todayStr() ? "오늘 · " : ""}${dayLabel(detailDateStr)}`;
  const overlaps = calcAloneOverlap(detailDateStr);
  document.getElementById("dayDetailAloneBadge").innerHTML = overlaps.length
    ? `<span class="badge badge-red">⚠️ 혼자 ${overlaps.join(", ")}</span>`
    : `<span class="badge badge-green">✅ 안심</span>`;
  const dayItems = state.schedules.filter(s => s.date === detailDateStr).sort((a, b) => (a.start || "").localeCompare(b.start || ""));
  document.getElementById("dayDetailList").innerHTML = dayItems.length
    ? dayItems.map(s => `<div class="list-item">
        <div><div><strong>${getSchIcon(s)} ${esc(s.who)}</strong> <span class="list-sub">${esc(s.start)} ~ ${esc(s.end)}</span></div>
        <div class="list-sub">사유: ${esc(s.memo || "내용 없음")}</div></div>
        <div class="item-actions">
          <button class="mini-btn" onclick="closeModal('dayDetailModal'); openScheduleModal('${esc(s.date)}','${esc(s.id)}')">수정</button>
          <button class="mini-btn del" onclick="deleteSchedule('${esc(s.id)}'); renderDayDetailModal();">삭제</button>
        </div></div>`).join("")
    : `<div class="list-sub" style="padding:12px 0; text-align:center;">등록된 일정이 없습니다.</div>`;
}
function changeCalMonth(delta) { calView = new Date(calView.getFullYear(), calView.getMonth() + delta, 1); renderCalendar(); }
function getSchIcon(s) { return s.type === "withBaera" ? "🐶" : s.type === "personal" ? "✈️" : (MEMBER_ICONS[s.who] || "👤"); }
function renderCalendar() {
  const year = calView.getFullYear(), month = calView.getMonth();
  document.getElementById("calMonthTitle").textContent = `${year}년 ${month + 1}월`;
  const dows = ["일", "월", "화", "수", "목", "금", "토"];
  const firstDay = new Date(year, month, 1).getDay(), lastDate = new Date(year, month + 1, 0).getDate();
  let html = dows.map(d => `<div class="cal-dow">${d}</div>`).join("");
  for (let i = 0; i < firstDay; i++) html += `<div class="cal-day empty"></div>`;
  for (let d = 1; d <= lastDate; d++) {
    const ds = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const items = state.schedules.filter(s => s.date === ds);
    html += `<div class="cal-day ${ds === todayStr() ? "today" : ""}" onclick="openDayDetailModal('${ds}')">
      <span class="cal-num">${d}</span>
      <span class="cal-icons">${items.slice(0, 3).map(getSchIcon).join("")}</span>
      ${items.length ? `<span class="cal-count">${items.length}건</span>` : `<span></span>`}
    </div>`;
  }
  document.getElementById("monthGrid").innerHTML = html;
}
function openScheduleModal(ds, editId = "") {
  document.getElementById("schEditId").value = editId;
  document.getElementById("schDate").value = ds;
  if (editId) {
    const s = state.schedules.find(x => x.id === editId);
    document.getElementById("scheduleModalTitle").textContent = `${ds} 일정 수정`;
    document.getElementById("schStart").value = s ? s.start : "14:00";
    document.getElementById("schEnd").value = s ? s.end : "18:00";
    document.getElementById("schMemo").value = s ? (s.memo || "") : "";
    selectScheduleType(s ? s.type : "routine");
  } else {
    document.getElementById("scheduleModalTitle").textContent = `${ds} 일정 추가`;
    document.getElementById("schStart").value = "14:00";
    document.getElementById("schEnd").value = "18:00";
    document.getElementById("schMemo").value = "";
    selectScheduleType("routine");
  }
  openModal("scheduleModal");
}
function selectScheduleType(type) {
  document.getElementById("schType").value = type;
  document.querySelectorAll(".type-btn").forEach(btn => btn.classList.toggle("active", btn.dataset.type === type));
  updateSchedulePointPreview();
}
function calcPersonalCost(ds) {
  const base = (state.rules || DEFAULT_RULES).personalCost;
  const diff = Math.ceil((new Date(ds) - new Date(todayStr())) / 86400000);
  return diff >= 14 ? Math.round(base * 0.5) : diff <= 3 ? Math.round(base * 1.5) : base;
}
function updateSchedulePointPreview() {
  const ds = document.getElementById("schDate").value, type = document.getElementById("schType").value;
  const el = document.getElementById("schPointPreview"), bonus = (state.rules || DEFAULT_RULES).withBaeraBonus;
  el.textContent = type === "personal" ? `예상 차감: -${calcPersonalCost(ds)}P (2주 전 50% 감면, 3일 전 50% 할증)`
    : type === "withBaera" ? `배라 동반 외출 적립: +${bonus}P` : `루틴 일정: 점수 변동 없음 (0P)`;
}
function saveSchedule() {
  const editId = document.getElementById("schEditId").value, user = currentUser || "찬희";
  const ds = document.getElementById("schDate").value, type = document.getElementById("schType").value;
  const start = document.getElementById("schStart").value, end = document.getElementById("schEnd").value;
  const memo = document.getElementById("schMemo").value.trim(), bonus = (state.rules || DEFAULT_RULES).withBaeraBonus;
  if (editId) {
    const idx = state.schedules.findIndex(x => x.id === editId);
    if (idx >= 0) {
      const old = state.schedules[idx];
      if (old.pointDelta) {
        if (old.pointDelta > 0) state.points[old.who].earned = Math.max(0, state.points[old.who].earned - old.pointDelta);
        else state.points[old.who].spent = Math.max(0, state.points[old.who].spent + old.pointDelta);
      }
      let newDelta = 0;
      if (type === "personal") {
        const cost = calcPersonalCost(ds);
        if (getBalance(old.who) < cost) return toast("보유 점수가 부족해요!");
        state.points[old.who].spent += cost; newDelta = -cost;
      } else if (type === "withBaera") { state.points[old.who].earned += bonus; newDelta = bonus; }
      state.schedules[idx] = { ...old, date: ds, type, start, end, memo, pointDelta: newDelta, updatedAt: Date.now() };
    }
  } else {
    let pointDelta = 0;
    if (type === "personal") {
      const cost = calcPersonalCost(ds);
      if (getBalance(user) < cost) return toast("보유 점수가 부족해요!");
      state.points[user].spent += cost; pointDelta = -cost;
      addPointLog(user, -cost, `개인 외출 (${ds})`);
    } else if (type === "withBaera") {
      state.points[user].earned += bonus; pointDelta = bonus;
      addPointLog(user, bonus, `배라 동반 외출 (${ds})`);
    }
    state.schedules.push({ id: makeId(), date: ds, who: user, type, start, end, memo, pointDelta, updatedAt: Date.now() });
    addEventLog("일정 등록", `${ds} ${start}~${end} ${memo || type}`);
  }
  saveState(); closeModal("scheduleModal"); renderAll();
  toast("일정이 저장되었습니다!");
}
function deleteSchedule(id) {
  const s = state.schedules.find(x => x.id === id);
  if (!s || !confirm("이 일정을 삭제하고 관련 점수를 되돌릴까요?")) return;
  if (s.pointDelta) {
    if (s.pointDelta > 0) state.points[s.who].earned = Math.max(0, state.points[s.who].earned - s.pointDelta);
    else state.points[s.who].spent = Math.max(0, state.points[s.who].spent + s.pointDelta);
  }
  state.schedules = state.schedules.filter(x => x.id !== id);
  state.deletedIds.push(id);
  saveState(); renderAll();
}


/* ==========================================================================
   [11. 산책 GPS 측정 & 연속 산책 스트릭]
   ========================================================================== */
function renderWalkStreak() {
  const dateSet = new Set(state.walks.map(w => w.date));
  let streak = 0; const cur = new Date();
  if (!dateSet.has(formatLocalDate(cur))) cur.setDate(cur.getDate() - 1);
  while (dateSet.has(formatLocalDate(cur))) { streak++; cur.setDate(cur.getDate() - 1); }
  const wsDate = new Date(); wsDate.setDate(wsDate.getDate() - 6);
  const weekWalks = state.walks.filter(w => w.date >= formatLocalDate(wsDate));
  const totalMin = weekWalks.reduce((a, b) => a + (Number(b.minutes) || 0), 0);
  const totalKm = (weekWalks.reduce((a, b) => a + (Number(b.meters) || 0), 0) / 1000).toFixed(2);
  document.getElementById("walkStreakBox").innerHTML = `
    <div class="summary-row">
      <div class="summary-box"><div class="label">연속 산책</div><div class="val" style="color:var(--orange);">${streak}일 🔥</div></div>
      <div class="summary-box"><div class="label">최근 7일 횟수</div><div class="val">${weekWalks.length}회</div></div>
      <div class="summary-box"><div class="label">총 거리/시간</div><div class="val">${totalKm}km · ${totalMin}분</div></div>
    </div>`;
}
function renderWalkSummaryInto(targetId) {
  const box = document.getElementById(targetId), last = state.walks[0];
  if (!last) {
    box.innerHTML = `<div class="card-title"><span>🐾 최근 산책 요약</span></div><div class="list-sub">아직 산책 기록이 없습니다.</div>`;
    return;
  }
  box.innerHTML = `
    <div class="card-title"><span>🐾 최근 산책 요약</span><span class="list-sub">${esc(last.date)} · ${esc(last.who)}</span></div>
    <div class="summary-row">
      <div class="summary-box"><div class="label">산책 시간</div><div class="val">${last.minutes}분</div></div>
      <div class="summary-box"><div class="label">이동 거리</div><div class="val">${last.meters >= 1000 ? (last.meters / 1000).toFixed(2) + "km" : last.meters + "m"}</div></div>
      <div class="summary-box"><div class="label">획득 점수</div><div class="val">+${last.points}P</div></div>
    </div>`;
}
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000, toRad = x => x * Math.PI / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
async function fetchAddress(lat, lon) {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=ko`);
    const data = await res.json();
    state.lastAddress = data.display_name ? data.display_name.split(",").slice(0, 3).join(" ") : `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
  } catch { state.lastAddress = `${lat.toFixed(4)}, ${lon.toFixed(4)}`; }
  saveState(); renderAll();
}
function updateCurrentLocation() {
  if (!navigator.geolocation) return toast("위치 기능을 지원하지 않습니다.");
  navigator.geolocation.getCurrentPosition(pos => fetchAddress(pos.coords.latitude, pos.coords.longitude), () => toast("위치 권한을 허용해 주세요."), { enableHighAccuracy: true });
}
async function requestWakeLock() { try { if ("wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen"); } catch {} }
function startGpsWatch() {
  if (!navigator.geolocation || watchId !== null) return;
  watchId = navigator.geolocation.watchPosition(pos => {
    if (!state.activeWalk) return;
    if (lastPos) state.activeWalk.meters += haversine(lastPos.lat, lastPos.lon, pos.coords.latitude, pos.coords.longitude);
    else fetchAddress(pos.coords.latitude, pos.coords.longitude);
    lastPos = { lat: pos.coords.latitude, lon: pos.coords.longitude };
    document.getElementById("walkLocInfo").textContent = `📍 ${state.lastAddress || "위치 수신 중..."}`;
    updateWalkUI();
  }, () => {}, { enableHighAccuracy: true });
}
function updateWalkUI() {
  if (!state.activeWalk) return;
  const r = state.rules || DEFAULT_RULES;
  const sec = Math.floor((Date.now() - state.activeWalk.startTs) / 1000), min = Math.floor(sec / 60), meters = Math.round(state.activeWalk.meters);
  const pts = r.walkBase + (min * r.walkPerMin) + (Math.floor(meters / 100) * r.walkPer100m);
  document.getElementById("walkTime").textContent = `${min}분 ${sec % 60}초`;
  document.getElementById("walkDist").textContent = `${meters} m`;
  document.getElementById("walkEstPts").textContent = `${pts} P`;
}
function toggleWalk() {
  const r = state.rules || DEFAULT_RULES;
  if (!state.activeWalk) {
    state.activeWalk = { who: currentUser || "찬희", startTs: Date.now(), meters: 0 };
    lastPos = null; walkTimerId = setInterval(updateWalkUI, 1000);
    requestWakeLock(); startGpsWatch();
    addEventLog("산책 시작", "배라 산책을 시작했어요!");
    saveState(); renderAll();
  } else {
    clearInterval(walkTimerId); walkTimerId = null;
    if (watchId !== null && navigator.geolocation) { navigator.geolocation.clearWatch(watchId); watchId = null; }
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
    const min = Math.max(1, Math.floor((Date.now() - state.activeWalk.startTs) / 60000));
    const meters = Math.round(state.activeWalk.meters);
    const pts = r.walkBase + (min * r.walkPerMin) + (Math.floor(meters / 100) * r.walkPer100m);
    const who = state.activeWalk.who;
    state.walks.unshift({ id: makeId(), who, date: todayStr(), minutes: min, meters, points: pts, updatedAt: Date.now() });
    state.points[who].earned += pts;
    addPointLog(who, pts, `산책 완료 (${min}분, ${meters}m)`);
    addEventLog("산책 완료", `${min}분, ${meters}m (+${pts}P)`);
    state.activeWalk = null;
    saveState(); renderAll();
    toast(`산책 완료! ${who}님에게 +${pts}P 적립!`);
  }
}
function deleteWalk(id) {
  const w = state.walks.find(x => x.id === id);
  if (!w || !confirm("이 산책 기록을 삭제하고 적립된 점수를 회수할까요?")) return;
  state.points[w.who].earned = Math.max(0, state.points[w.who].earned - (w.points || 0));
  state.walks = state.walks.filter(x => x.id !== id);
  state.deletedIds.push(id);
  saveState(); renderAll();
}


/* ==========================================================================
   [12. 전체 화면 렌더링 (renderAll)]
   ========================================================================== */
function renderAll() {
  const r = state.rules || DEFAULT_RULES;
  document.getElementById("userChip").textContent = currentUser ? `${MEMBER_ICONS[currentUser]} ${currentUser}` : "로그인";
  const bal = currentUser ? getBalance(currentUser) : 0;
  document.getElementById("calMyPoint").textContent = `${bal} P ▾`;
  document.getElementById("walletMyPoint").textContent = `${bal} P ▾`;
  document.getElementById("walkRuleText").textContent = `기본 ${r.walkBase}P + 1분당 ${r.walkPerMin}P + 100m당 ${r.walkPer100m}P`;
  document.getElementById("schWithBaeraSub").textContent = `+${r.withBaeraBonus}점`;
  document.getElementById("schPersonalSub").textContent = `-${r.personalCost}점`;

  const targetW = (Number(state.targetWeight) > 0) ? Number(state.targetWeight) : DEFAULT_TARGET_WEIGHT;
  const targetLabel = formatKg(targetW);
  document.getElementById("targetWeightBadge").textContent = `목표 ${targetLabel}kg`;
  const hasWeight = state.weight && state.weight.value > 0;
  const currentW = hasWeight ? Number(state.weight.value) : 0;
  document.getElementById("weightValue").textContent = hasWeight ? `${currentW.toFixed(2)} kg` : "- kg";
  document.getElementById("weightDate").textContent = state.weight.date ? `최근 측정일: ${state.weight.date}` : "최근 측정일: 없음";
  document.getElementById("weightAlert").innerHTML = !hasWeight
    ? `<div class="list-sub">몸무게를 측정해 기록해 주세요. (현재 목표: ${targetLabel}kg)</div>`
    : currentW > targetW
      ? `<div class="badge badge-red">⚠️ 목표 체중(${targetLabel}kg) ${(currentW - targetW).toFixed(2)}kg 초과!</div>`
      : `<div class="badge badge-green">✅ 목표 체중(${targetLabel}kg) 범위입니다. (${+(targetW - currentW).toFixed(2)}kg 여유)</div>`;

  renderHomeWeightCard(targetW);
  renderWeightChart(targetW);

  document.getElementById("snackList").innerHTML = state.snacks.length
    ? state.snacks.map(s => `<div class="list-item">
        <div><strong>${esc(s.name)} ${s.count ? `${esc(s.count)}개` : ""}</strong>
        <div class="list-sub">${esc(s.who)} · ${esc(s.time)}${s.memo ? " · " + esc(s.memo) : ""}</div></div>
        <div class="item-actions">
          <button class="mini-btn" onclick="openSnackModal('${esc(s.id)}')">수정</button>
          <button class="mini-btn del" onclick="deleteSnack('${esc(s.id)}')">삭제</button>
        </div></div>`).join("")
    : `<div class="list-sub">기록된 간식이 없습니다.</div>`;

  renderHospitalSummaryInto("hospitalNextCard");
  document.getElementById("hospitalList").innerHTML = state.hospital.length
    ? state.hospital.map(h => `<div class="list-item" style="display:block;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>${esc(h.date)}</strong>
          <div class="item-actions">
            <button class="mini-btn" onclick="openHospitalModal('${esc(h.id)}')">수정</button>
            <button class="mini-btn del" onclick="deleteHospital('${esc(h.id)}')">삭제</button>
          </div></div>
        <div style="margin-top:4px;">${esc(h.note)}</div>
        <div class="list-sub">다음 방문: ${esc(h.nextDate || "-")} · 접종: ${esc(h.vaccine || "없음")}</div></div>`).join("")
    : `<div class="list-sub">기록된 진료 내역이 없습니다.</div>`;

  const statuses = getCurrentMemberStatus();
  const homeMembers = MEMBERS.filter(m => !statuses[m].out);
  const withBaeraOut = MEMBERS.find(m => statuses[m].out && statuses[m].type === "withBaera");
  const banner = document.getElementById("homeBanner"), locRow = document.getElementById("homeLocRow");
  banner.className = "status-banner";
  if (state.activeWalk) {
    banner.classList.add("walk");
    document.getElementById("homeBannerTitle").textContent = `지금 ${state.activeWalk.who}와 산책 중이에요!`;
    document.getElementById("homeBannerSub").textContent = `배라 아이콘을 눌러 사진을 확인하세요`;
    locRow.style.display = "flex";
    document.getElementById("homeLocationPill").textContent = `📍 ${state.lastAddress || "현재 위치 확인 중..."}`;
  } else if (withBaeraOut) {
    banner.classList.add("walk");
    document.getElementById("homeBannerTitle").textContent = `지금 ${withBaeraOut}와 외출 중이에요!`;
    document.getElementById("homeBannerSub").textContent = `${statuses[withBaeraOut].returnTime} 귀가 예정`;
    locRow.style.display = "flex";
    document.getElementById("homeLocationPill").textContent = `📍 ${state.lastAddress || "외출 위치 확인 중..."}`;
  } else if (homeMembers.length > 0) {
    banner.classList.add("safe");
    document.getElementById("homeBannerTitle").textContent = `집에 ${homeMembers.join(", ")}와 함께 있어요!`;
    document.getElementById("homeBannerSub").textContent = `왼쪽 배라 아이콘을 누르면 구글 포토로 이동해요`;
    locRow.style.display = "none";
  } else {
    banner.classList.add("alone");
    document.getElementById("homeBannerTitle").textContent = `혼자 집을 지키고 있어요`;
    document.getElementById("homeBannerSub").textContent = `빨리 돌아와 주세요!`;
    locRow.style.display = "none";
  }

  document.getElementById("familyGrid").innerHTML = MEMBERS.map(m => {
    const st = statuses[m];
    return `<div class="member-card"><div class="member-icon">${MEMBER_ICONS[m]}</div>
      <div><div class="member-name">${m}</div>
      <div class="member-state ${st.out ? "out" : "home"}">${st.out ? "외출 중" : "재택"}</div>
      ${st.out ? `<div class="member-return">${esc(st.returnTime)} 귀가 예정</div>` : ""}</div></div>`;
  }).join("");

  try { renderWalkSummaryInto("homeWalkSummary"); } catch {}
  try { renderHospitalSummaryInto("homeHospitalCard"); } catch {}
  try { renderWeeklyFamilySchedule(); } catch {}
  try { renderCalendar(); } catch {}
  try { renderWalkStreak(); } catch {}
  try { renderWalkSummaryInto("walletWalkSummary"); } catch {}
  try { renderPointsSection(); } catch {}

  document.getElementById("walkHistory").innerHTML = state.walks.length
    ? state.walks.map(w => `<div class="list-item">
        <div><strong>${esc(w.who)} · ${w.minutes}분 (${w.meters}m)</strong><div class="list-sub">${esc(w.date)} · +${w.points}P</div></div>
        <button class="mini-btn del" onclick="deleteWalk('${esc(w.id)}')">삭제</button></div>`).join("")
    : `<div class="list-sub">산책 기록이 없습니다.</div>`;

  const wBtn = document.getElementById("walkToggleBtn");
  if (state.activeWalk) {
    wBtn.textContent = "🏁 산책 완료!"; wBtn.className = "btn btn-danger";
    if (!walkTimerId) walkTimerId = setInterval(updateWalkUI, 1000);
    updateWalkUI();
  } else { wBtn.textContent = "🐾 산책 가자!"; wBtn.className = "btn btn-primary"; }
}


/* ==========================================================================
   [13. 앱 초기화 & 캐시 강제 삭제 & 자동 동기화]
   ========================================================================== */
async function clearOldAppCaches() {
  try {
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      regs.forEach(r => r.update());
    }
  } catch {}
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    clearOldAppCaches();
    if (state.activeWalk) {
      if (!walkTimerId) walkTimerId = setInterval(updateWalkUI, 1000);
      requestWakeLock(); startGpsWatch(); updateWalkUI();
    }
  }
});

/* ==========================================================================
   [14. 배라 멍멍! 소리 합성 및 스플래시 실행]
   ========================================================================== */
function makeBarkSaturationCurve(amount) {
  const n = 256;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x));
  }
  return curve;
}

function getSharedAudioContext() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playDogBarkSound() {
  try {
    const ctx = getSharedAudioContext();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    if (ctx.state !== "running") return false;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(1.35, now);

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-10, now);
    comp.knee.setValueAtTime(12, now);
    comp.ratio.setValueAtTime(8, now);
    comp.attack.setValueAtTime(0.003, now);
    comp.release.setValueAtTime(0.12, now);

    const outLp = ctx.createBiquadFilter();
    outLp.type = "lowpass";
    outLp.frequency.setValueAtTime(3600, now);

    masterGain.connect(outLp);
    outLp.connect(comp);
    comp.connect(ctx.destination);

    const satCurve = makeBarkSaturationCurve(6);

    function bark(startTime, pitchScale, duration, volume) {
      const stopAt = startTime + duration + 0.06;
      const tAttack = startTime + Math.min(0.024, duration * 0.16);
      const tPeak = startTime + duration * 0.24;
      const tMid = startTime + duration * 0.50;
      const tDrop = startTime + duration * 0.80;
      const tEnd = startTime + duration + 0.03;

      // 1. 성대 원음 (배음이 풍부한 톱니파 + 저역 보조파 + 거친 성대 진동 FM)
      const osc1 = ctx.createOscillator();
      osc1.type = "sawtooth";
      osc1.frequency.setValueAtTime(300 * pitchScale, startTime);
      osc1.frequency.exponentialRampToValueAtTime(560 * pitchScale, tPeak);
      osc1.frequency.exponentialRampToValueAtTime(500 * pitchScale, tMid);
      osc1.frequency.exponentialRampToValueAtTime(220 * pitchScale, tEnd);

      const oscSub = ctx.createOscillator();
      oscSub.type = "triangle";
      oscSub.frequency.setValueAtTime(150 * pitchScale, startTime);
      oscSub.frequency.exponentialRampToValueAtTime(280 * pitchScale, tPeak);
      oscSub.frequency.exponentialRampToValueAtTime(110 * pitchScale, tEnd);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.28, startTime);

      const lfo = ctx.createOscillator();
      lfo.type = "sawtooth";
      lfo.frequency.setValueAtTime(68, startTime);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(28 * pitchScale, startTime);
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);

      // 2. 숨소리/거친 질감 노이즈
      const noiseLen = Math.floor(ctx.sampleRate * (duration + 0.06));
      const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const noiseData = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        noiseData[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.55, startTime);
      noiseGain.gain.exponentialRampToValueAtTime(0.18, tMid);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, tEnd);

      // 3. 성대 포화(따뜻한 목울림 질감) -> 3단 포먼트 필터("멍!" 공명)
      const exciter = ctx.createGain();
      exciter.gain.setValueAtTime(0.9, startTime);
      const shaper = ctx.createWaveShaper();
      shaper.curve = satCurve;
      shaper.oversample = "2x";

      osc1.connect(exciter);
      oscSub.connect(subGain);
      subGain.connect(exciter);
      noise.connect(noiseGain);
      noiseGain.connect(exciter);
      exciter.connect(shaper);

      const envGain = ctx.createGain();
      envGain.gain.setValueAtTime(0.001, startTime);
      envGain.gain.exponentialRampToValueAtTime(Math.max(0.01, volume), tAttack);
      envGain.gain.exponentialRampToValueAtTime(Math.max(0.01, volume * 0.85), tMid);
      envGain.gain.exponentialRampToValueAtTime(Math.max(0.01, volume * 0.28), tDrop);
      envGain.gain.exponentialRampToValueAtTime(0.001, tEnd);

      // F1: 둥근 목/가슴 공명, F2: 입 벌림("어->우"), F3: 주둥이 명료도
      const formants = [
        { f0: 680, f1: 860, f2: 500, q: 4.2, g: 1.5 },
        { f0: 1500, f1: 1950, f2: 980, q: 4.8, g: 1.0 },
        { f0: 2750, f1: 3050, f2: 2150, q: 3.8, g: 0.45 }
      ];
      formants.forEach((fm) => {
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.Q.setValueAtTime(fm.q, startTime);
        bp.frequency.setValueAtTime(fm.f0 * pitchScale, startTime);
        bp.frequency.exponentialRampToValueAtTime(fm.f1 * pitchScale, tPeak);
        bp.frequency.exponentialRampToValueAtTime(fm.f2 * pitchScale, tEnd);

        const fg = ctx.createGain();
        fg.gain.setValueAtTime(fm.g, startTime);

        shaper.connect(bp);
        bp.connect(fg);
        fg.connect(envGain);
      });

      // 4. 시작 어택 파열음("ㅂ/ㅎ" 호흡 터짐)
      const puffLen = Math.floor(ctx.sampleRate * 0.055);
      const puffBuf = ctx.createBuffer(1, puffLen, ctx.sampleRate);
      const puffData = puffBuf.getChannelData(0);
      for (let i = 0; i < puffLen; i++) {
        puffData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.014));
      }
      const puff = ctx.createBufferSource();
      puff.buffer = puffBuf;
      const puffBp = ctx.createBiquadFilter();
      puffBp.type = "bandpass";
      puffBp.frequency.setValueAtTime(1800 * pitchScale, startTime);
      puffBp.Q.setValueAtTime(1.4, startTime);
      const puffGain = ctx.createGain();
      puffGain.gain.setValueAtTime(0.45 * volume, startTime);
      puffGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.05);

      puff.connect(puffBp);
      puffBp.connect(puffGain);
      puffGain.connect(masterGain);

      envGain.connect(masterGain);

      osc1.start(startTime);
      oscSub.start(startTime);
      lfo.start(startTime);
      noise.start(startTime);
      puff.start(startTime);

      osc1.stop(stopAt);
      oscSub.stop(stopAt);
      lfo.stop(stopAt);
      noise.stop(stopAt);
      puff.stop(startTime + 0.055);
    }

    // "멍! 멍!" 두 번 자연스럽게 짖기 (첫 소리는 살짝 높고 짧게, 둘째 소리는 낮고 여유 있게)
    bark(now + 0.03, 1.0, 0.16, 1.0);
    bark(now + 0.30, 0.90, 0.19, 0.88);
    return true;
  } catch (e) {
    console.log("Audio bark failed:", e);
    return false;
  }
}

// 스플래시 화면 제어
function runSplashScreen() {
  const splash = document.getElementById("splash-screen");
  if (!splash) return;

  let barkPlayed = false;

  const tryBark = () => {
    if (barkPlayed) return;
    if (playDogBarkSound()) {
      barkPlayed = true;
    }
  };

  // 모바일 자동재생 제한 대응: 첫 터치/클릭 시 오디오 잠금 해제 후 재생
  const unlockAndBark = () => {
    if (barkPlayed) return;
    try {
      const ctx = getSharedAudioContext();
      if (ctx.state === "suspended") {
        ctx.resume().then(() => tryBark()).catch(() => {});
      } else {
        tryBark();
      }
    } catch {}
  };
  document.addEventListener("pointerdown", unlockAndBark, { once: true });
  document.addEventListener("click", unlockAndBark, { once: true });

  // 실행 0.25초 후 자동 재생 시도
  setTimeout(() => {
    tryBark();
  }, 250);

  // 2초 뒤 스플래시 페이드아웃
  setTimeout(() => {
    splash.classList.add("fade-out");
    setTimeout(() => {
      splash.style.display = "none";
      if (!currentUser) openLoginModal();
    }, 500);
  }, 2000);
}

// 앱 실행
clearOldAppCaches();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js?v=6");
renderAll();
checkPinLock();
checkBirthdayAlerts();
if (state.activeWalk) { requestWakeLock(); startGpsWatch(); }
syncFromCloud(false);
setInterval(() => { if (!state.activeWalk) syncFromCloud(false); }, 15000);

// 스플래시 시작
runSplashScreen();