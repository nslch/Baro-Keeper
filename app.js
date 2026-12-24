/* ==========================================================================
   [01. 기본 설정 & 상수]
   ========================================================================== */
const API_URL = "https://script.google.com/macros/s/AKfycbw1ySt9GCP5f7zO81kGQOYO3QSWwHmAIxzqwMvPD96KVRA3eplXrCU-YyNXXAUKJ_M/exec";

const MEMBERS = ["아빠", "엄마", "찬희", "찬영이"];
const DEFAULT_MEMBER_ICONS = { "아빠": "👨", "엄마": "👩", "찬희": "🧑", "찬영이": "👦" };
const MEMBER_ICONS = DEFAULT_MEMBER_ICONS;
const EMOJI_PALETTE = [
  "👨", "👩", "🧑", "👦", "👧", "🧔", "👱‍♀️",
  "👴", "👵", "🧒", "🐶", "🐱", "🐻", "🐼",
  "🦊", "🐰", "🦁", "🐯", "🐨", "🐸", "🐥",
  "🦄", "🐝", "🦋", "🌻", "🍀", "⭐", "🌈",
  "🔥", "💎", "👑", "🎀", "⚽", "🎮", "☕"
];
const USER_KEY = "BaroKeeperUser";
const CACHE_KEY = "BaroKeeperCache_v4";
const SETTINGS_KEY = "BaroKeeperSettings";
const FAV_TIMES_KEY = "BaroKeeperFavTimes";
const MEMBER_ICONS_KEY = "BaroKeeperMemberIcons";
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
const DEFAULT_TARGET_GIRTH = 0;
const DEFAULT_MEALS_PER_DAY = 2;
const DEFAULT_FOOD_KCAL_100G = 350;
const STEP_STRIDE_M = 0.67;
const CARD_LONG_CM = 8.56;
const CARD_SHORT_CM = 5.40;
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
  girth: { value: 0, date: "", method: "" },
  girthHistory: [],
  targetGirth: DEFAULT_TARGET_GIRTH,
  mealsPerDay: DEFAULT_MEALS_PER_DAY,
  foodKcalPer100g: DEFAULT_FOOD_KCAL_100G,
  snackKcalMap: {},
  photoAlbumUrl: "",
  favoriteSnacks: [...DEFAULT_FAV_SNACKS],
  favoriteTimes: {},
  memberIcons: { ...DEFAULT_MEMBER_ICONS },
  memberIconsUpdatedAt: {},
  rules: { ...DEFAULT_RULES },
  familyPin: "",
  settingsUpdatedAt: 0,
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
let isPointMutating = false;
let lastSaveTs = 0;

function getMemberIcon(name) {
  const custom = state && state.memberIcons && state.memberIcons[name];
  if (typeof custom === "string" && custom.trim()) return custom.trim();
  return DEFAULT_MEMBER_ICONS[name] || "👤";
}

function normalizeMemberIcons(raw) {
  const out = { ...DEFAULT_MEMBER_ICONS };
  if (raw && typeof raw === "object") {
    MEMBERS.forEach(m => {
      if (typeof raw[m] === "string" && raw[m].trim()) out[m] = raw[m].trim();
    });
  }
  return out;
}

function normalizeMemberIconsUpdatedAt(raw) {
  const out = {};
  MEMBERS.forEach(m => { out[m] = 0; });
  if (raw && typeof raw === "object") {
    MEMBERS.forEach(m => { out[m] = Number(raw[m]) || 0; });
  }
  return out;
}

function mergeMemberIcons(localIcons, localTs, remoteIcons, remoteTs) {
  const lI = normalizeMemberIcons(localIcons);
  const rI = normalizeMemberIcons(remoteIcons);
  const lT = normalizeMemberIconsUpdatedAt(localTs);
  const rT = normalizeMemberIconsUpdatedAt(remoteTs);
  const icons = { ...DEFAULT_MEMBER_ICONS };
  const updatedAt = {};
  MEMBERS.forEach(m => {
    if (lT[m] > rT[m]) {
      icons[m] = lI[m];
      updatedAt[m] = lT[m];
    } else if (rT[m] > lT[m]) {
      icons[m] = rI[m];
      updatedAt[m] = rT[m];
    } else if (lI[m] !== DEFAULT_MEMBER_ICONS[m] && rI[m] === DEFAULT_MEMBER_ICONS[m]) {
      icons[m] = lI[m];
      updatedAt[m] = lT[m];
    } else {
      icons[m] = rI[m];
      updatedAt[m] = Math.max(lT[m], rT[m]);
    }
  });
  return { icons, updatedAt };
}

function saveMemberIconsBackup(icons, updatedAt) {
  try {
    localStorage.setItem(MEMBER_ICONS_KEY, JSON.stringify({
      icons: normalizeMemberIcons(icons),
      updatedAt: normalizeMemberIconsUpdatedAt(updatedAt)
    }));
  } catch {}
}

function loadMemberIconsBackup() {
  try {
    const raw = localStorage.getItem(MEMBER_ICONS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return {
      icons: normalizeMemberIcons(parsed.icons),
      updatedAt: normalizeMemberIconsUpdatedAt(parsed.updatedAt)
    };
  } catch {
    return null;
  }
}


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

function normalizeSnackKcalMap(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  Object.entries(raw).forEach(([k, v]) => {
    const key = String(k || "").trim();
    const num = Number(v);
    if (key && !isNaN(num) && num >= 0 && num <= 2000) out[key] = Math.round(num);
  });
  return out;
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
  merged.girth = { ...base.girth, ...(rawObj.girth || {}) };
  const tg = parseFloat(rawObj.targetGirth);
  merged.targetGirth = (!isNaN(tg) && tg > 0) ? tg : DEFAULT_TARGET_GIRTH;
  const mpd = Math.round(Number(rawObj.mealsPerDay));
  merged.mealsPerDay = (!isNaN(mpd) && mpd >= 1 && mpd <= 6) ? mpd : DEFAULT_MEALS_PER_DAY;
  const fk = Math.round(Number(rawObj.foodKcalPer100g));
  merged.foodKcalPer100g = (!isNaN(fk) && fk >= 50 && fk <= 800) ? fk : DEFAULT_FOOD_KCAL_100G;
  merged.snackKcalMap = normalizeSnackKcalMap(rawObj.snackKcalMap);
  merged.photoAlbumUrl = String(rawObj.photoAlbumUrl || "");
  merged.favoriteSnacks = Array.isArray(rawObj.favoriteSnacks) ? rawObj.favoriteSnacks.filter(Boolean) : [...DEFAULT_FAV_SNACKS];
  merged.favoriteTimes = normalizeFavoriteTimes(rawObj.favoriteTimes);
  merged.memberIcons = normalizeMemberIcons(rawObj.memberIcons);
  merged.memberIconsUpdatedAt = normalizeMemberIconsUpdatedAt(rawObj.memberIconsUpdatedAt);
  merged.rules = { ...DEFAULT_RULES, ...(rawObj.rules || {}) };
  merged.familyPin = String(rawObj.familyPin || "");
  merged.settingsUpdatedAt = Number(rawObj.settingsUpdatedAt) || 0;
  merged.deletedIds = Array.isArray(rawObj.deletedIds) ? rawObj.deletedIds : [];
  merged.snacks = ensureIds(rawObj.snacks);
  merged.hospital = ensureIds(rawObj.hospital);
  merged.schedules = ensureIds(rawObj.schedules);
  merged.walks = ensureIds(rawObj.walks);
  merged.weightHistory = ensureIds(rawObj.weightHistory);
  if (merged.weightHistory.length === 0 && merged.weight.value > 0 && merged.weight.date) {
    merged.weightHistory.push({ id: `init_${merged.weight.date}`, date: merged.weight.date, value: merged.weight.value, updatedAt: Date.now() });
  }
  merged.girthHistory = ensureIds(rawObj.girthHistory);
  if (merged.girthHistory.length === 0 && merged.girth.value > 0 && merged.girth.date) {
    merged.girthHistory.push({ id: `init_g_${merged.girth.date}`, date: merged.girth.date, value: merged.girth.value, method: merged.girth.method || "manual", updatedAt: Date.now() });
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

function hasCustomSettings(obj) {
  if (!obj || typeof obj !== "object") return false;
  if (Number(obj.targetWeight) > 0 && Number(obj.targetWeight) !== DEFAULT_TARGET_WEIGHT) return true;
  if (Number(obj.targetGirth) > 0) return true;
  if (Number(obj.mealsPerDay) >= 1 && Number(obj.mealsPerDay) !== DEFAULT_MEALS_PER_DAY) return true;
  if (Number(obj.foodKcalPer100g) >= 50 && Number(obj.foodKcalPer100g) !== DEFAULT_FOOD_KCAL_100G) return true;
  if (obj.snackKcalMap && Object.keys(obj.snackKcalMap).length > 0) return true;
  if (obj.photoAlbumUrl) return true;
  if (obj.familyPin) return true;
  if (Array.isArray(obj.favoriteSnacks) && JSON.stringify(obj.favoriteSnacks) !== JSON.stringify(DEFAULT_FAV_SNACKS)) return true;
  if (obj.rules && Object.keys(DEFAULT_RULES).some(k => obj.rules[k] !== undefined && Number(obj.rules[k]) !== DEFAULT_RULES[k])) return true;
  return false;
}

function saveSettingsBackup(src) {
  try {
    if (!src) return;
    const mpd = Math.round(Number(src.mealsPerDay));
    const fk = Math.round(Number(src.foodKcalPer100g));
    const backup = {
      targetWeight: (Number(src.targetWeight) > 0) ? Number(src.targetWeight) : DEFAULT_TARGET_WEIGHT,
      targetGirth: (Number(src.targetGirth) > 0) ? Number(src.targetGirth) : DEFAULT_TARGET_GIRTH,
      mealsPerDay: (!isNaN(mpd) && mpd >= 1 && mpd <= 6) ? mpd : DEFAULT_MEALS_PER_DAY,
      foodKcalPer100g: (!isNaN(fk) && fk >= 50 && fk <= 800) ? fk : DEFAULT_FOOD_KCAL_100G,
      snackKcalMap: normalizeSnackKcalMap(src.snackKcalMap),
      photoAlbumUrl: String(src.photoAlbumUrl || ""),
      favoriteSnacks: Array.isArray(src.favoriteSnacks) ? src.favoriteSnacks.filter(Boolean) : [...DEFAULT_FAV_SNACKS],
      rules: { ...DEFAULT_RULES, ...(src.rules || {}) },
      familyPin: String(src.familyPin || ""),
      settingsUpdatedAt: Number(src.settingsUpdatedAt) || 0
    };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(backup));
  } catch {}
}

function loadSettingsBackup() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function applySettingsFrom(target, src) {
  if (!src || typeof src !== "object") return target;
  const tw = parseFloat(src.targetWeight);
  target.targetWeight = (!isNaN(tw) && tw > 0) ? tw : DEFAULT_TARGET_WEIGHT;
  const tg = parseFloat(src.targetGirth);
  target.targetGirth = (!isNaN(tg) && tg > 0) ? tg : DEFAULT_TARGET_GIRTH;
  const mpd = Math.round(Number(src.mealsPerDay));
  target.mealsPerDay = (!isNaN(mpd) && mpd >= 1 && mpd <= 6) ? mpd : DEFAULT_MEALS_PER_DAY;
  const fk = Math.round(Number(src.foodKcalPer100g));
  target.foodKcalPer100g = (!isNaN(fk) && fk >= 50 && fk <= 800) ? fk : DEFAULT_FOOD_KCAL_100G;
  target.snackKcalMap = normalizeSnackKcalMap(src.snackKcalMap);
  target.photoAlbumUrl = String(src.photoAlbumUrl || "");
  target.favoriteSnacks = Array.isArray(src.favoriteSnacks) ? src.favoriteSnacks.filter(Boolean) : [...DEFAULT_FAV_SNACKS];
  target.rules = { ...DEFAULT_RULES, ...(src.rules || {}) };
  target.familyPin = String(src.familyPin || "");
  target.settingsUpdatedAt = Number(src.settingsUpdatedAt) || 0;
  return target;
}

function normalizeFavCountMap(rawMap) {
  const out = {};
  if (!rawMap || typeof rawMap !== "object") return out;
  Object.entries(rawMap).forEach(([k, v]) => {
    const key = String(k || "").trim();
    if (!key) return;
    if (typeof v === "number") out[key] = { c: Math.max(1, v), t: 0 };
    else if (v && typeof v === "object") out[key] = { c: Math.max(1, Number(v.c) || 1), t: Number(v.t) || 0 };
  });
  return out;
}

function normalizeFavoriteTimes(rawObj) {
  const out = {};
  if (!rawObj || typeof rawObj !== "object") return out;
  Object.entries(rawObj).forEach(([user, data]) => {
    if (!user || !data || typeof data !== "object") return;
    out[user] = {
      starts: normalizeFavCountMap(data.starts),
      ends: normalizeFavCountMap(data.ends),
      memos: normalizeFavCountMap(data.memos),
      updatedAt: Number(data.updatedAt) || 0
    };
  });
  return out;
}

function mergeFavCountMaps(a, b) {
  const out = {};
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  keys.forEach(k => {
    const va = (a && a[k]) || { c: 0, t: 0 };
    const vb = (b && b[k]) || { c: 0, t: 0 };
    out[k] = { c: Math.max(Number(va.c) || 0, Number(vb.c) || 0), t: Math.max(Number(va.t) || 0, Number(vb.t) || 0) };
  });
  return out;
}

function mergeFavoriteTimes(localMap, remoteMap) {
  const normL = normalizeFavoriteTimes(localMap);
  const normR = normalizeFavoriteTimes(remoteMap);
  const out = {};
  const users = new Set([...Object.keys(normL), ...Object.keys(normR)]);
  users.forEach(u => {
    const l = normL[u] || { starts: {}, ends: {}, memos: {}, updatedAt: 0 };
    const r = normR[u] || { starts: {}, ends: {}, memos: {}, updatedAt: 0 };
    out[u] = {
      starts: mergeFavCountMaps(l.starts, r.starts),
      ends: mergeFavCountMaps(l.ends, r.ends),
      memos: mergeFavCountMaps(l.memos, r.memos),
      updatedAt: Math.max(l.updatedAt || 0, r.updatedAt || 0)
    };
  });
  return out;
}

function saveFavTimesBackup(favTimes) {
  try {
    localStorage.setItem(FAV_TIMES_KEY, JSON.stringify(normalizeFavoriteTimes(favTimes)));
  } catch {}
}

function loadFavTimesBackup() {
  try {
    const raw = localStorage.getItem(FAV_TIMES_KEY);
    return raw ? normalizeFavoriteTimes(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function mergeStates(local, remote) {
  const delSet = new Set([...(local.deletedIds || []), ...(remote.deletedIds || [])].slice(-250));
  const newer = (local.updatedAt || 0) >= (remote.updatedAt || 0) ? local : remote;
  const result = mergeState(newer);
  // 설정값은 일반 데이터(산책/간식 등) 갱신과 독립적으로 settingsUpdatedAt 기준으로 보호 병합
  const localSetTs = Number(local.settingsUpdatedAt) || 0;
  const remoteSetTs = Number(remote.settingsUpdatedAt) || 0;
  if (localSetTs > remoteSetTs) {
    applySettingsFrom(result, local);
  } else if (remoteSetTs > localSetTs) {
    applySettingsFrom(result, remote);
  } else if (hasCustomSettings(local) && !hasCustomSettings(remote)) {
    applySettingsFrom(result, local);
  } else if (hasCustomSettings(remote) && !hasCustomSettings(local)) {
    applySettingsFrom(result, remote);
  }
  result.settingsUpdatedAt = Math.max(localSetTs, remoteSetTs);
  result.favoriteTimes = mergeFavoriteTimes(local.favoriteTimes, remote.favoriteTimes);
  const mergedIcons = mergeMemberIcons(local.memberIcons, local.memberIconsUpdatedAt, remote.memberIcons, remote.memberIconsUpdatedAt);
  result.memberIcons = mergedIcons.icons;
  result.memberIconsUpdatedAt = mergedIcons.updatedAt;
  result.deletedIds = Array.from(delSet);
  result.snacks = mergeArrayById(local.snacks, remote.snacks, delSet).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  result.hospital = mergeArrayById(local.hospital, remote.hospital, delSet).sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.updatedAt || 0) - (a.updatedAt || 0));
  result.schedules = mergeArrayById(local.schedules, remote.schedules, delSet);
  result.walks = mergeArrayById(local.walks, remote.walks, delSet).sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.updatedAt || 0) - (a.updatedAt || 0));
  result.weightHistory = mergeArrayById(local.weightHistory, remote.weightHistory, delSet).sort((a, b) => (a.date || "").localeCompare(b.date || "") || (a.updatedAt || 0) - (b.updatedAt || 0));
  result.girthHistory = mergeArrayById(local.girthHistory, remote.girthHistory, delSet).sort((a, b) => (a.date || "").localeCompare(b.date || "") || (a.updatedAt || 0) - (b.updatedAt || 0));
  result.pointLogs = mergeArrayById(local.pointLogs, remote.pointLogs, delSet).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 200);
  result.eventLogs = mergeArrayById(local.eventLogs, remote.eventLogs, delSet).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 100);
  result.version = Math.max(local.version || 0, remote.version || 0) + 1;
  result.updatedAt = Math.max(local.updatedAt || 0, remote.updatedAt || 0, Date.now());
  return result;
}

function loadCache() {
  try {
    let raw = localStorage.getItem(CACHE_KEY);
    // CACHE_KEY가 없으면 이전 버전 캐시 키(BaroKeeperCache*)에서 자동 복구
    if (!raw) {
      let best = null;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("BaroKeeperCache")) {
          try {
            const parsed = JSON.parse(localStorage.getItem(k) || "null");
            if (parsed && (!best || (parsed.updatedAt || 0) > (best.updatedAt || 0))) best = parsed;
          } catch {}
        }
      }
      if (best) raw = JSON.stringify(best);
    }
    const loaded = raw ? mergeState(JSON.parse(raw)) : structuredClone(defaultSharedState);
    const backup = loadSettingsBackup();
    if (backup) {
      const bkTs = Number(backup.settingsUpdatedAt) || 0;
      const ldTs = Number(loaded.settingsUpdatedAt) || 0;
      if (bkTs > ldTs || (bkTs === ldTs && hasCustomSettings(backup) && !hasCustomSettings(loaded))) {
        applySettingsFrom(loaded, backup);
      }
    } else if (hasCustomSettings(loaded)) {
      if (!loaded.settingsUpdatedAt) loaded.settingsUpdatedAt = loaded.updatedAt || Date.now();
      saveSettingsBackup(loaded);
    }
    const favBackup = loadFavTimesBackup();
    if (favBackup) loaded.favoriteTimes = mergeFavoriteTimes(loaded.favoriteTimes, favBackup);
    const iconsBackup = loadMemberIconsBackup();
    if (iconsBackup) {
      const mIcons = mergeMemberIcons(loaded.memberIcons, loaded.memberIconsUpdatedAt, iconsBackup.icons, iconsBackup.updatedAt);
      loaded.memberIcons = mIcons.icons;
      loaded.memberIconsUpdatedAt = mIcons.updatedAt;
    }
    return loaded;
  } catch {
    const fallback = structuredClone(defaultSharedState);
    const backup = loadSettingsBackup();
    if (backup) applySettingsFrom(fallback, backup);
    const favBackup = loadFavTimesBackup();
    if (favBackup) fallback.favoriteTimes = favBackup;
    const iconsBackup = loadMemberIconsBackup();
    if (iconsBackup) {
      fallback.memberIcons = iconsBackup.icons;
      fallback.memberIconsUpdatedAt = iconsBackup.updatedAt;
    }
    return fallback;
  }
}

function persistLocalBackups(targetState = state) {
  localStorage.setItem(CACHE_KEY, JSON.stringify(targetState));
  if (targetState.settingsUpdatedAt > 0 || hasCustomSettings(targetState)) saveSettingsBackup(targetState);
  saveFavTimesBackup(targetState.favoriteTimes);
  saveMemberIconsBackup(targetState.memberIcons, targetState.memberIconsUpdatedAt);
}

async function saveState() {
  state.updatedAt = Date.now();
  state.version = (state.version || 0) + 1;
  persistLocalBackups(state);
  if (!hasApi) return true;

  isSaving = true;
  lastSaveTs = Date.now();

  try {
    try {
      const checkRes = await fetch(`${API_URL}?action=get&t=${Date.now()}`, { method: "GET", cache: "no-store" });
      const checkJson = await checkRes.json();
      const remote = checkJson && checkJson.data !== undefined ? checkJson.data : checkJson;
      if (remote && (remote.updatedAt || 0) > lastSaveTs - 60000 && remote.version > (state.version - 1)) {
        state = mergeStates(state, mergeState(remote));
        persistLocalBackups(state);
      }
    } catch {}

    const postRes = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(state)
    });
    if (!postRes.ok) throw new Error(`HTTP ${postRes.status}`);
    return true;
  } catch {
    toast("구글 시트 저장에 실패했어요.");
    return false;
  } finally {
    isSaving = false;
  }
}

function setPointSyncUi(busy, btnEl = null, busyLabel = "⏳ 처리 중...") {
  const headerPt = document.getElementById("headerMyPoint");
  if (headerPt) {
    headerPt.classList.toggle("is-syncing", !!busy);
    if (busy) headerPt.textContent = "⏳ 동기화...";
  }
  if (btnEl) {
    if (busy) {
      if (btnEl.dataset.origText === undefined) btnEl.dataset.origText = btnEl.textContent;
      btnEl.disabled = true;
      btnEl.textContent = busyLabel;
    } else {
      btnEl.disabled = false;
      if (btnEl.dataset.origText !== undefined) {
        btnEl.textContent = btnEl.dataset.origText;
        delete btnEl.dataset.origText;
      }
    }
  }
}

// 포인트 변동 요청 전용: 낙관적 업데이트 없이 Google Sheets 응답 성공 후에만 상태 및 UI 동시 갱신
async function commitPointMutation({ mutate, btnEl = null, busyLabel = "⏳ 처리 중...", onSuccess = null }) {
  if (isPointMutating) {
    toast("포인트 처리 중입니다. 잠시만 기다려 주세요.");
    return false;
  }
  isPointMutating = true;
  isSaving = true;
  setPointSyncUi(true, btnEl, busyLabel);

  try {
    let draft = structuredClone(state);

    if (hasApi) {
      const getRes = await fetch(`${API_URL}?action=get&t=${Date.now()}`, { method: "GET", cache: "no-store" });
      if (!getRes.ok) throw new Error(`GET ${getRes.status}`);
      const getJson = await getRes.json();
      if (getJson && getJson.ok === false) throw new Error("GET failed");
      const remote = getJson && getJson.data !== undefined ? getJson.data : getJson;
      if (remote && typeof remote === "object") {
        const merged = mergeStates(draft, mergeState(remote));
        if (document.getElementById("settingsModal")?.classList.contains("open")) {
          applySettingsFrom(merged, draft);
        }
        draft = merged;
      }
    }

    const mutResult = mutate(draft);
    if (mutResult && mutResult.abort) {
      toast(mutResult.abort);
      return false;
    }

    draft.updatedAt = Date.now();
    draft.version = (draft.version || 0) + 1;

    let confirmed = draft;
    if (hasApi) {
      const postRes = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(draft)
      });
      if (!postRes.ok) throw new Error(`POST ${postRes.status}`);

      let parsed = null;
      try {
        const txt = await postRes.text();
        if (txt) parsed = JSON.parse(txt);
      } catch {}
      if (parsed && parsed.ok === false) throw new Error(parsed.error || "POST rejected");

      if (parsed && parsed.data && typeof parsed.data === "object") {
        confirmed = mergeState(parsed.data);
      } else {
        try {
          const verifyRes = await fetch(`${API_URL}?action=get&t=${Date.now()}`, { method: "GET", cache: "no-store" });
          if (verifyRes.ok) {
            const verifyJson = await verifyRes.json();
            const vRemote = verifyJson && verifyJson.data !== undefined ? verifyJson.data : verifyJson;
            if (vRemote && typeof vRemote === "object" && (vRemote.version || 0) >= draft.version) {
              confirmed = mergeState(vRemote);
            }
          }
        } catch {}
      }
    }

    state = confirmed;
    lastSaveTs = Date.now();
    persistLocalBackups(state);
    if (typeof onSuccess === "function") onSuccess(mutResult);
    return true;
  } catch {
    toast("서버 응답에 실패했어요. 잠시 후 다시 시도해 주세요.");
    return false;
  } finally {
    isPointMutating = false;
    isSaving = false;
    setPointSyncUi(false, btnEl, busyLabel);
    renderAll();
  }
}

function syncFromCloud(showMsg = false) {
  if (!hasApi || isSaving || isPointMutating) return;
  const reqTs = Date.now();

  fetch(`${API_URL}?action=get&t=${reqTs}`, { method: "GET", cache: "no-store" })
    .then(res => res.json())
    .then(resJson => {
      if (reqTs < lastSaveTs || isSaving || isPointMutating) return;
      const remote = resJson && resJson.data !== undefined ? resJson.data : resJson;
      if (remote && resJson.ok !== false) {
        const merged = mergeStates(state, mergeState(remote));
        // 설정창을 열어 수정 중인 경우에는 입력 중인 간식 목록/설정값이 덮어써지지 않게 보호
        const settingsOpen = document.getElementById("settingsModal")?.classList.contains("open");
        if (settingsOpen) {
          applySettingsFrom(merged, state);
        }
        state = merged;
        persistLocalBackups(state);
        renderAll();
        checkPinLock();
        if (showMsg) toast("최신 가족 데이터로 동기화 완료!");
      }
    })
    .catch(() => {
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

function addEventLog(category, text, targetState = state) {
  if (!Array.isArray(targetState.eventLogs)) targetState.eventLogs = [];
  targetState.eventLogs.unshift({
    id: makeId(),
    date: todayStr(),
    time: nowTimeStr(),
    who: currentUser || "가족",
    category,
    text,
    updatedAt: Date.now()
  });
  if (targetState.eventLogs.length > 100) targetState.eventLogs = targetState.eventLogs.slice(0, 100);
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

let emojiEditorTarget = currentUser || MEMBERS[0];
let emojiEditorDraft = "";

function openModal(id) { document.getElementById(id)?.classList.add("open"); }
function closeModal(id) { document.getElementById(id)?.classList.remove("open"); }
function openLoginModal() {
  emojiEditorTarget = (currentUser && MEMBERS.includes(currentUser)) ? currentUser : MEMBERS[0];
  emojiEditorDraft = getMemberIcon(emojiEditorTarget);
  renderLoginModal();
  openModal("loginModal");
}
function renderLoginModal() {
  const closeBtn = document.getElementById("loginCloseBtn");
  if (closeBtn) closeBtn.style.display = currentUser ? "inline-flex" : "none";

  const grid = document.getElementById("loginMemberGrid");
  if (grid) {
    grid.innerHTML = MEMBERS.map(m => {
      const icon = getMemberIcon(m);
      const activeCls = m === currentUser ? "is-active" : "";
      return `<button type="button" class="btn btn-secondary login-member-btn ${activeCls}" onclick="selectUser('${m}')">${esc(icon)} ${m}</button>`;
    }).join("");
  }

  const targetBox = document.getElementById("emojiTargetChips");
  if (targetBox) {
    targetBox.innerHTML = MEMBERS.map(m =>
      `<button type="button" class="select-chip ${m === emojiEditorTarget ? "active" : ""}" onclick="selectEmojiEditorTarget('${m}')">${esc(getMemberIcon(m))} ${m}</button>`
    ).join("");
  }

  const currentEmoji = emojiEditorDraft || getMemberIcon(emojiEditorTarget);
  const previewEl = document.getElementById("emojiEditorPreview");
  if (previewEl) previewEl.textContent = `${currentEmoji} ${emojiEditorTarget}`;

  const picker = document.getElementById("emojiPickerGrid");
  if (picker) {
    picker.innerHTML = EMOJI_PALETTE.map(em =>
      `<button type="button" class="emoji-option-btn ${em === currentEmoji ? "active" : ""}" data-emoji="${esc(em)}" aria-label="${esc(em)}" onclick="pickEditorEmoji(this.dataset.emoji)">${esc(em)}</button>`
    ).join("");
  }

  const customInput = document.getElementById("customEmojiInput");
  if (customInput && document.activeElement !== customInput) {
    customInput.value = currentEmoji;
  }
}
function selectEmojiEditorTarget(member) {
  if (!MEMBERS.includes(member)) return;
  emojiEditorTarget = member;
  emojiEditorDraft = getMemberIcon(member);
  renderLoginModal();
}
function pickEditorEmoji(emoji) {
  if (!emoji) return;
  emojiEditorDraft = emoji;
  const customInput = document.getElementById("customEmojiInput");
  if (customInput) customInput.value = emoji;
  renderLoginModal();
}
function onCustomEmojiInput() {
  const input = document.getElementById("customEmojiInput");
  if (!input) return;
  const val = input.value.trim();
  if (val) {
    emojiEditorDraft = val;
    const previewEl = document.getElementById("emojiEditorPreview");
    if (previewEl) previewEl.textContent = `${val} ${emojiEditorTarget}`;
    document.querySelectorAll("#emojiPickerGrid .emoji-option-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.emoji === val);
    });
  }
}
function saveSelectedMemberEmoji() {
  const input = document.getElementById("customEmojiInput");
  const raw = ((input && input.value.trim()) || emojiEditorDraft || "").trim();
  if (!raw) return toast("사용할 이모지를 선택하거나 입력해 주세요.");
  const emoji = Array.from(raw).slice(0, 6).join("");
  if (!state.memberIcons || typeof state.memberIcons !== "object") state.memberIcons = { ...DEFAULT_MEMBER_ICONS };
  if (!state.memberIconsUpdatedAt || typeof state.memberIconsUpdatedAt !== "object") state.memberIconsUpdatedAt = {};
  state.memberIcons[emojiEditorTarget] = emoji;
  state.memberIconsUpdatedAt[emojiEditorTarget] = Date.now();
  emojiEditorDraft = emoji;
  saveMemberIconsBackup(state.memberIcons, state.memberIconsUpdatedAt);
  addEventLog("이모지 변경", `${emojiEditorTarget} 이모지를 ${emoji}로 변경했어요.`);
  saveState();
  renderAll();
  renderLoginModal();
  toast(`${emojiEditorTarget} 이모지가 ${emoji}로 저장되었어요!`);
}
function selectUser(name) {
  currentUser = name;
  localStorage.setItem(USER_KEY, name);
  closeModal("loginModal");
  addEventLog("로그인", `${name}님이 접속했어요.`);
  saveState(); renderAll();
  toast(`${name}님으로 접속했어요!`);
}

const TAB_ORDER = ["status", "hospital", "home", "calendar", "wallet"];

function openMenuModal() {
  const iconEl = document.getElementById("menuUserIcon");
  const nameEl = document.getElementById("menuUserName");
  const ptEl = document.getElementById("menuUserPoint");
  if (iconEl) iconEl.textContent = currentUser ? getMemberIcon(currentUser) : "👤";
  if (nameEl) nameEl.textContent = currentUser ? `${currentUser} (접속 중)` : "로그인이 필요해요";
  if (ptEl) ptEl.textContent = `보유 점수 ${getCurrentUserBalance()} P`;
  openModal("menuModal");
}

function switchTab(tab, slideDir = "") {
  if (!TAB_ORDER.includes(tab)) return;
  document.querySelectorAll(".tab-pane").forEach(p => {
    p.classList.remove("active", "slide-from-right", "slide-from-left");
  });
  const target = document.getElementById("tab-" + tab);
  if (target) {
    // 방향성 슬라이드 애니메이션 리셋 후 재생
    if (slideDir) {
      void target.offsetWidth;
      target.classList.add(slideDir === "left" ? "slide-from-left" : "slide-from-right");
    }
    target.classList.add("active");
  }
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function bindModalSwipeClose() {
  document.querySelectorAll(".modal-backdrop").forEach(backdrop => {
    const modal = backdrop.querySelector(".modal");
    if (!modal || modal._swipeCloseBound) return;
    modal._swipeCloseBound = true;

    let startX = 0, startY = 0, startTs = 0, curDy = 0;
    let active = false, dragging = false, startedInHeader = false;

    const resetInline = () => {
      modal.style.transition = "";
      modal.style.transform = "";
      backdrop.style.transition = "";
      backdrop.style.backgroundColor = "";
    };

    modal.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      // PIN 잠금 중에는 스와이프로 닫아 우회하지 못하게 차단
      if (backdrop.id === "pinModal" && state.familyPin && sessionStorage.getItem(PIN_SESSION_KEY) !== state.familyPin) return;
      if (e.target && e.target.closest && e.target.closest("canvas, input, textarea, select")) return;

      const t = e.touches[0];
      const rect = modal.getBoundingClientRect();
      startedInHeader = (t.clientY - rect.top) <= 56;
      if (!startedInHeader && modal.scrollTop > 0) return;

      startX = t.clientX;
      startY = t.clientY;
      startTs = Date.now();
      curDy = 0;
      active = true;
      dragging = false;
    }, { passive: true });

    modal.addEventListener("touchmove", (e) => {
      if (!active || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;

      if (!dragging) {
        if (dy < 0) { active = false; return; }
        if (dy < 10 || dy <= Math.abs(dx) * 1.2) return;
        if (!startedInHeader && modal.scrollTop > 0) { active = false; return; }
        dragging = true;
        modal.style.transition = "none";
        backdrop.style.transition = "none";
      }

      curDy = Math.max(0, dy);
      modal.style.transform = `translateY(${curDy}px)`;
      const alpha = Math.max(0.06, 0.48 * (1 - curDy / 360));
      backdrop.style.backgroundColor = `rgba(34, 24, 18, ${alpha.toFixed(3)})`;
      if (e.cancelable) e.preventDefault();
    }, { passive: false });

    const finishDrag = () => {
      if (!active) return;
      const wasDragging = dragging;
      const dy = curDy;
      const dt = Math.max(1, Date.now() - startTs);
      const velocity = dy / dt;
      active = false;
      dragging = false;
      curDy = 0;

      if (!wasDragging) return;

      if (dy >= 95 || (dy >= 55 && velocity > 0.45)) {
        modal.style.transition = "transform 0.18s cubic-bezier(0.4, 0, 1, 1), opacity 0.18s ease";
        modal.style.transform = "translateY(100%)";
        backdrop.style.transition = "background-color 0.18s ease";
        backdrop.style.backgroundColor = "rgba(34, 24, 18, 0)";
        setTimeout(() => {
          if (backdrop.id === "girthMeasureModal") closeGirthMeasureModal();
          else closeModal(backdrop.id);
          resetInline();
        }, 180);
      } else {
        modal.style.transition = "transform 0.2s cubic-bezier(0.2, 0, 0, 1)";
        modal.style.transform = "translateY(0)";
        backdrop.style.transition = "background-color 0.2s ease";
        backdrop.style.backgroundColor = "";
        setTimeout(resetInline, 210);
      }
    };

    modal.addEventListener("touchend", finishDrag, { passive: true });
    modal.addEventListener("touchcancel", finishDrag, { passive: true });
  });
}

function bindTabSwipe() {
  const area = document.querySelector(".content");
  if (!area || area._swipeBound) return;
  area._swipeBound = true;

  let startX = 0, startY = 0, startTs = 0, tracking = false;
  const ignoreSelector = "input, textarea, select, canvas, svg, .segmented-control, .cal-grid, .week-strip-grid, #weeklyCalendarCard, #monthlyCalendarCard, #weeklyScheduleAndAlone, #monthGrid, .chip-select-wrap";

  area.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    if (document.querySelector(".modal-backdrop.open")) return;
    if (e.target && e.target.closest && e.target.closest(ignoreSelector)) return;
    const t = e.touches[0];
    startX = t.clientX;
    startY = t.clientY;
    startTs = Date.now();
    tracking = true;
  }, { passive: true });

  area.addEventListener("touchend", (e) => {
    if (!tracking || !e.changedTouches || !e.changedTouches.length) return;
    tracking = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    const dt = Date.now() - startTs;
    if (dt > 650 || Math.abs(dx) < 58 || Math.abs(dx) <= Math.abs(dy) * 1.6) return;

    const activePane = document.querySelector(".tab-pane.active");
    const curTab = activePane ? activePane.id.replace("tab-", "") : "home";
    const curIdx = TAB_ORDER.indexOf(curTab);
    if (curIdx < 0) return;

    if (dx < 0 && curIdx < TAB_ORDER.length - 1) {
      switchTab(TAB_ORDER[curIdx + 1], "right");
    } else if (dx > 0 && curIdx > 0) {
      switchTab(TAB_ORDER[curIdx - 1], "left");
    }
  }, { passive: true });

  area.addEventListener("touchcancel", () => { tracking = false; }, { passive: true });
}

function bindPullToRefreshGuard() {
  if (document._ptrGuardBound) return;
  document._ptrGuardBound = true;

  let startX = 0, startY = 0, active = false;

  const hasScrolledAncestor = (el) => {
    let node = el;
    while (node && node !== document.body && node !== document.documentElement) {
      if (node.nodeType === 1 && node.scrollTop > 0) return true;
      node = node.parentElement;
    }
    return false;
  };

  document.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) { active = false; return; }
    const t = e.touches[0];
    startX = t.clientX;
    startY = t.clientY;
    active = true;
  }, { passive: true });

  document.addEventListener("touchmove", (e) => {
    if (!active || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    // 아래로 당기는 수직 제스처(Pull-to-Refresh 유발 방향)일 때만 검사
    if (dy <= 0 || dy <= Math.abs(dx)) return;

    const openModalBackdrop = document.querySelector(".modal-backdrop.open");
    if (openModalBackdrop) {
      // 모달 내부 스크롤 및 모달 스와이프 닫기는 자체 핸들러에 위임; 배경(backdrop) 빈 영역 당김만 차단
      if (e.target && e.target.closest && e.target.closest(".modal")) return;
      if (e.cancelable) e.preventDefault();
      return;
    }

    const scrollTop = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
    if (scrollTop <= 0 && !hasScrolledAncestor(e.target)) {
      if (e.cancelable) e.preventDefault();
    }
  }, { passive: false });

  document.addEventListener("touchend", () => { active = false; }, { passive: true });
  document.addEventListener("touchcancel", () => { active = false; }, { passive: true });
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
  const kcalMap = state.snackKcalMap || {};
  box.innerHTML = list.length
    ? list.map((name, idx) => {
        const val = kcalMap[name] !== undefined ? kcalMap[name] : "";
        const safeName = esc(name).replace(/'/g, "\\'");
        return `<div class="fav-snack-kcal-row">
          <span style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(name)}</span>
          <div class="fav-snack-kcal-controls">
            <input type="number" min="0" max="2000" step="1" inputmode="numeric" value="${esc(val)}" placeholder="kcal" aria-label="${esc(name)} 개당 칼로리" onchange="updateFavoriteSnackKcal('${safeName}', this.value)" />
            <span class="list-sub">kcal</span>
            <button type="button" class="fav-snack-kcal-del" onclick="removeFavoriteSnack(${idx})" aria-label="삭제">×</button>
          </div>
        </div>`;
      }).join("")
    : `<span class="list-sub">등록된 자주 주는 간식이 없습니다.</span>`;
}
function updateFavoriteSnackKcal(name, rawVal) {
  if (!name) return;
  if (!state.snackKcalMap || typeof state.snackKcalMap !== "object") state.snackKcalMap = {};
  const trimmed = String(rawVal ?? "").trim();
  if (trimmed === "") {
    delete state.snackKcalMap[name];
  } else {
    const num = Math.round(Number(trimmed));
    if (isNaN(num) || num < 0 || num > 2000) return toast("올바른 칼로리(0~2000 kcal)를 입력해 주세요.");
    state.snackKcalMap[name] = num;
  }
  state.settingsUpdatedAt = Date.now();
  saveSettingsBackup(state);
  renderMealGuideCard();
}
function addFavoriteSnack() {
  const input = document.getElementById("newFavSnackInput");
  const kcalInput = document.getElementById("newFavSnackKcalInput");
  const name = (input?.value || "").trim();
  if (!name) return toast("간식 이름을 입력해 주세요.");
  if (!Array.isArray(state.favoriteSnacks)) state.favoriteSnacks = [];
  if (state.favoriteSnacks.includes(name)) return toast("이미 등록된 간식입니다.");
  state.favoriteSnacks.push(name);
  const rawKcal = (kcalInput?.value || "").trim();
  if (rawKcal !== "") {
    const kcal = Math.round(Number(rawKcal));
    if (!isNaN(kcal) && kcal >= 0 && kcal <= 2000) {
      if (!state.snackKcalMap || typeof state.snackKcalMap !== "object") state.snackKcalMap = {};
      state.snackKcalMap[name] = kcal;
    }
  }
  state.settingsUpdatedAt = Date.now();
  saveSettingsBackup(state);
  if (input) input.value = "";
  if (kcalInput) kcalInput.value = "";
  renderFavSnackManageList();
}
function removeFavoriteSnack(idx) {
  const removed = state.favoriteSnacks[idx];
  state.favoriteSnacks.splice(idx, 1);
  if (removed && state.snackKcalMap) delete state.snackKcalMap[removed];
  state.settingsUpdatedAt = Date.now();
  saveSettingsBackup(state);
  renderFavSnackManageList();
}

function openSettingsModal() {
  const r = state.rules || DEFAULT_RULES;
  const albumEl = document.getElementById("rulePhotoAlbumUrl");
  const foodKcalEl = document.getElementById("ruleFoodKcal");
  const mealsEl = document.getElementById("ruleMealsPerDay");
  const favInput = document.getElementById("newFavSnackInput");
  const favKcalInput = document.getElementById("newFavSnackKcalInput");
  if (albumEl) albumEl.value = state.photoAlbumUrl || "";
  if (foodKcalEl) foodKcalEl.value = state.foodKcalPer100g || DEFAULT_FOOD_KCAL_100G;
  if (mealsEl) mealsEl.value = state.mealsPerDay || DEFAULT_MEALS_PER_DAY;
  if (favInput) favInput.value = "";
  if (favKcalInput) favKcalInput.value = "";
  renderFavSnackManageList();
  const walkBaseEl = document.getElementById("ruleWalkBase");
  const walkMinEl = document.getElementById("ruleWalkMin");
  const walk100mEl = document.getElementById("ruleWalk100m");
  const withBaeraEl = document.getElementById("ruleWithBaera");
  const personalCostEl = document.getElementById("rulePersonalCost");
  const familyPinEl = document.getElementById("ruleFamilyPin");
  if (walkBaseEl) walkBaseEl.value = r.walkBase;
  if (walkMinEl) walkMinEl.value = r.walkPerMin;
  if (walk100mEl) walk100mEl.value = r.walkPer100m;
  if (withBaeraEl) withBaeraEl.value = r.withBaeraBonus;
  if (personalCostEl) personalCostEl.value = r.personalCost;
  if (familyPinEl) familyPinEl.value = state.familyPin || "";
  openModal("settingsModal");
}

function saveSettings() {
  state.photoAlbumUrl = (document.getElementById("rulePhotoAlbumUrl")?.value || "").trim();
  const fk = Math.round(Number(document.getElementById("ruleFoodKcal")?.value));
  if (!isNaN(fk) && fk >= 50 && fk <= 800) state.foodKcalPer100g = fk;
  const mpd = Math.round(Number(document.getElementById("ruleMealsPerDay")?.value));
  if (!isNaN(mpd) && mpd >= 1 && mpd <= 6) state.mealsPerDay = mpd;
  state.rules = {
    walkBase: Math.max(0, Number(document.getElementById("ruleWalkBase")?.value) || 0),
    walkPerMin: Math.max(0, Number(document.getElementById("ruleWalkMin")?.value) || 0),
    walkPer100m: Math.max(0, Number(document.getElementById("ruleWalk100m")?.value) || 0),
    withBaeraBonus: Math.max(0, Number(document.getElementById("ruleWithBaera")?.value) || 0),
    personalCost: Math.max(0, Number(document.getElementById("rulePersonalCost")?.value) || 0)
  };
  state.familyPin = (document.getElementById("ruleFamilyPin")?.value || "").trim();
  state.settingsUpdatedAt = Date.now();
  saveSettingsBackup(state);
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
function getBalance(user, targetState = state) {
  if (!user || !targetState || !targetState.points) return 0;
  const p = targetState.points[user] || { earned: 0, spent: 0 };
  return (Number(p.earned) || 0) - (Number(p.spent) || 0);
}
function getCurrentUserBalance(targetState = state) {
  return currentUser ? getBalance(currentUser, targetState) : 0;
}
function isSameYearMonth(d1, d2) {
  return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth();
}
function syncPointDisplays() {
  const bal = getCurrentUserBalance();
  const headerPt = document.getElementById("headerMyPoint");
  if (headerPt && !isPointMutating) {
    headerPt.textContent = `${bal} P ▾`;
  }
  const mPt = document.getElementById("menuUserPoint");
  if (mPt) mPt.textContent = `보유 점수 ${bal} P`;
  const labelEl = document.getElementById("rankModalUserLabel");
  const ptEl = document.getElementById("rankModalMyPoint");
  if (labelEl) labelEl.textContent = currentUser ? `${getMemberIcon(currentUser)} ${currentUser} 보유 점수` : "내 보유 점수";
  if (ptEl) ptEl.textContent = `${bal} P`;
}
function addPointLog(who, delta, reason, targetState = state) {
  if (!delta) return;
  if (!Array.isArray(targetState.pointLogs)) targetState.pointLogs = [];
  targetState.pointLogs.unshift({ id: makeId(), date: todayStr(), who, delta, reason, updatedAt: Date.now() });
  if (targetState.pointLogs.length > 200) targetState.pointLogs = targetState.pointLogs.slice(0, 200);
}
let pointsModalTab = "stats";
let pointLogFilter = "all";
let rankingMetric = "balance";
let expandedStatsMember = "";
let statsDetailScope = "month";
let statsMonthView = new Date();

function switchPointsModalTab(tab) {
  pointsModalTab = (tab === "ranking" || tab === "history" || tab === "transfer") ? tab : "stats";
  const panes = { stats: "pointsPaneStats", ranking: "pointsPaneRanking", history: "pointsPaneHistory", transfer: "pointsPaneTransfer" };
  const tabs = { stats: "pTabStats", ranking: "pTabRanking", history: "pTabHistory", transfer: "pTabTransfer" };
  Object.entries(panes).forEach(([k, id]) => {
    const el = document.getElementById(id);
    if (el) el.style.display = k === pointsModalTab ? "block" : "none";
  });
  Object.entries(tabs).forEach(([k, id]) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("active", k === pointsModalTab);
  });
  if (pointsModalTab === "stats") {
    renderMonthlyOutingStats();
  } else if (pointsModalTab === "ranking") {
    renderRankingLists();
  } else if (pointsModalTab === "history") {
    renderPointsSection();
  } else if (pointsModalTab === "transfer") {
    renderTransferSelect();
  }
}

function setRankingMetric(metric) {
  rankingMetric = (metric === "earned" || metric === "spent") ? metric : "balance";
  document.getElementById("rankMetricBalance")?.classList.toggle("active", rankingMetric === "balance");
  document.getElementById("rankMetricEarned")?.classList.toggle("active", rankingMetric === "earned");
  document.getElementById("rankMetricSpent")?.classList.toggle("active", rankingMetric === "spent");
  renderRankingLists();
}

function toggleStatsMember(member) {
  expandedStatsMember = expandedStatsMember === member ? "" : member;
  renderMonthlyOutingStats();
}

function setStatsDetailScope(scope) {
  statsDetailScope = scope === "all" ? "all" : "month";
  renderMonthlyOutingStats();
}

function setPointLogFilter(mode) {
  pointLogFilter = mode === "mine" ? "mine" : "all";
  document.getElementById("pLogFilterAll")?.classList.toggle("active", pointLogFilter === "all");
  document.getElementById("pLogFilterMine")?.classList.toggle("active", pointLogFilter === "mine");
  renderPointsSection();
}

function renderTransferSelect() {
  const sel = document.getElementById("transferTo");
  if (!sel) return;
  const prevVal = sel.value;
  const me = currentUser || "찬희";
  const options = MEMBERS.filter(m => m !== me);
  sel.innerHTML = options.map(m => `<option value="${m}">${esc(getMemberIcon(m))} ${m}</option>`).join("");
  if (prevVal && options.includes(prevVal)) sel.value = prevVal;
}

function renderPointsSection() {
  renderTransferSelect();
  syncPointDisplays();

  const logBox = document.getElementById("pointLogList");
  if (!logBox) return;
  const me = currentUser || "";
  const logs = (state.pointLogs || []).filter(l => pointLogFilter === "all" || !me || l.who === me);
  logBox.innerHTML = logs.length
    ? logs.slice(0, 50).map(l => `
        <div class="list-item">
          <div><strong>${esc(getMemberIcon(l.who))} ${esc(l.who)}</strong><div class="list-sub">${esc(l.date)} · ${esc(l.reason)}</div></div>
          <strong style="color:${l.delta > 0 ? "var(--green)" : "var(--red)"};">${l.delta > 0 ? "+" : ""}${l.delta}P</strong>
        </div>`).join("")
    : `<div class="list-sub" style="padding:12px 0; text-align:center;">표시할 포인트 변동 내역이 없습니다.</div>`;
}

async function transferPoints() {
  const from = currentUser || "찬희";
  const to = document.getElementById("transferTo")?.value || "";
  const amount = Math.floor(Number(document.getElementById("transferAmount")?.value));
  const memo = (document.getElementById("transferMemo")?.value || "").trim();
  if (!to || from === to) return toast("받는 가족을 선택해 주세요.");
  if (isNaN(amount) || amount <= 0) return toast("올바른 양도 점수를 입력해 주세요.");
  if (getBalance(from) < amount) return toast("보유 점수가 부족합니다.");

  const submitBtn = document.getElementById("transferSubmitBtn");
  await commitPointMutation({
    btnEl: submitBtn,
    busyLabel: "⏳ 양도 처리 중...",
    mutate: (draft) => {
      if (getBalance(from, draft) < amount) return { abort: "보유 점수가 부족합니다." };
      if (!draft.points[from]) draft.points[from] = { earned: 0, spent: 0 };
      if (!draft.points[to]) draft.points[to] = { earned: 0, spent: 0 };
      draft.points[from].spent += amount;
      draft.points[to].earned += amount;
      addPointLog(from, -amount, `${to}에게 양도${memo ? " (" + memo + ")" : ""}`, draft);
      addPointLog(to, amount, `${from}에게 받음${memo ? " (" + memo + ")" : ""}`, draft);
      addEventLog("포인트 양도", `${from} → ${to} ${amount}P`, draft);
    },
    onSuccess: () => {
      const amtEl = document.getElementById("transferAmount");
      const memoEl = document.getElementById("transferMemo");
      if (amtEl) amtEl.value = "";
      if (memoEl) memoEl.value = "";
      toast(`${to}에게 ${amount}P 양도 완료!`);
    }
  });
}

function changeStatsMonth(delta) {
  statsMonthView = new Date(statsMonthView.getFullYear(), statsMonthView.getMonth() + delta, 1);
  renderMonthlyOutingStats();
  renderRankingLists();
}

function resetStatsMonthToday() {
  const now = new Date();
  if (isSameYearMonth(statsMonthView, now)) return;
  statsMonthView = new Date(now.getFullYear(), now.getMonth(), 1);
  renderMonthlyOutingStats();
  renderRankingLists();
}

function formatDurationMinutes(mins) {
  const m = Math.max(0, Math.round(mins));
  const h = Math.floor(m / 60);
  const rm = m % 60;
  if (h > 0 && rm > 0) return `${h}시간 ${rm}분`;
  if (h > 0) return `${h}시간`;
  return `${rm}분`;
}

function summarizeOutings(items) {
  let routine = 0, withBaera = 0, personal = 0, mins = 0, allDayCnt = 0;
  items.forEach(s => {
    if (s.type === "withBaera") withBaera++;
    else if (s.type === "personal") personal++;
    else routine++;
    if (isAllDaySchedule(s)) allDayCnt++;
    else mins += Math.max(0, toMin(s.end) - toMin(s.start));
  });
  const timeParts = [];
  if (allDayCnt > 0) timeParts.push(`종일 ${allDayCnt}일`);
  if (mins > 0) timeParts.push(formatDurationMinutes(mins));
  return { total: items.length, routine, withBaera, personal, mins, allDayCnt, timeText: timeParts.length ? timeParts.join(" + ") : "0분" };
}

function renderMonthlyOutingStats() {
  const titleEl = document.getElementById("statsMonthTitle");
  const box = document.getElementById("monthlyOutingStats");
  if (!titleEl || !box) return;

  const year = statsMonthView.getFullYear();
  const month = statsMonthView.getMonth() + 1;
  const prefix = `${year}-${String(month).padStart(2, "0")}`;
  titleEl.textContent = `${year}년 ${month}월`;

  const statsThisMonthBtn = document.getElementById("statsThisMonthBtn");
  if (statsThisMonthBtn) {
    const isCurMonth = isSameYearMonth(statsMonthView, new Date());
    statsThisMonthBtn.disabled = isCurMonth;
    statsThisMonthBtn.classList.toggle("is-current", isCurMonth);
  }

  const allSchedules = state.schedules || [];
  const monthItems = allSchedules.filter(s => (s.date || "").startsWith(prefix));
  const byMemberMonth = {};
  MEMBERS.forEach(m => { byMemberMonth[m] = []; });
  monthItems.forEach(s => { if (byMemberMonth[s.who]) byMemberMonth[s.who].push(s); });

  const sumAll = summarizeOutings(monthItems);
  const summaryHtml = `
    <div class="stats-summary-row">
      <div class="stat-mini-box"><div class="label">전체 외출</div><div class="val">${sumAll.total}건</div></div>
      <div class="stat-mini-box"><div class="label">루틴</div><div class="val">${sumAll.routine}건</div></div>
      <div class="stat-mini-box"><div class="label">🐶 동반</div><div class="val" style="color:var(--blue);">${sumAll.withBaera}건</div></div>
      <div class="stat-mini-box"><div class="label">✈️ 개인</div><div class="val" style="color:var(--orange);">${sumAll.personal}건</div></div>
    </div>`;

  const maxTotal = Math.max(1, ...MEMBERS.map(m => byMemberMonth[m].length));
  const rowsHtml = MEMBERS.map(m => {
    const r = summarizeOutings(byMemberMonth[m]);
    const pct = Math.round((r.total / maxTotal) * 100);
    const isOpen = expandedStatsMember === m;

    let detailHtml = "";
    if (isOpen) {
      const targetItems = (statsDetailScope === "all"
        ? allSchedules.filter(s => s.who === m)
        : byMemberMonth[m]
      ).slice().sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.start || "").localeCompare(a.start || ""));
      const dSum = summarizeOutings(targetItems);
      const listHtml = targetItems.length
        ? targetItems.slice(0, 40).map(s => `
            <div class="stat-detail-item">
              <div style="min-width:0; flex:1;">
                <div><strong>${getSchIcon(s)} ${esc(s.date)}</strong> <span class="list-sub">${isAllDaySchedule(s) ? "종일" : `${esc(s.start)}~${esc(s.end)}`}</span></div>
                <div class="list-sub" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(s.memo || (s.type === "withBaera" ? "배라 동반" : s.type === "personal" ? "개인 외출" : "루틴"))}</div>
              </div>
              <button type="button" class="mini-btn" onclick="closeModal('rankingModal'); openScheduleModal('${esc(s.date)}','${esc(s.id)}')">수정</button>
            </div>`).join("")
        : `<div class="list-sub" style="padding:10px 0; text-align:center;">표시할 외출 내역이 없습니다.</div>`;

      detailHtml = `
        <div class="stat-member-detail">
          <div class="segmented-control compact" style="margin-bottom:8px;">
            <button type="button" class="seg-btn ${statsDetailScope === "month" ? "active" : ""}" onclick="setStatsDetailScope('month')">${month}월</button>
            <button type="button" class="seg-btn ${statsDetailScope === "all" ? "active" : ""}" onclick="setStatsDetailScope('all')">전체 기간</button>
          </div>
          <div class="stat-detail-kpis">
            <div class="stat-mini-box"><div class="label">총 횟수</div><div class="val">${dSum.total}회</div></div>
            <div class="stat-mini-box"><div class="label">🐶 / ✈️</div><div class="val">${dSum.withBaera} / ${dSum.personal}</div></div>
            <div class="stat-mini-box"><div class="label">총 시간</div><div class="val" style="font-size:11.5px;">${dSum.timeText}</div></div>
          </div>
          <div class="stat-detail-list">${listHtml}</div>
        </div>`;
    }

    return `
      <div class="stat-member-row">
        <button type="button" class="stat-member-toggle" onclick="toggleStatsMember('${m}')">
          <div class="stat-member-head">
            <strong>${esc(getMemberIcon(m))} ${m} <span class="list-sub">${isOpen ? "▾" : "›"}</span></strong>
            <span class="list-sub">총 <strong>${r.total}회</strong> · ${r.timeText}</span>
          </div>
          <div class="list-sub">루틴 ${r.routine} · 🐶동반 ${r.withBaera} · ✈️개인 ${r.personal}</div>
          <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${r.total ? Math.max(6, pct) : 0}%;"></div></div>
        </button>
        ${detailHtml}
      </div>`;
  }).join("");

  box.innerHTML = summaryHtml + rowsHtml;
}

function renderRankingLists() {
  const titleEl = document.getElementById("rankMonthTitle");
  const mainBox = document.getElementById("rankMainList");
  const refBox = document.getElementById("rankAllTimeRef");
  if (!mainBox || !refBox) return;

  const year = statsMonthView.getFullYear();
  const month = statsMonthView.getMonth() + 1;
  const prefix = `${year}-${String(month).padStart(2, "0")}`;
  if (titleEl) titleEl.textContent = `${year}년 ${month}월`;

  const thisMonthBtn = document.getElementById("rankThisMonthBtn");
  if (thisMonthBtn) {
    const isCurMonth = isSameYearMonth(statsMonthView, new Date());
    thisMonthBtn.disabled = isCurMonth;
    thisMonthBtn.classList.toggle("is-current", isCurMonth);
  }

  // 월별 포인트 집계 (pointLogs 기준)
  const monthly = {};
  MEMBERS.forEach(m => { monthly[m] = { earned: 0, spent: 0, balance: 0 }; });
  (state.pointLogs || []).forEach(l => {
    if (!l || !(l.date || "").startsWith(prefix) || !monthly[l.who]) return;
    const d = Number(l.delta) || 0;
    if (d > 0) monthly[l.who].earned += d;
    else if (d < 0) monthly[l.who].spent += Math.abs(d);
    monthly[l.who].balance += d;
  });

  const allTimeVal = (m) => {
    if (rankingMetric === "balance") return getBalance(m);
    if (rankingMetric === "earned") return (state.points[m] && state.points[m].earned) || 0;
    return (state.points[m] && state.points[m].spent) || 0;
  };
  const monthVal = (m) => monthly[m][rankingMetric] || 0;
  const medals = ["🥇", "🥈", "🥉", "4️⃣"];

  if (rankingMetric === "balance") {
    // SSOT: 보유 TOP은 상단 헤더 '내 보유 점수'와 동일한 getBalance() 함수를 직접 참조
    const sorted = [...MEMBERS].sort((a, b) => getBalance(b) - getBalance(a) || monthVal(b) - monthVal(a));
    const maxBal = Math.max(1, ...sorted.map(m => Math.max(0, getBalance(m))));

    mainBox.innerHTML = `<div class="list-sub" style="margin-bottom:6px; font-weight:700;">현재 보유 포인트 TOP (서버 동기화 기준)</div>` +
      sorted.map((m, i) => {
        const bal = getBalance(m);
        const pct = bal > 0 ? Math.max(6, Math.round((bal / maxBal) * 100)) : 0;
        const mNet = monthly[m].balance;
        const mNetText = `${mNet > 0 ? "+" : ""}${mNet}P`;
        const isMe = m === currentUser;
        return `
          <div class="rank-main-row">
            <div class="rank-main-head">
              <span>${medals[i] || `${i + 1}등`} ${esc(getMemberIcon(m))} <strong>${m}</strong>${isMe ? ` <span class="badge badge-orange" style="padding:1px 6px; font-size:10px;">나</span>` : ""}</span>
              <span class="rank-main-val" style="color:${bal < 0 ? "var(--red)" : "var(--on-surface)"};">${bal}P</span>
            </div>
            <div class="list-sub" style="margin-bottom:2px;">${month}월 순변동: ${mNetText}</div>
            <div class="stat-bar-track"><div class="stat-bar-fill balance" style="width:${pct}%;"></div></div>
          </div>`;
      }).join("");

    const mSorted = [...MEMBERS].sort((a, b) => monthVal(b) - monthVal(a) || getBalance(b) - getBalance(a));
    refBox.innerHTML = `
      <div class="rank-ref-title">참고 · ${month}월 순변동 순위</div>
      <div class="rank-ref-grid">
        ${mSorted.map((m, i) => {
          const v = monthVal(m);
          return `<div class="rank-ref-item"><span>${i + 1}위 ${esc(getMemberIcon(m))} ${m}</span><span>${v > 0 ? "+" : ""}${v}P</span></div>`;
        }).join("")}
      </div>`;
    return;
  }

  const metricMeta = rankingMetric === "earned"
    ? { label: `${month}월 적립 합계`, refTitle: "참고 · 전체 누적 적립 순위", barCls: "earned" }
    : { label: `${month}월 사용 합계`, refTitle: "참고 · 전체 누적 사용 순위", barCls: "spent" };

  const mSorted = [...MEMBERS].sort((a, b) => monthVal(b) - monthVal(a) || allTimeVal(b) - allTimeVal(a));
  const maxAbs = Math.max(1, ...mSorted.map(m => Math.max(0, monthVal(m))));

  mainBox.innerHTML = `<div class="list-sub" style="margin-bottom:6px; font-weight:700;">${metricMeta.label}</div>` +
    mSorted.map((m, i) => {
      const mv = monthVal(m);
      const pct = mv > 0 ? Math.max(6, Math.round((mv / maxAbs) * 100)) : 0;
      const valColor = rankingMetric === "earned" ? "var(--green)" : "var(--red)";
      return `
        <div class="rank-main-row">
          <div class="rank-main-head">
            <span>${medals[i] || `${i + 1}등`} ${esc(getMemberIcon(m))} <strong>${m}</strong></span>
            <span class="rank-main-val" style="color:${valColor};">${mv}P</span>
          </div>
          <div class="stat-bar-track"><div class="stat-bar-fill ${metricMeta.barCls}" style="width:${pct}%;"></div></div>
        </div>`;
    }).join("");

  const aSorted = [...MEMBERS].sort((a, b) => allTimeVal(b) - allTimeVal(a));
  refBox.innerHTML = `
    <div class="rank-ref-title">${metricMeta.refTitle}</div>
    <div class="rank-ref-grid">
      ${aSorted.map((m, i) => `<div class="rank-ref-item"><span>${i + 1}위 ${esc(getMemberIcon(m))} ${m}</span><span>${allTimeVal(m)}P</span></div>`).join("")}
    </div>`;
}

function openRankingModal(initialTab = "stats") {
  renderPointsSection();
  switchPointsModalTab(initialTab);
  openModal("rankingModal");
}


/* ==========================================================================
   [08. 배라 상태 - 몸무게 & 배 둘레(카메라 측정) & 그래프 & 간식 CRUD]
   ========================================================================== */
let healthChartView = "both";

function setHealthChartView(mode) {
  healthChartView = (mode === "weight" || mode === "girth") ? mode : "both";
  const wWrap = document.getElementById("weightChartWrap");
  const gWrap = document.getElementById("girthChartWrap");
  if (wWrap) wWrap.style.display = (healthChartView === "both" || healthChartView === "weight") ? "block" : "none";
  if (gWrap) gWrap.style.display = (healthChartView === "both" || healthChartView === "girth") ? "block" : "none";
  const tabMap = { both: "chartTabBoth", weight: "chartTabWeight", girth: "chartTabGirth" };
  Object.entries(tabMap).forEach(([k, id]) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("active", k === healthChartView);
  });
}

function renderHomeWeightCard(targetW) {
  const box = document.getElementById("homeWeightCard");
  if (!box) return;
  const targetLabel = formatKg(targetW);
  const hasWeight = state.weight && state.weight.value > 0;
  const curW = hasWeight ? Number(state.weight.value) : 0;
  const hasGirth = state.girth && state.girth.value > 0;
  const curG = hasGirth ? Number(state.girth.value) : 0;
  const targetG = Number(state.targetGirth) > 0 ? Number(state.targetGirth) : 0;
  const badge = !hasWeight
    ? `<span class="badge badge-blue">측정 전</span>`
    : curW > targetW
      ? `<span class="badge badge-red">+${(curW - targetW).toFixed(2)}kg 초과</span>`
      : `<span class="badge badge-green">정상 범위</span>`;

  box.innerHTML = `
    <div class="card-title"><span>📊 배라 체형 · 건강</span>${badge}</div>
    <div class="home-metric-grid">
      <div class="home-metric-box hm-weight">
        <div class="hm-label">⚖️ 몸무게</div>
        <div class="hm-val">${hasWeight ? curW.toFixed(2) + " kg" : "- kg"}</div>
        <div class="hm-sub">목표 ${targetLabel}kg${hasWeight ? ` (${curW > targetW ? "+" : ""}${(curW - targetW).toFixed(2)})` : ""}</div>
      </div>
      <div class="home-metric-box hm-girth">
        <div class="hm-label">📏 배 둘레</div>
        <div class="hm-val">${hasGirth ? curG.toFixed(1) + " cm" : "- cm"}</div>
        <div class="hm-sub">${targetG > 0 ? `목표 ${targetG.toFixed(1)}cm` : (hasGirth && state.girth.date ? esc(state.girth.date) : "카메라 측정 가능")}</div>
      </div>
    </div>`;
}

function buildMetricLineSvg({ data, target, unit, color, gradId, emptyMsg, decimals }) {
  if (!data.length) return `<div class="list-sub" style="padding:14px 4px; text-align:center;">${emptyMsg}</div>`;
  const W = 340, H = 152, padX = 28, padTop = 24, padBot = 24;
  const vals = data.map(d => Number(d.value));
  const refs = target > 0 ? [...vals, target] : vals;
  const padVal = Math.max(unit === "cm" ? 1.5 : 0.4, (Math.max(...refs) - Math.min(...refs)) * 0.25);
  const minV = Math.min(...refs) - padVal;
  const maxV = Math.max(...refs) + padVal;
  const range = Math.max(unit === "cm" ? 1.0 : 0.5, maxV - minV);
  const toX = (i) => data.length === 1 ? W / 2 : padX + (i / (data.length - 1)) * (W - padX * 2);
  const toY = (v) => H - padBot - ((v - minV) / range) * (H - padTop - padBot);

  const linePts = data.map((d, i) => `${toX(i).toFixed(1)},${toY(Number(d.value)).toFixed(1)}`).join(" ");
  const areaPts = data.length > 1
    ? `${toX(0).toFixed(1)},${(H - padBot).toFixed(1)} ${linePts} ${toX(data.length - 1).toFixed(1)},${(H - padBot).toFixed(1)}`
    : "";

  const gridLines = [0, 0.5, 1].map(t => {
    const gy = (padTop + t * (H - padTop - padBot)).toFixed(1);
    return `<line x1="${padX - 8}" y1="${gy}" x2="${W - padX + 8}" y2="${gy}" stroke="#E7DCC9" stroke-width="0.9" />`;
  }).join("");

  const targetLine = target > 0 ? (() => {
    const ty = toY(target).toFixed(1);
    return `<line x1="${padX - 6}" y1="${ty}" x2="${W - padX + 6}" y2="${ty}" stroke="#2F6FD1" stroke-dasharray="4 3" stroke-width="1.2" />
      <text x="${W - padX + 4}" y="${Number(ty) - 4}" text-anchor="end" font-size="9" fill="#2F6FD1" font-weight="700">목표 ${target.toFixed(decimals)}${unit}</text>`;
  })() : "";

  const dots = data.map((d, i) => {
    const x = toX(i).toFixed(1), y = toY(Number(d.value)).toFixed(1);
    return `
      <circle cx="${x}" cy="${y}" r="4.5" fill="${color}" stroke="#FFFFFF" stroke-width="2" />
      <text x="${x}" y="${Number(y) - 9}" text-anchor="middle" font-size="9.5" fill="#3A2A20" font-weight="800">${Number(d.value).toFixed(decimals)}</text>
      <text x="${x}" y="${H - 7}" text-anchor="middle" font-size="9" fill="#735F52">${esc((d.date || "").slice(5))}</text>`;
  }).join("");

  return `
    <svg viewBox="0 0 ${W} ${H}" class="weight-chart-svg">
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${color}" stop-opacity="0.26" />
          <stop offset="100%" stop-color="${color}" stop-opacity="0.02" />
        </linearGradient>
      </defs>
      ${gridLines}
      ${targetLine}
      ${data.length > 1 ? `<polygon fill="url(#${gradId})" points="${areaPts}" />` : ""}
      ${data.length > 1 ? `<polyline fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" points="${linePts}" />` : ""}
      ${dots}
    </svg>`;
}

function renderWeightChart(targetW) {
  const box = document.getElementById("weightChartBox");
  const listEl = document.getElementById("weightHistoryList");
  const data = [...(state.weightHistory || [])]
    .sort((a, b) => (a.date || "").localeCompare(b.date || "") || (a.updatedAt || 0) - (b.updatedAt || 0))
    .slice(-12);

  box.innerHTML = buildMetricLineSvg({
    data,
    target: targetW,
    unit: "kg",
    color: "#D97A22",
    gradId: "weightAreaGrad",
    emptyMsg: "몸무게를 측정하면 변화 추세 그래프가 그려집니다.",
    decimals: 1
  });

  listEl.innerHTML = [...data].reverse().slice(0, 5).map(w => `
    <div class="list-item">
      <div><strong>${Number(w.value).toFixed(2)} kg</strong> <span class="list-sub">· ${esc(w.date)}</span></div>
      <button class="mini-btn del" onclick="deleteWeightEntry('${esc(w.id)}')">삭제</button>
    </div>`).join("");
}

function renderGirthChart(targetG) {
  const box = document.getElementById("girthChartBox");
  const listEl = document.getElementById("girthHistoryList");
  if (!box || !listEl) return;
  const data = [...(state.girthHistory || [])]
    .sort((a, b) => (a.date || "").localeCompare(b.date || "") || (a.updatedAt || 0) - (b.updatedAt || 0))
    .slice(-12);

  box.innerHTML = buildMetricLineSvg({
    data,
    target: targetG,
    unit: "cm",
    color: "#9C5A2C",
    gradId: "girthAreaGrad",
    emptyMsg: "카메라나 줄자로 배 둘레를 재면 변화 그래프가 그려집니다.",
    decimals: 1
  });

  listEl.innerHTML = [...data].reverse().slice(0, 5).map(g => {
    const methodBadge = g.method === "camera"
      ? `<span class="badge badge-girth" style="padding:2px 7px; font-size:10px;">📷 카메라</span>`
      : `<span class="badge badge-orange" style="padding:2px 7px; font-size:10px;">✏️ 줄자</span>`;
    return `
      <div class="list-item">
        <div>
          <strong>${Number(g.value).toFixed(1)} cm</strong> ${methodBadge}
          <div class="list-sub">${esc(g.date)}${g.memo ? " · " + esc(g.memo) : ""}${g.widthCm ? ` · 폭 ${Number(g.widthCm).toFixed(1)}cm 기준` : ""}</div>
        </div>
        <button class="mini-btn del" onclick="deleteGirthEntry('${esc(g.id)}')">삭제</button>
      </div>`;
  }).join("");
}

function openTargetGirthModal() {
  document.getElementById("targetGirthInput").value = Number(state.targetGirth) > 0 ? Number(state.targetGirth).toFixed(1) : "";
  openModal("targetGirthModal");
}
function saveTargetGirth() {
  const raw = document.getElementById("targetGirthInput").value.trim();
  if (!raw) {
    state.targetGirth = 0;
  } else {
    const val = parseFloat(raw);
    if (isNaN(val) || val < 10 || val > 150) return toast("올바른 목표 배 둘레(10~150cm)를 입력해 주세요.");
    state.targetGirth = +val.toFixed(1);
  }
  state.settingsUpdatedAt = Date.now();
  saveSettingsBackup(state);
  addEventLog("목표 배 둘레", state.targetGirth > 0 ? `목표 배 둘레를 ${state.targetGirth.toFixed(1)}cm로 설정` : "목표 배 둘레 해제");
  saveState(); closeModal("targetGirthModal"); renderAll();
  toast(state.targetGirth > 0 ? `목표 배 둘레 ${state.targetGirth.toFixed(1)}cm 설정 완료!` : "목표 배 둘레를 해제했어요.");
}

function openGirthManualModal() {
  document.getElementById("girthManualValue").value = state.girth && state.girth.value > 0 ? Number(state.girth.value).toFixed(1) : "";
  document.getElementById("girthManualMemo").value = "";
  openModal("girthManualModal");
}
function saveManualGirth() {
  const val = parseFloat(document.getElementById("girthManualValue").value);
  if (isNaN(val) || val < 10 || val > 150) return toast("올바른 배 둘레(10~150cm)를 입력해 주세요.");
  const rounded = +val.toFixed(1);
  const memo = document.getElementById("girthManualMemo").value.trim();
  const date = todayStr();
  state.girth = { value: rounded, date, method: "manual" };
  state.girthHistory.push({ id: makeId(), date, value: rounded, method: "manual", memo, updatedAt: Date.now() });
  addEventLog("배 둘레 기록", `${rounded.toFixed(1)}cm (줄자 직접 입력)`);
  saveState(); closeModal("girthManualModal"); renderAll();
  toast(`배 둘레 ${rounded.toFixed(1)}cm 기록 완료!`);
}
function deleteGirthEntry(id) {
  if (!confirm("이 배 둘레 기록을 삭제할까요?")) return;
  state.girthHistory = state.girthHistory.filter(x => x.id !== id);
  state.deletedIds.push(id);
  const last = [...state.girthHistory].sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.updatedAt || 0) - (a.updatedAt || 0))[0];
  state.girth = last ? { value: last.value, date: last.date, method: last.method || "manual" } : { value: 0, date: "", method: "" };
  saveState(); renderAll();
}

/* ---------- 카메라 배 둘레 근사치 측정 (신용카드 ISO ID-1 기준 + 확대 돋보기) ---------- */
const girthWiz = {
  step: 0,
  photoCanvas: null,
  photoUrl: null,
  cardRefCm: CARD_LONG_CM,
  shapeFactor: 1.0,
  cardPts: [{ x: 0.34, y: 0.35 }, { x: 0.66, y: 0.35 }],
  bellyPts: [{ x: 0.22, y: 0.62 }, { x: 0.78, y: 0.62 }],
  activeHandle: null, // { group: 'card'|'belly', idx: 0|1 }
  dragging: false,
  computedWidthCm: 0,
  computedGirthCm: 0,
  bound: false
};

function openGirthMeasureModal() {
  resetGirthWizard();
  openModal("girthMeasureModal");
}

function closeGirthMeasureModal() {
  releaseGirthPhoto();
  closeModal("girthMeasureModal");
}

function releaseGirthPhoto() {
  if (girthWiz.photoUrl) {
    try { URL.revokeObjectURL(girthWiz.photoUrl); } catch {}
    girthWiz.photoUrl = null;
  }
  girthWiz.photoCanvas = null;
  girthWiz.activeHandle = null;
  girthWiz.dragging = false;
  const cam = document.getElementById("girthCameraInput");
  const gal = document.getElementById("girthGalleryInput");
  if (cam) cam.value = "";
  if (gal) gal.value = "";
}

function resetGirthWizard() {
  releaseGirthPhoto();
  girthWiz.step = 0;
  girthWiz.cardRefCm = CARD_LONG_CM;
  girthWiz.shapeFactor = 1.0;
  girthWiz.cardPts = [{ x: 0.34, y: 0.34 }, { x: 0.66, y: 0.34 }];
  girthWiz.bellyPts = [{ x: 0.22, y: 0.62 }, { x: 0.78, y: 0.62 }];
  girthWiz.computedWidthCm = 0;
  girthWiz.computedGirthCm = 0;
  const memoEl = document.getElementById("girthMeasureMemo");
  if (memoEl) memoEl.value = "";
  document.getElementById("cardRefLongBtn")?.classList.add("active");
  document.getElementById("cardRefShortBtn")?.classList.remove("active");
  document.querySelectorAll("#girthShapeChips .select-chip").forEach(c => {
    c.classList.toggle("active", Number(c.dataset.factor) === 1.0);
  });
  setGirthWizardStep(0);
}

function handleGirthPhotoSelect(event) {
  const file = event.target && event.target.files && event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) return toast("이미지 파일만 선택할 수 있어요.");

  releaseGirthPhoto();
  const loadIntoCanvas = (source, sw, sh) => {
    const maxDim = 1200;
    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    const dw = Math.max(1, Math.round(sw * scale));
    const dh = Math.max(1, Math.round(sh * scale));
    const off = document.createElement("canvas");
    off.width = dw;
    off.height = dh;
    const octx = off.getContext("2d");
    octx.drawImage(source, 0, 0, dw, dh);
    girthWiz.photoCanvas = off;
    girthWiz.cardPts = [{ x: 0.34, y: 0.34 }, { x: 0.66, y: 0.34 }];
    girthWiz.bellyPts = [{ x: 0.22, y: 0.62 }, { x: 0.78, y: 0.62 }];
    bindGirthCanvasEvents();
    setGirthWizardStep(1);
  };

  if (typeof createImageBitmap === "function") {
    createImageBitmap(file, { imageOrientation: "from-image" })
      .then(bmp => {
        loadIntoCanvas(bmp, bmp.width, bmp.height);
        if (bmp.close) bmp.close();
      })
      .catch(() => fallbackLoadGirthImg(file, loadIntoCanvas));
  } else {
    fallbackLoadGirthImg(file, loadIntoCanvas);
  }
}

function fallbackLoadGirthImg(file, cb) {
  const url = URL.createObjectURL(file);
  girthWiz.photoUrl = url;
  const img = new Image();
  img.onload = () => cb(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
  img.onerror = () => toast("사진을 불러오지 못했어요. 다시 시도해 주세요.");
  img.src = url;
}

function setGirthWizardStep(step) {
  girthWiz.step = step;
  for (let i = 0; i <= 3; i++) {
    const badge = document.getElementById(`gStepBadge${i}`);
    if (!badge) continue;
    badge.classList.toggle("active", i === step);
    badge.classList.toggle("done", i < step);
  }
  document.getElementById("girthStepSelect").style.display = step === 0 ? "block" : "none";
  document.getElementById("girthStepCanvas").style.display = (step === 1 || step === 2) ? "block" : "none";
  document.getElementById("girthStepSave").style.display = step === 3 ? "block" : "none";

  if (step === 1) {
    document.getElementById("girthCanvasHint").innerHTML = `주황색 점 <strong>2개</strong>를 신용카드의 선택한 변 <strong>양끝</strong>에 맞춰주세요. (끄는 동안 돋보기가 떠요)`;
    document.getElementById("girthCardRefBar").style.display = "flex";
    document.getElementById("girthShapeBar").style.display = "none";
    document.getElementById("girthNextBtn").textContent = "다음: 배 폭 맞추기";
    requestAnimationFrame(() => drawGirthCanvas());
  } else if (step === 2) {
    document.getElementById("girthCanvasHint").innerHTML = `초록색 점 <strong>2개</strong>를 배라의 <strong>가장 넓은 배 양끝</strong>에 맞춰주세요.`;
    document.getElementById("girthCardRefBar").style.display = "none";
    document.getElementById("girthShapeBar").style.display = "block";
    document.getElementById("girthNextBtn").textContent = "측정값 확인";
    requestAnimationFrame(() => drawGirthCanvas());
  } else if (step === 3) {
    updateGirthComputation();
    if (girthWiz.computedGirthCm <= 0) {
      toast("카드 길이 점을 먼저 정확히 맞춰 주세요.");
      return setGirthWizardStep(1);
    }
    const rounded = +girthWiz.computedGirthCm.toFixed(1);
    document.getElementById("girthFinalInput").value = rounded.toFixed(1);
    document.getElementById("girthResultDisplay").textContent = `약 ${rounded.toFixed(1)} cm`;
    const shapeLabel = girthWiz.shapeFactor === 0.94 ? "살짝 납작" : girthWiz.shapeFactor === 1.05 ? "살짝 높음" : "원형 기본";
    const prev = state.girth && state.girth.value > 0 ? Number(state.girth.value) : 0;
    const diffText = prev > 0 ? ` · 이전 대비 ${rounded >= prev ? "+" : ""}${(rounded - prev).toFixed(1)}cm` : "";
    document.getElementById("girthResultDetail").textContent = `배 폭 ${girthWiz.computedWidthCm.toFixed(1)}cm × π × ${girthWiz.shapeFactor.toFixed(2)} (${shapeLabel})${diffText}`;
  }
}

function girthPrevStep() {
  if (girthWiz.step === 2) setGirthWizardStep(1);
  else setGirthWizardStep(0);
}

function girthNextStep() {
  if (girthWiz.step === 1) {
    const px = getGirthDistPx(girthWiz.cardPts);
    if (px < 24) return toast("카드 기준점을 카드의 양끝으로 더 벌려 주세요.");
    setGirthWizardStep(2);
  } else if (girthWiz.step === 2) {
    const px = getGirthDistPx(girthWiz.bellyPts);
    if (px < 24) return toast("배 양끝 점을 배 폭에 맞게 벌려 주세요.");
    setGirthWizardStep(3);
  }
}

function setGirthCardRef(kind) {
  girthWiz.cardRefCm = kind === "short" ? CARD_SHORT_CM : CARD_LONG_CM;
  document.getElementById("cardRefLongBtn")?.classList.toggle("active", kind !== "short");
  document.getElementById("cardRefShortBtn")?.classList.toggle("active", kind === "short");
  drawGirthCanvas();
}

function setGirthShapeFactor(factor, btnEl) {
  girthWiz.shapeFactor = Number(factor) || 1.0;
  document.querySelectorAll("#girthShapeChips .select-chip").forEach(c => c.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");
  drawGirthCanvas();
}

function getGirthDistPx(pts) {
  if (!girthWiz.photoCanvas) return 0;
  const w = girthWiz.photoCanvas.width, h = girthWiz.photoCanvas.height;
  return Math.hypot((pts[1].x - pts[0].x) * w, (pts[1].y - pts[0].y) * h);
}

function updateGirthComputation() {
  const cardPx = getGirthDistPx(girthWiz.cardPts);
  const bellyPx = getGirthDistPx(girthWiz.bellyPts);
  if (!cardPx || cardPx < 10) {
    girthWiz.computedWidthCm = 0;
    girthWiz.computedGirthCm = 0;
    return;
  }
  const pxPerCm = cardPx / girthWiz.cardRefCm;
  const widthCm = bellyPx / pxPerCm;
  girthWiz.computedWidthCm = widthCm;
  girthWiz.computedGirthCm = widthCm * Math.PI * girthWiz.shapeFactor;

  const infoEl = document.getElementById("girthCardLiveInfo");
  const liveEl = document.getElementById("girthLiveResult");
  if (girthWiz.step === 1 && infoEl) {
    infoEl.textContent = `기준 길이: ${girthWiz.cardRefCm.toFixed(2)}cm (${Math.round(cardPx)}px)`;
  } else if (girthWiz.step === 2) {
    if (infoEl) infoEl.textContent = `카드 기준 고정: ${girthWiz.cardRefCm.toFixed(2)}cm · 1cm ≈ ${pxPerCm.toFixed(1)}px`;
    if (liveEl) {
      liveEl.textContent = `배 폭 약 ${widthCm.toFixed(1)} cm  →  예상 배 둘레 약 ${girthWiz.computedGirthCm.toFixed(1)} cm`;
    }
  }
}

function drawGirthCanvas() {
  const canvas = document.getElementById("girthCanvas");
  const photo = girthWiz.photoCanvas;
  if (!canvas || !photo) return;

  const wrapW = canvas.parentElement ? canvas.parentElement.clientWidth : 340;
  const cssW = Math.max(240, wrapW);
  const aspect = photo.height / photo.width;
  const maxCssH = Math.min(430, Math.round(window.innerHeight * 0.50));
  let drawW = cssW;
  let drawH = Math.round(cssW * aspect);
  if (drawH > maxCssH) {
    drawH = maxCssH;
    drawW = Math.round(drawH / aspect);
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${drawH}px`;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(drawH * dpr);

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#1C1815";
  ctx.fillRect(0, 0, cssW, drawH);

  const ox = (cssW - drawW) / 2;
  const oy = 0;
  canvas._imgRect = { ox, oy, drawW, drawH, cssW, cssH: drawH };
  ctx.drawImage(photo, ox, oy, drawW, drawH);

  const toPx = (pt) => ({ x: ox + pt.x * drawW, y: oy + pt.y * drawH });

  const drawSegment = (pts, strokeColor, handleColor, labelText, active, showHandles) => {
    const p0 = toPx(pts[0]), p1 = toPx(pts[1]);
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = active ? 3.5 : 2.2;
    ctx.setLineDash(active ? [8, 5] : [5, 5]);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Label pill at midpoint
    const mx = (p0.x + p1.x) / 2;
    const my = (p0.y + p1.y) / 2 - 18;
    ctx.font = "bold 11.5px -apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif";
    const tw = ctx.measureText(labelText).width;
    const pw = tw + 14, ph = 20;
    const lx = Math.min(Math.max(4, mx - pw / 2), cssW - pw - 4);
    const ly = Math.min(Math.max(4, my - ph / 2), drawH - ph - 4);
    ctx.fillStyle = "rgba(32, 24, 18, 0.80)";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(lx, ly, pw, ph, 10);
    else ctx.rect(lx, ly, pw, ph);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(labelText, lx + pw / 2, ly + ph / 2 + 0.5);

    if (showHandles) {
      [p0, p1].forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
        ctx.fillStyle = handleColor;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
      });
    }
    ctx.restore();
  };

  updateGirthComputation();

  if (girthWiz.step === 1) {
    drawSegment(girthWiz.cardPts, "#F2A93B", "#D97A22", `${girthWiz.cardRefCm.toFixed(2)} cm`, true, true);
  } else if (girthWiz.step === 2) {
    drawSegment(girthWiz.cardPts, "rgba(242, 169, 59, 0.72)", "#D97A22", `기준 ${girthWiz.cardRefCm.toFixed(2)}cm`, false, false);
    drawSegment(girthWiz.bellyPts, "#E07A47", "#9C5A2C", `폭 ${girthWiz.computedWidthCm.toFixed(1)}cm`, true, true);
  }

  // 드래그 중 확대 돋보기 (손가락에 가려지지 않게 자동 상/하 배치)
  if (girthWiz.dragging && girthWiz.activeHandle) {
    const grp = girthWiz.activeHandle.group === "card" ? girthWiz.cardPts : girthWiz.bellyPts;
    const normPt = grp[girthWiz.activeHandle.idx];
    const hp = toPx(normPt);
    const radius = 44;
    const zoom = 2.6;
    const lCx = Math.min(Math.max(radius + 8, hp.x), cssW - radius - 8);
    const lCy = hp.y > radius * 2 + 28 ? hp.y - radius - 34 : Math.min(drawH - radius - 8, hp.y + radius + 34);

    ctx.save();
    ctx.beginPath();
    ctx.arc(lCx, lCy, radius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.clip();

    const srcX = normPt.x * photo.width;
    const srcY = normPt.y * photo.height;
    const sampleW = (radius * 2) / (zoom * (drawW / photo.width));
    const sampleH = (radius * 2) / (zoom * (drawH / photo.height));
    ctx.drawImage(photo, srcX - sampleW / 2, srcY - sampleH / 2, sampleW, sampleH, lCx - radius, lCy - radius, radius * 2, radius * 2);

    // 십자선
    ctx.strokeStyle = girthWiz.activeHandle.group === "card" ? "#F2A93B" : "#E07A47";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(lCx - 12, lCy); ctx.lineTo(lCx + 12, lCy);
    ctx.moveTo(lCx, lCy - 12); ctx.lineTo(lCx, lCy + 12);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(lCx, lCy, radius, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();
    ctx.restore();
  }
}

function bindGirthCanvasEvents() {
  if (girthWiz.bound) return;
  const canvas = document.getElementById("girthCanvas");
  if (!canvas) return;
  girthWiz.bound = true;

  const getLocal = (e) => {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const toNorm = (x, y) => {
    const r = canvas._imgRect;
    if (!r) return { x: 0.5, y: 0.5 };
    return {
      x: Math.min(1, Math.max(0, (x - r.ox) / r.drawW)),
      y: Math.min(1, Math.max(0, (y - r.oy) / r.drawH))
    };
  };

  canvas.addEventListener("pointerdown", (e) => {
    if (girthWiz.step !== 1 && girthWiz.step !== 2) return;
    const r = canvas._imgRect;
    if (!r) return;
    const p = getLocal(e);
    const group = girthWiz.step === 1 ? "card" : "belly";
    const pts = group === "card" ? girthWiz.cardPts : girthWiz.bellyPts;
    let bestIdx = 0, bestDist = Infinity;
    pts.forEach((pt, idx) => {
      const px = r.ox + pt.x * r.drawW;
      const py = r.oy + pt.y * r.drawH;
      const d = Math.hypot(p.x - px, p.y - py);
      if (d < bestDist) { bestDist = d; bestIdx = idx; }
    });
    girthWiz.activeHandle = { group, idx: bestIdx };
    girthWiz.dragging = true;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    // 가까운 끝점을 탭한 위치로 즉시 이동하고 돋보기와 함께 미세 조정
    pts[bestIdx] = toNorm(p.x, p.y);
    e.preventDefault();
    drawGirthCanvas();
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!girthWiz.dragging || !girthWiz.activeHandle) return;
    const p = getLocal(e);
    const pts = girthWiz.activeHandle.group === "card" ? girthWiz.cardPts : girthWiz.bellyPts;
    pts[girthWiz.activeHandle.idx] = toNorm(p.x, p.y);
    e.preventDefault();
    drawGirthCanvas();
  });

  const endDrag = (e) => {
    if (!girthWiz.dragging) return;
    girthWiz.dragging = false;
    girthWiz.activeHandle = null;
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
    drawGirthCanvas();
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
}

function adjustGirthResult(delta) {
  const input = document.getElementById("girthFinalInput");
  const cur = parseFloat(input.value) || girthWiz.computedGirthCm || 0;
  const next = Math.min(150, Math.max(10, +(cur + delta).toFixed(1)));
  input.value = next.toFixed(1);
  syncGirthResultFromInput();
}

function syncGirthResultFromInput() {
  const val = parseFloat(document.getElementById("girthFinalInput").value);
  document.getElementById("girthResultDisplay").textContent = (!isNaN(val) && val > 0) ? `약 ${val.toFixed(1)} cm` : "- cm";
}

function saveCameraGirth() {
  const val = parseFloat(document.getElementById("girthFinalInput").value);
  if (isNaN(val) || val < 10 || val > 150) return toast("올바른 배 둘레(10~150cm)를 입력해 주세요.");
  const rounded = +val.toFixed(1);
  const memo = document.getElementById("girthMeasureMemo").value.trim();
  const date = todayStr();
  state.girth = { value: rounded, date, method: "camera" };
  state.girthHistory.push({
    id: makeId(),
    date,
    value: rounded,
    widthCm: +girthWiz.computedWidthCm.toFixed(1),
    method: "camera",
    memo,
    updatedAt: Date.now()
  });
  addEventLog("배 둘레 측정", `약 ${rounded.toFixed(1)}cm (카메라 · 신용카드 기준)`);
  saveState();
  closeGirthMeasureModal();
  renderAll();
  toast(`배 둘레 약 ${rounded.toFixed(1)}cm 기록 완료!`);
}

function openTargetWeightModal() {
  document.getElementById("targetWeightInput").value = formatKg(state.targetWeight || DEFAULT_TARGET_WEIGHT);
  openModal("targetWeightModal");
}
function saveTargetWeight() {
  const val = parseFloat(document.getElementById("targetWeightInput").value);
  if (isNaN(val) || val <= 0 || val > 100) return toast("올바른 목표 몸무게를 입력해 주세요.");
  state.targetWeight = +val.toFixed(2);
  state.settingsUpdatedAt = Date.now();
  saveSettingsBackup(state);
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

/* ---------- 배라 한 끼 식사 적정량 (DER 자동 전환 + 산책 보정 + 간식 자동 차감) ---------- */
let mealConfigEditing = false;

function calcRER(weightKg) {
  const w = Number(weightKg);
  return (w > 0) ? 70 * Math.pow(w, 0.75) : 0;
}

function getSnackDate(s) {
  if (!s) return "";
  if (s.date && /^\d{4}-\d{2}-\d{2}$/.test(s.date)) return s.date;
  if (s.updatedAt) return formatLocalDate(new Date(Number(s.updatedAt)));
  return "";
}

function getSnackUnitKcal(s) {
  if (!s) return 0;
  if (s.unitKcal !== undefined && s.unitKcal !== null && s.unitKcal !== "") {
    return Math.max(0, Math.round(Number(s.unitKcal) || 0));
  }
  const mapVal = state.snackKcalMap && state.snackKcalMap[s.name];
  return Math.max(0, Math.round(Number(mapVal) || 0));
}

function getSnackTotalKcal(s) {
  const unit = getSnackUnitKcal(s);
  const count = Math.max(1, Math.floor(Number(s && s.count) || 1));
  return Math.round(unit * count);
}

function getTodaySnackSummary() {
  const td = todayStr();
  const todayItems = (state.snacks || []).filter(s => getSnackDate(s) === td);
  const totalKcal = todayItems.reduce((acc, s) => acc + getSnackTotalKcal(s), 0);
  return { items: todayItems, count: todayItems.length, totalKcal };
}

function getTodayWalkActivity() {
  const td = todayStr();
  const todayWalks = (state.walks || []).filter(w => w && w.date === td);
  const totalMin = todayWalks.reduce((acc, w) => acc + (Number(w.minutes) || 0), 0);
  const totalMeters = todayWalks.reduce((acc, w) => acc + (Number(w.meters) || 0), 0);
  const totalSteps = todayWalks.reduce((acc, w) => {
    const steps = Number(w.steps);
    return acc + (steps > 0 ? Math.round(steps) : Math.round((Number(w.meters) || 0) / STEP_STRIDE_M));
  }, 0);
  const hasWithBaeraOuting = (state.schedules || []).some(s => s && s.date === td && s.type === "withBaera");

  let bonusRate = 0;
  let source = "none";
  if (totalMin > 0 || totalSteps > 0) {
    const timeUnits = totalMin / 30;
    const stepUnits = totalSteps / 3000;
    const activityUnits = (totalMin > 0 && totalSteps > 0)
      ? (timeUnits * 0.5 + stepUnits * 0.5)
      : Math.max(timeUnits, stepUnits);
    bonusRate = Math.min(0.30, activityUnits * 0.08); // 30분 / 3,000보당 +8% 비례 가산 (최대 +30%)
    source = "walk";
  } else if (hasWithBaeraOuting) {
    bonusRate = 0.05; // 외출 기록만 있는 경우 기본 +5% 소폭 가산
    source = "outing";
  }

  return { totalMin, totalMeters, totalSteps, hasWithBaeraOuting, bonusRate, source };
}

function kcalToFoodGrams(kcal, kcalPer100g) {
  const k = Math.max(0, Number(kcal) || 0);
  const density = Number(kcalPer100g) || DEFAULT_FOOD_KCAL_100G;
  return density > 0 ? Math.round((k / density) * 100) : 0;
}

function computeBaeraMealMetrics() {
  const hasWeight = !!(state.weight && Number(state.weight.value) > 0);
  const currentW = hasWeight ? Number(state.weight.value) : 0;
  const targetW = (Number(state.targetWeight) > 0) ? Number(state.targetWeight) : 0;
  const meals = Math.max(1, Math.min(6, Math.round(Number(state.mealsPerDay) || DEFAULT_MEALS_PER_DAY)));
  const kcalPer100g = Math.max(50, Math.min(800, Math.round(Number(state.foodKcalPer100g) || DEFAULT_FOOD_KCAL_100G)));

  const isLossMode = hasWeight && targetW > 0 && currentW > targetW;
  const derFactor = isLossMode ? 1.1 : 1.6;
  const walk = getTodayWalkActivity();
  const snack = getTodaySnackSummary();

  const rerCur = hasWeight ? calcRER(currentW) : 0;
  const baseDerCur = rerCur * derFactor;
  const walkBonusKcal = Math.round(baseDerCur * walk.bonusRate);
  const walkBonusPct = Math.round(walk.bonusRate * 100);
  const dailyDerCur = Math.round(baseDerCur + walkBonusKcal);

  const rerTgt = targetW > 0 ? calcRER(targetW) : 0;
  const baseDerTgt = rerTgt * derFactor;
  const dailyDerTgt = targetW > 0 ? Math.round(baseDerTgt * (1 + walk.bonusRate)) : 0;

  const perMealCurKcal = hasWeight ? Math.round(dailyDerCur / meals) : 0;
  const perMealCurG = hasWeight ? kcalToFoodGrams(perMealCurKcal, kcalPer100g) : 0;
  const perMealTgtKcal = targetW > 0 ? Math.round(dailyDerTgt / meals) : 0;
  const perMealTgtG = targetW > 0 ? kcalToFoodGrams(perMealTgtKcal, kcalPer100g) : 0;

  const snackLimitKcal = dailyDerCur > 0 ? Math.round(dailyDerCur * 0.1) : 0;
  const isSnackOver10Pct = dailyDerCur > 0 && snack.totalKcal > (dailyDerCur * 0.1);
  const remainingDailyKcal = hasWeight ? Math.max(0, dailyDerCur - snack.totalKcal) : 0;
  const remainingPerMealKcal = hasWeight ? Math.round(remainingDailyKcal / meals) : 0;
  const remainingPerMealG = hasWeight ? kcalToFoodGrams(remainingPerMealKcal, kcalPer100g) : 0;

  return {
    hasWeight, currentW, targetW, meals, kcalPer100g,
    isLossMode, derFactor, walk, snack,
    walkBonusKcal, walkBonusPct,
    dailyDerCur, dailyDerTgt,
    perMealCurKcal, perMealCurG, perMealTgtKcal, perMealTgtG,
    snackLimitKcal, isSnackOver10Pct,
    remainingDailyKcal, remainingPerMealKcal, remainingPerMealG
  };
}

function syncMealCountChips() {
  const v = Math.round(Number(document.getElementById("mealCardMealsPerDay")?.value) || 0);
  document.querySelectorAll("#mealCountChips .select-chip").forEach((btn, idx) => {
    btn.classList.toggle("active", idx + 1 === v);
  });
}

function pickMealCount(n) {
  const input = document.getElementById("mealCardMealsPerDay");
  if (input) input.value = n;
  syncMealCountChips();
}

function toggleMealConfigEdit(forceOpen) {
  mealConfigEditing = (typeof forceOpen === "boolean") ? forceOpen : !mealConfigEditing;
  const editor = document.getElementById("mealInlineEditor");
  const btn = document.getElementById("mealEditToggleBtn");
  if (editor) editor.style.display = mealConfigEditing ? "block" : "none";
  if (btn) btn.textContent = mealConfigEditing ? "닫기" : "수정";
  if (mealConfigEditing) {
    const mInput = document.getElementById("mealCardMealsPerDay");
    const kInput = document.getElementById("mealCardFoodKcal");
    if (mInput) mInput.value = state.mealsPerDay || DEFAULT_MEALS_PER_DAY;
    if (kInput) kInput.value = state.foodKcalPer100g || DEFAULT_FOOD_KCAL_100G;
    syncMealCountChips();
  }
}

function saveMealConfigFromCard() {
  const meals = Math.round(Number(document.getElementById("mealCardMealsPerDay")?.value));
  const kcal = Math.round(Number(document.getElementById("mealCardFoodKcal")?.value));
  if (isNaN(meals) || meals < 1 || meals > 6) return toast("1일 급여 횟수는 1~6회 사이로 입력해 주세요.");
  if (isNaN(kcal) || kcal < 50 || kcal > 800) return toast("사료 칼로리는 50~800 kcal/100g 사이로 입력해 주세요.");
  state.mealsPerDay = meals;
  state.foodKcalPer100g = kcal;
  state.settingsUpdatedAt = Date.now();
  saveSettingsBackup(state);
  addEventLog("사료 설정", `사료 ${kcal}kcal/100g · 1일 ${meals}회 급여로 변경`);
  toggleMealConfigEdit(false);
  saveState();
  renderAll();
  toast(`사료 ${kcal}kcal/100g · 하루 ${meals}회 저장 완료!`);
}

function renderMealGuideCard() {
  const body = document.getElementById("mealGuideBody");
  if (!body) return;
  const m = computeBaeraMealMetrics();

  const modeBadge = document.getElementById("mealModeBadge");
  if (modeBadge) {
    modeBadge.className = `badge ${m.isLossMode ? "badge-orange" : "badge-green"}`;
    modeBadge.textContent = m.isLossMode ? "감량 모드 (×1.1)" : "유지 모드 (×1.6)";
  }

  const cfgText = document.getElementById("mealConfigText");
  if (cfgText) {
    cfgText.textContent = `사료 ${m.kcalPer100g} kcal/100g · 1일 ${m.meals}회 급여`;
  }

  const walkDetail = m.walk.source === "walk"
    ? `오늘 ${m.walk.totalMin}분 · 약 ${m.walk.totalSteps.toLocaleString()}보`
    : m.walk.source === "outing"
      ? "배라 동반 외출 일정"
      : "오늘 산책 기록 없음";

  const walkPillHtml = `
    <div class="meal-walk-pill ${m.walkBonusPct > 0 ? "" : "muted"}">
      <span>🐾 산책 보정 +${m.walkBonusKcal} kcal (+${m.walkBonusPct}%)</span>
      <span style="font-weight:600; opacity:0.88;">${walkDetail}</span>
    </div>`;

  const currentBoxHtml = m.hasWeight
    ? `<div class="meal-metric-box current">
        <div class="meal-metric-label">현재 체중 기준 1끼</div>
        <div class="meal-metric-val">${m.perMealCurKcal} kcal / ${m.perMealCurG} g</div>
        <div class="meal-metric-sub">${m.currentW.toFixed(2)}kg · 1일 ${m.dailyDerCur} kcal</div>
      </div>`
    : `<div class="meal-metric-box current">
        <div class="meal-metric-label">현재 체중 기준 1끼</div>
        <div class="meal-metric-val" style="font-size:13.5px;">체중 미기록</div>
        <div class="meal-metric-sub">몸무게를 기록하면 자동 계산돼요</div>
      </div>`;

  const targetBoxHtml = m.targetW > 0
    ? `<div class="meal-metric-box target">
        <div class="meal-metric-label">목표 체중 기준 1끼</div>
        <div class="meal-metric-val">${m.perMealTgtKcal} kcal / ${m.perMealTgtG} g</div>
        <div class="meal-metric-sub">목표 ${formatKg(m.targetW)}kg · 1일 ${m.dailyDerTgt} kcal</div>
      </div>`
    : `<div class="meal-metric-box target">
        <div class="meal-metric-label">목표 체중 기준 1끼</div>
        <div class="meal-metric-val" style="font-size:13.5px;">목표 미설정</div>
        <div class="meal-metric-sub">상단 목표 체중을 설정해 주세요</div>
      </div>`;

  const remainingHtml = m.hasWeight
    ? `<div class="meal-remaining-box">
        <div class="meal-remaining-head">
          <span class="meal-remaining-title">🍽️ 오늘 남은 1끼 권장량</span>
          <span class="meal-remaining-val">${m.remainingPerMealKcal} kcal / ${m.remainingPerMealG} g</span>
        </div>
        <div class="list-sub" style="color:var(--on-primary-container);">
          일일 권장 ${m.dailyDerCur} kcal − 오늘 간식 ${m.snack.totalKcal} kcal = 남은 ${m.remainingDailyKcal} kcal (÷ ${m.meals}끼)
        </div>
      </div>`
    : "";

  const warnHtml = m.isSnackOver10Pct
    ? `<div class="meal-snack-warn" id="mealSnackWarnBanner">
        <div class="meal-snack-warn-head">
          <span class="badge badge-red">⚠️ 간식 10% 초과</span>
          <span>간식 10% 초과 — 오늘은 간식을 그만 주세요</span>
        </div>
        <div class="meal-snack-warn-sub">오늘 간식 ${m.snack.totalKcal} kcal / 일일 10% 한도 ${m.snackLimitKcal} kcal</div>
      </div>`
    : "";

  body.innerHTML = walkPillHtml + `<div class="meal-compare-grid">${currentBoxHtml}${targetBoxHtml}</div>` + remainingHtml + warnHtml;
}

function onAddSnackClick() {
  const m = computeBaeraMealMetrics();
  if (m.isSnackOver10Pct) {
    const descEl = document.getElementById("snackOverLimitDesc");
    const metaEl = document.getElementById("snackOverLimitMeta");
    if (descEl) {
      descEl.textContent = "오늘 간식 섭취량이 일일 권장 칼로리의 10%를 초과했어요. 오늘은 간식을 그만 주는 것을 권장해요.";
    }
    if (metaEl) {
      metaEl.innerHTML = `
        <div class="summary-box"><div class="label">오늘 간식 합계</div><div class="val" style="color:var(--red);">${m.snack.totalKcal} kcal</div></div>
        <div class="summary-box"><div class="label">10% 권장 한도</div><div class="val">${m.snackLimitKcal} kcal</div></div>`;
    }
    openModal("snackOverLimitModal");
    return;
  }
  openSnackModal();
}

function confirmProceedSnackModal() {
  closeModal("snackOverLimitModal");
  openSnackModal();
}

function renderFavSnackQuickButtons(selectedName = "") {
  const box = document.getElementById("favSnackQuickButtons");
  if (!box) return;
  const list = state.favoriteSnacks || [];
  const kcalMap = state.snackKcalMap || {};
  box.innerHTML = list.length
    ? list.map(name => {
        const k = kcalMap[name];
        const label = k !== undefined ? `${name} (${k}kcal)` : name;
        return `<button type="button" class="select-chip ${selectedName === name ? "active" : ""}" onclick="pickFavSnack('${esc(name).replace(/'/g, "\\'")}')">${esc(label)}</button>`;
      }).join("")
    : `<span class="list-sub">⚙️ 설정에서 자주 주는 간식을 추가해 보세요.</span>`;
}
function pickFavSnack(name) {
  const nameEl = document.getElementById("snackName");
  const kcalEl = document.getElementById("snackUnitKcal");
  if (nameEl) nameEl.value = name;
  if (kcalEl) {
    const saved = state.snackKcalMap && state.snackKcalMap[name];
    kcalEl.value = saved !== undefined ? saved : "";
  }
  renderFavSnackQuickButtons(name);
}
function onSnackNameInput() {
  const name = (document.getElementById("snackName")?.value || "").trim();
  const kcalEl = document.getElementById("snackUnitKcal");
  if (kcalEl && state.snackKcalMap && state.snackKcalMap[name] !== undefined) {
    kcalEl.value = state.snackKcalMap[name];
  }
}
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
  const kcalEl = document.getElementById("snackUnitKcal");
  if (editId) {
    const s = state.snacks.find(x => x.id === editId);
    document.getElementById("snackModalTitle").textContent = "🦴 간식 기록 수정";
    document.getElementById("snackName").value = s ? s.name : "";
    document.getElementById("snackCount").value = s && s.count ? s.count : 1;
    document.getElementById("snackMemo").value = s ? (s.memo || "") : "";
    if (kcalEl) {
      const uk = s ? getSnackUnitKcal(s) : 0;
      kcalEl.value = (s && (s.unitKcal !== undefined || (state.snackKcalMap && state.snackKcalMap[s.name] !== undefined))) ? uk : "";
    }
    renderFavSnackQuickButtons(s ? s.name : "");
    pickSnackReason(s ? (s.memo || "") : "");
  } else {
    document.getElementById("snackModalTitle").textContent = "🦴 배라 간식 기록";
    document.getElementById("snackName").value = "";
    document.getElementById("snackCount").value = 1;
    document.getElementById("snackMemo").value = "";
    if (kcalEl) kcalEl.value = "";
    renderFavSnackQuickButtons("");
    document.querySelectorAll("#snackReasonButtons .select-chip").forEach(btn => btn.classList.remove("active"));
  }
  syncSnackCountChips();
  openModal("snackModal");
}
function saveSnack() {
  const name = (document.getElementById("snackName")?.value || "").trim();
  if (!name) return toast("간식 이름을 선택하거나 입력해 주세요.");
  const count = Math.max(1, Math.floor(Number(document.getElementById("snackCount")?.value) || 1));
  const editId = document.getElementById("snackEditId")?.value || "";
  const memo = (document.getElementById("snackMemo")?.value || "").trim();
  const rawKcal = (document.getElementById("snackUnitKcal")?.value || "").trim();
  let unitKcal = null;
  if (rawKcal !== "") {
    const parsedK = Math.round(Number(rawKcal));
    if (isNaN(parsedK) || parsedK < 0 || parsedK > 2000) return toast("올바른 칼로리(0~2000 kcal)를 입력해 주세요.");
    unitKcal = parsedK;
    if (!state.snackKcalMap || typeof state.snackKcalMap !== "object") state.snackKcalMap = {};
    state.snackKcalMap[name] = unitKcal;
    state.settingsUpdatedAt = Date.now();
    saveSettingsBackup(state);
  } else if (state.snackKcalMap && state.snackKcalMap[name] !== undefined) {
    unitKcal = Number(state.snackKcalMap[name]) || 0;
  }

  const totalKcal = unitKcal !== null ? Math.round(unitKcal * count) : 0;
  if (editId) {
    const idx = state.snacks.findIndex(x => x.id === editId);
    if (idx >= 0) {
      const prev = state.snacks[idx];
      state.snacks[idx] = {
        ...prev,
        date: getSnackDate(prev) || todayStr(),
        name, count, memo,
        ...(unitKcal !== null ? { unitKcal, totalKcal } : {}),
        updatedAt: Date.now()
      };
    }
  } else {
    state.snacks.unshift({
      id: makeId(),
      date: todayStr(),
      name, count, memo,
      ...(unitKcal !== null ? { unitKcal, totalKcal } : {}),
      who: currentUser || "가족",
      time: nowTimeStr(),
      updatedAt: Date.now()
    });
    addEventLog("간식 급여", `${name} ${count}개${totalKcal > 0 ? ` (${totalKcal}kcal)` : ""}${memo ? " · " + memo : ""}`);
  }
  saveState(); closeModal("snackModal"); renderAll();
  toast(`${name} ${count}개${totalKcal > 0 ? ` (${totalKcal}kcal)` : ""} 기록 완료!`);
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
const MAX_SCH_QUICK_CHIPS = 5;
const DEFAULT_SCH_STARTS = ["09:00", "10:00", "13:00", "14:00", "18:00"];
const DEFAULT_SCH_ENDS = ["12:00", "17:00", "18:00", "20:00", "22:00"];
const DEFAULT_SCH_MEMOS = ["출근", "학교", "병원", "약속", "장보기"];
let schAllDay = false;
let schPrevStart = "14:00";
let schPrevEnd = "18:00";

function isAllDaySchedule(s) {
  return !!(s && (s.allDay || (s.start === "00:00" && s.end === "23:59")));
}

function recordUserFavoriteTime(user, start, end, memo, allDay, targetState = state) {
  if (!user) return;
  if (!targetState.favoriteTimes || typeof targetState.favoriteTimes !== "object") targetState.favoriteTimes = {};
  if (!targetState.favoriteTimes[user]) targetState.favoriteTimes[user] = { starts: {}, ends: {}, memos: {}, updatedAt: 0 };
  const bucket = targetState.favoriteTimes[user];
  const now = Date.now();
  const bump = (map, val) => {
    const key = String(val || "").trim();
    if (!key) return;
    const prev = map[key] || { c: 0, t: 0 };
    map[key] = { c: (Number(prev.c) || 0) + 1, t: now };
  };
  if (!allDay) {
    if (start && start !== "00:00") bump(bucket.starts, start);
    if (end && end !== "23:59") bump(bucket.ends, end);
  }
  if (memo) bump(bucket.memos, memo);
  bucket.updatedAt = now;
  if (targetState === state) saveFavTimesBackup(targetState.favoriteTimes);
}

function getFrequentScheduleValuesForUser(user, field, fallbacks, maxCount = MAX_SCH_QUICK_CHIPS, excludeVals = []) {
  const exclude = new Set(excludeVals);
  const stats = new Map();
  const mapKey = field === "start" ? "starts" : field === "end" ? "ends" : "memos";
  const savedBucket = state.favoriteTimes && state.favoriteTimes[user] && state.favoriteTimes[user][mapKey];

  if (savedBucket && typeof savedBucket === "object") {
    Object.entries(savedBucket).forEach(([val, info]) => {
      if (!val || exclude.has(val)) return;
      stats.set(val, { count: Number(info.c) || 1, lastTs: Number(info.t) || 0 });
    });
  }

  // 기존 일정 중 현재 사용자의 일정 기록도 중복 합산 없이 반영 (이전 기록 호환)
  const schStats = new Map();
  (state.schedules || []).forEach(s => {
    if (!s || s.who !== user) return;
    const val = String(s[field] || "").trim();
    if (!val || exclude.has(val)) return;
    const prev = schStats.get(val) || { count: 0, lastTs: 0 };
    schStats.set(val, { count: prev.count + 1, lastTs: Math.max(prev.lastTs, Number(s.updatedAt) || 0) });
  });
  schStats.forEach((info, val) => {
    const prev = stats.get(val) || { count: 0, lastTs: 0 };
    stats.set(val, { count: Math.max(prev.count, info.count), lastTs: Math.max(prev.lastTs, info.lastTs) });
  });

  const sorted = Array.from(stats.entries())
    .sort((a, b) => b[1].count - a[1].count || b[1].lastTs - a[1].lastTs)
    .map(([v]) => v);
  const result = sorted.slice(0, maxCount);
  (fallbacks || []).forEach(v => {
    if (result.length < maxCount && !result.includes(v) && !exclude.has(v)) result.push(v);
  });
  return result;
}

function getCurrentMemberStatus() {
  const d = todayStr(), hhmm = nowTimeStr();
  const result = {};
  MEMBERS.forEach(m => {
    const active = state.schedules.find(s => s.date === d && s.who === m && (isAllDaySchedule(s) || (s.start <= hhmm && hhmm <= s.end)));
    result[m] = active ? { out: true, returnTime: active.end, type: active.type, allDay: isAllDaySchedule(active) } : { out: false };
  });
  return result;
}
function calcAloneOverlap(dateStr) {
  const outByMember = {};
  MEMBERS.forEach(m => { outByMember[m] = []; });
  state.schedules.forEach(s => {
    if (s.date !== dateStr || s.type === "withBaera") return;
    const allDay = isAllDaySchedule(s);
    const st = allDay ? 0 : toMin(s.start);
    const en = allDay ? 1440 : toMin(s.end);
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
function triggerSwipeAnim(el, dir) {
  if (!el || !dir) return;
  el.classList.remove("cal-swipe-left", "cal-swipe-right");
  void el.offsetWidth;
  el.classList.add(dir === "left" ? "cal-swipe-left" : "cal-swipe-right");
}
function changeWeek(delta, swipeDir = "") {
  weekOffset += delta;
  renderWeeklyFamilySchedule();
  if (swipeDir) triggerSwipeAnim(document.getElementById("weeklyScheduleAndAlone"), swipeDir);
}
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
    const chipsHtml = dayItems.map(s => `
      <div class="ws-chip ${esc(s.type)}">
        <span class="ws-chip-emoji">${esc(getMemberIcon(s.who))}</span>
        <span class="ws-chip-text">${esc(s.memo ? s.memo : s.who)}</span>
      </div>`).join("");
    html += `<div class="week-strip-col ${isToday ? "today" : ""} ${isWarn ? "warn" : ""}" onclick="openDayDetailModal('${ds}')">
      <span class="ws-dow">${dows[i]}</span>
      <span class="ws-date">${d.getDate()}</span>
      <div class="ws-chips">${chipsHtml}</div>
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
        <div><div><strong>${esc(getSchIcon(s))} ${esc(s.who)}</strong> <span class="list-sub">${isAllDaySchedule(s) ? "종일" : `${esc(s.start)} ~ ${esc(s.end)}`}</span></div>
        <div class="list-sub">사유: ${esc(s.memo || "내용 없음")}</div></div>
        <div class="item-actions">
          <button class="mini-btn" onclick="closeModal('dayDetailModal'); openScheduleModal('${esc(s.date)}','${esc(s.id)}')">수정</button>
          <button class="mini-btn del" onclick="deleteSchedule('${esc(s.id)}', this)">삭제</button>
        </div></div>`).join("")
    : `<div class="list-sub" style="padding:12px 0; text-align:center;">등록된 일정이 없습니다.</div>`;
}
function changeCalMonth(delta, swipeDir = "") {
  calView = new Date(calView.getFullYear(), calView.getMonth() + delta, 1);
  renderCalendar();
  if (swipeDir) triggerSwipeAnim(document.getElementById("monthGrid"), swipeDir);
}
function resetCalMonthToday() {
  const now = new Date();
  if (isSameYearMonth(calView, now)) return;
  calView = new Date(now.getFullYear(), now.getMonth(), 1);
  renderCalendar();
}
function getSchIcon(s) { return s.type === "withBaera" ? "🐶" : s.type === "personal" ? "✈️" : getMemberIcon(s.who); }
function renderCalendar() {
  const year = calView.getFullYear(), month = calView.getMonth();
  const titleEl = document.getElementById("calMonthTitle");
  if (titleEl) titleEl.textContent = `${year}년 ${month + 1}월`;

  const thisMonthBtn = document.getElementById("calThisMonthBtn");
  if (thisMonthBtn) {
    const isCur = isSameYearMonth(calView, new Date());
    thisMonthBtn.disabled = isCur;
    thisMonthBtn.classList.toggle("is-current", isCur);
  }

  const legendEl = document.getElementById("calLegend");
  if (legendEl) {
    const memberLegend = MEMBERS.map(m => `${esc(getMemberIcon(m))}${m}`).join(" ");
    legendEl.innerHTML = `아이콘: ${memberLegend} (루틴) · 🐶배라 동반 · ✈️개인 외출`;
  }

  const dows = ["일", "월", "화", "수", "목", "금", "토"];
  const firstDay = new Date(year, month, 1).getDay(), lastDate = new Date(year, month + 1, 0).getDate();
  let html = dows.map(d => `<div class="cal-dow">${d}</div>`).join("");
  for (let i = 0; i < firstDay; i++) html += `<div class="cal-day empty"></div>`;
  for (let d = 1; d <= lastDate; d++) {
    const ds = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const items = state.schedules.filter(s => s.date === ds);
    html += `<div class="cal-day ${ds === todayStr() ? "today" : ""}" onclick="openDayDetailModal('${ds}')">
      <span class="cal-num">${d}</span>
      <span class="cal-icons">${items.slice(0, 3).map(s => esc(getSchIcon(s))).join("")}</span>
      ${items.length ? `<span class="cal-count">${items.length}건</span>` : `<span></span>`}
    </div>`;
  }
  const gridEl = document.getElementById("monthGrid");
  if (gridEl) gridEl.innerHTML = html;
}

function attachHorizontalSwipe(el, onSwipeLeft, onSwipeRight) {
  if (!el || el._hSwipeBound) return;
  el._hSwipeBound = true;

  let startX = 0, startY = 0, startTs = 0;
  let tracking = false, lockAxis = null;

  el.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) { tracking = false; return; }
    if (document.querySelector(".modal-backdrop.open")) { tracking = false; return; }
    const t = e.touches[0];
    startX = t.clientX;
    startY = t.clientY;
    startTs = Date.now();
    lockAxis = null;
    tracking = true;
  }, { passive: true });

  el.addEventListener("touchmove", (e) => {
    if (!tracking || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;

    if (!lockAxis && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      lockAxis = Math.abs(dx) > Math.abs(dy) * 1.25 ? "x" : "y";
    }
    if (lockAxis === "x") {
      if (e.cancelable) e.preventDefault();
    }
  }, { passive: false });

  el.addEventListener("touchend", (e) => {
    if (!tracking || !e.changedTouches || !e.changedTouches.length) return;
    const axis = lockAxis;
    tracking = false;
    lockAxis = null;
    if (axis !== "x") return;

    const t = e.changedTouches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    const dt = Date.now() - startTs;
    if (dt > 700 || Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy) * 1.3) return;

    if (dx < 0) onSwipeLeft();
    else onSwipeRight();
  }, { passive: true });

  el.addEventListener("touchcancel", () => { tracking = false; lockAxis = null; }, { passive: true });
}

function bindCalendarSwipe() {
  attachHorizontalSwipe(
    document.getElementById("weeklyCalendarCard"),
    () => changeWeek(1, "left"),
    () => changeWeek(-1, "right")
  );
  attachHorizontalSwipe(
    document.getElementById("monthlyCalendarCard"),
    () => changeCalMonth(1, "left"),
    () => changeCalMonth(-1, "right")
  );
}
function setScheduleAllDay(flag) {
  schAllDay = !!flag;
  const startEl = document.getElementById("schStart");
  const endEl = document.getElementById("schEnd");
  const btn = document.getElementById("schAllDayBtn");
  if (schAllDay) {
    if (startEl.value && startEl.value !== "00:00") schPrevStart = startEl.value;
    if (endEl.value && endEl.value !== "23:59") schPrevEnd = endEl.value;
    startEl.value = "00:00";
    endEl.value = "23:59";
  } else {
    startEl.value = schPrevStart || "14:00";
    endEl.value = schPrevEnd || "18:00";
  }
  startEl.disabled = schAllDay;
  endEl.disabled = schAllDay;
  if (btn) btn.classList.toggle("active", schAllDay);
  syncScheduleQuickChips();
}

function toggleScheduleAllDay() {
  setScheduleAllDay(!schAllDay);
}

function onScheduleTimeInput() {
  if (schAllDay) {
    schAllDay = false;
    document.getElementById("schStart").disabled = false;
    document.getElementById("schEnd").disabled = false;
    const btn = document.getElementById("schAllDayBtn");
    if (btn) btn.classList.remove("active");
  }
  syncScheduleQuickChips();
}

function pickScheduleStart(val) {
  schPrevStart = val;
  if (schAllDay) setScheduleAllDay(false);
  document.getElementById("schStart").value = val;
  syncScheduleQuickChips();
}

function pickScheduleEnd(val) {
  schPrevEnd = val;
  if (schAllDay) setScheduleAllDay(false);
  document.getElementById("schEnd").value = val;
  syncScheduleQuickChips();
}

function pickScheduleMemo(val) {
  document.getElementById("schMemo").value = val;
  syncScheduleQuickChips();
}

function renderScheduleQuickChips() {
  const user = currentUser || "찬희";
  const starts = getFrequentScheduleValuesForUser(user, "start", DEFAULT_SCH_STARTS, MAX_SCH_QUICK_CHIPS, ["00:00"]);
  const ends = getFrequentScheduleValuesForUser(user, "end", DEFAULT_SCH_ENDS, MAX_SCH_QUICK_CHIPS, ["23:59"]);
  const memos = getFrequentScheduleValuesForUser(user, "memo", DEFAULT_SCH_MEMOS, MAX_SCH_QUICK_CHIPS);

  const startBox = document.getElementById("schStartChips");
  const endBox = document.getElementById("schEndChips");
  const memoBox = document.getElementById("schMemoChips");

  if (startBox) {
    startBox.innerHTML = starts.map(v => `<button type="button" class="select-chip" data-val="${esc(v)}">${esc(v)}</button>`).join("");
    startBox.querySelectorAll(".select-chip").forEach(btn => btn.addEventListener("click", () => pickScheduleStart(btn.dataset.val)));
  }
  if (endBox) {
    endBox.innerHTML = ends.map(v => `<button type="button" class="select-chip" data-val="${esc(v)}">${esc(v)}</button>`).join("");
    endBox.querySelectorAll(".select-chip").forEach(btn => btn.addEventListener("click", () => pickScheduleEnd(btn.dataset.val)));
  }
  if (memoBox) {
    memoBox.innerHTML = memos.map(v => `<button type="button" class="select-chip" data-val="${esc(v)}">${esc(v)}</button>`).join("");
    memoBox.querySelectorAll(".select-chip").forEach(btn => btn.addEventListener("click", () => pickScheduleMemo(btn.dataset.val)));
  }
  syncScheduleQuickChips();
}

function syncScheduleQuickChips() {
  const sv = document.getElementById("schStart").value;
  const ev = document.getElementById("schEnd").value;
  const mv = document.getElementById("schMemo").value.trim();
  document.querySelectorAll("#schStartChips .select-chip").forEach(b => b.classList.toggle("active", !schAllDay && b.dataset.val === sv));
  document.querySelectorAll("#schEndChips .select-chip").forEach(b => b.classList.toggle("active", !schAllDay && b.dataset.val === ev));
  document.querySelectorAll("#schMemoChips .select-chip").forEach(b => b.classList.toggle("active", b.dataset.val === mv));
}

function openScheduleModal(ds, editId = "") {
  document.getElementById("schEditId").value = editId;
  document.getElementById("schDate").value = ds;
  const dateLabelEl = document.getElementById("schDateLabel");
  if (dateLabelEl) dateLabelEl.textContent = `📅 ${dayLabel(ds)} (${ds})`;
  schPrevStart = "14:00";
  schPrevEnd = "18:00";
  if (editId) {
    const s = state.schedules.find(x => x.id === editId);
    const allDay = isAllDaySchedule(s);
    document.getElementById("scheduleModalTitle").textContent = `${ds} 일정 수정`;
    if (!allDay && s) {
      schPrevStart = s.start || "14:00";
      schPrevEnd = s.end || "18:00";
    }
    document.getElementById("schStart").value = s ? s.start : "14:00";
    document.getElementById("schEnd").value = s ? s.end : "18:00";
    document.getElementById("schMemo").value = s ? (s.memo || "") : "";
    selectScheduleType(s ? s.type : "routine");
    setScheduleAllDay(allDay);
  } else {
    document.getElementById("scheduleModalTitle").textContent = `${ds} 일정 추가`;
    document.getElementById("schStart").value = "14:00";
    document.getElementById("schEnd").value = "18:00";
    document.getElementById("schMemo").value = "";
    selectScheduleType("routine");
    setScheduleAllDay(false);
  }
  renderScheduleQuickChips();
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
async function saveSchedule() {
  const editId = document.getElementById("schEditId").value, user = currentUser || "찬희";
  const ds = document.getElementById("schDate").value, type = document.getElementById("schType").value;
  if (!ds) return toast("날짜를 선택해 주세요.");
  const allDay = schAllDay;
  const start = allDay ? "00:00" : document.getElementById("schStart").value;
  const end = allDay ? "23:59" : document.getElementById("schEnd").value;
  if (!start || !end) return toast("시작 및 종료 시간을 입력해 주세요.");
  if (!allDay && start >= end) return toast("종료 시간은 시작 시간보다 늦어야 합니다.");
  const memo = document.getElementById("schMemo").value.trim();

  const existing = editId ? state.schedules.find(x => x.id === editId) : null;
  const affectsPoints = type === "personal" || type === "withBaera" || !!(existing && existing.pointDelta);

  if (affectsPoints) {
    const submitBtn = document.getElementById("scheduleSubmitBtn");
    await commitPointMutation({
      btnEl: submitBtn,
      busyLabel: "⏳ 저장 중...",
      mutate: (draft) => {
        const bonus = (draft.rules || DEFAULT_RULES).withBaeraBonus;
        if (editId) {
          const idx = draft.schedules.findIndex(x => x.id === editId);
          if (idx < 0) return { abort: "수정할 일정을 찾지 못했어요." };
          const old = draft.schedules[idx];
          if (!draft.points[old.who]) draft.points[old.who] = { earned: 0, spent: 0 };
          if (old.pointDelta) {
            if (old.pointDelta > 0) draft.points[old.who].earned = Math.max(0, draft.points[old.who].earned - old.pointDelta);
            else draft.points[old.who].spent = Math.max(0, draft.points[old.who].spent + old.pointDelta);
          }
          let newDelta = 0;
          if (type === "personal") {
            const cost = calcPersonalCost(ds);
            if (getBalance(old.who, draft) < cost) return { abort: "보유 점수가 부족해요!" };
            draft.points[old.who].spent += cost;
            newDelta = -cost;
          } else if (type === "withBaera") {
            draft.points[old.who].earned += bonus;
            newDelta = bonus;
          }
          const deltaDiff = newDelta - (Number(old.pointDelta) || 0);
          if (deltaDiff !== 0) addPointLog(old.who, deltaDiff, `일정 수정 (${ds})`, draft);
          draft.schedules[idx] = { ...old, date: ds, type, start, end, allDay, memo, pointDelta: newDelta, updatedAt: Date.now() };
          recordUserFavoriteTime(old.who || user, start, end, memo, allDay, draft);
        } else {
          if (!draft.points[user]) draft.points[user] = { earned: 0, spent: 0 };
          let pointDelta = 0;
          if (type === "personal") {
            const cost = calcPersonalCost(ds);
            if (getBalance(user, draft) < cost) return { abort: "보유 점수가 부족해요!" };
            draft.points[user].spent += cost;
            pointDelta = -cost;
            addPointLog(user, -cost, `개인 외출 (${ds})`, draft);
          } else if (type === "withBaera") {
            draft.points[user].earned += bonus;
            pointDelta = bonus;
            addPointLog(user, bonus, `배라 동반 외출 (${ds})`, draft);
          }
          draft.schedules.push({ id: makeId(), date: ds, who: user, type, start, end, allDay, memo, pointDelta, updatedAt: Date.now() });
          recordUserFavoriteTime(user, start, end, memo, allDay, draft);
          addEventLog("일정 등록", `${ds} ${allDay ? "종일" : `${start}~${end}`} ${memo || type}`, draft);
        }
      },
      onSuccess: () => {
        closeModal("scheduleModal");
        toast("일정이 저장되었습니다!");
      }
    });
    return;
  }

  // 점수 변동이 없는 루틴 일정
  if (editId) {
    const idx = state.schedules.findIndex(x => x.id === editId);
    if (idx >= 0) {
      const old = state.schedules[idx];
      state.schedules[idx] = { ...old, date: ds, type, start, end, allDay, memo, pointDelta: 0, updatedAt: Date.now() };
      recordUserFavoriteTime(old.who || user, start, end, memo, allDay);
    }
  } else {
    state.schedules.push({ id: makeId(), date: ds, who: user, type, start, end, allDay, memo, pointDelta: 0, updatedAt: Date.now() });
    recordUserFavoriteTime(user, start, end, memo, allDay);
    addEventLog("일정 등록", `${ds} ${allDay ? "종일" : `${start}~${end}`} ${memo || type}`);
  }
  saveState(); closeModal("scheduleModal"); renderAll();
  toast("일정이 저장되었습니다!");
}
async function deleteSchedule(id, triggerBtn = null) {
  const s = state.schedules.find(x => x.id === id);
  if (!s || !confirm("이 일정을 삭제하고 관련 점수를 되돌릴까요?")) return;

  if (s.pointDelta) {
    await commitPointMutation({
      btnEl: triggerBtn,
      busyLabel: "⏳...",
      mutate: (draft) => {
        const target = draft.schedules.find(x => x.id === id);
        if (!target) return { abort: "이미 삭제된 일정입니다." };
        if (target.pointDelta) {
          if (!draft.points[target.who]) draft.points[target.who] = { earned: 0, spent: 0 };
          if (target.pointDelta > 0) draft.points[target.who].earned = Math.max(0, draft.points[target.who].earned - target.pointDelta);
          else draft.points[target.who].spent = Math.max(0, draft.points[target.who].spent + target.pointDelta);
          addPointLog(target.who, -target.pointDelta, `일정 삭제 환원 (${target.date})`, draft);
        }
        draft.schedules = draft.schedules.filter(x => x.id !== id);
        draft.deletedIds.push(id);
      },
      onSuccess: () => {
        if (document.getElementById("dayDetailModal")?.classList.contains("open")) renderDayDetailModal();
        toast("일정이 삭제되고 점수가 반영되었어요.");
      }
    });
    return;
  }

  state.schedules = state.schedules.filter(x => x.id !== id);
  state.deletedIds.push(id);
  saveState(); renderAll();
  if (document.getElementById("dayDetailModal")?.classList.contains("open")) renderDayDetailModal();
}


/* ==========================================================================
   [11. 산책 GPS 측정 · 반환점 추적 · 통합 통계/기록]
   ========================================================================== */
let walkFilterMode = "all";

function calcWalkStreak() {
  const dateSet = new Set(state.walks.map(w => w.date));
  let streak = 0;
  const cur = new Date();
  if (!dateSet.has(formatLocalDate(cur))) cur.setDate(cur.getDate() - 1);
  while (dateSet.has(formatLocalDate(cur))) { streak++; cur.setDate(cur.getDate() - 1); }
  return streak;
}

function formatDist(meters) {
  const m = Math.round(Number(meters) || 0);
  return m >= 1000 ? `${(m / 1000).toFixed(2)}km` : `${m}m`;
}

function formatTurnaroundHtml(turnaround) {
  if (!turnaround) return "";
  const label = esc(turnaround.address || (turnaround.lat != null ? `${Number(turnaround.lat).toFixed(4)}, ${Number(turnaround.lon).toFixed(4)}` : "기록됨"));
  const distText = turnaround.distM > 0 ? ` (출발점 기준 ${formatDist(turnaround.distM)})` : "";
  const inner = turnaround.lat != null && turnaround.lon != null
    ? `<a class="turnaround-link" href="https://maps.google.com/?q=${encodeURIComponent(`${turnaround.lat},${turnaround.lon}`)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">${label}</a>`
    : `<span>${label}</span>`;
  return `<div class="turnaround-row"><span>🚩 반환점:</span>${inner}<span>${distText}</span></div>`;
}

function setWalkFilter(mode) {
  walkFilterMode = (mode === "7d" || mode === "month") ? mode : "all";
  document.getElementById("walkFilterAll")?.classList.toggle("active", walkFilterMode === "all");
  document.getElementById("walkFilter7d")?.classList.toggle("active", walkFilterMode === "7d");
  document.getElementById("walkFilterMonth")?.classList.toggle("active", walkFilterMode === "month");
  renderWalkStatsAndHistory();
}

function renderWalkStatsAndHistory() {
  const streak = calcWalkStreak();
  const wsDate = new Date(); wsDate.setDate(wsDate.getDate() - 6);
  const weekStartStr = formatLocalDate(wsDate);
  const monthPrefix = todayStr().slice(0, 7);

  const weekWalks = state.walks.filter(w => w.date >= weekStartStr);
  const totalMin = weekWalks.reduce((a, b) => a + (Number(b.minutes) || 0), 0);
  const totalM = weekWalks.reduce((a, b) => a + (Number(b.meters) || 0), 0);

  const badgeEl = document.getElementById("walkStreakBadge");
  if (badgeEl) badgeEl.textContent = streak > 0 ? `${streak}일 연속 🔥` : "연속 0일";

  const statsRow = document.getElementById("walkStatsRow");
  if (statsRow) {
    statsRow.innerHTML = `
      <div class="summary-box"><div class="label">연속 산책</div><div class="val" style="color:var(--orange);">${streak}일</div></div>
      <div class="summary-box"><div class="label">최근 7일</div><div class="val">${weekWalks.length}회</div></div>
      <div class="summary-box"><div class="label">7일 누적</div><div class="val">${formatDist(totalM)} · ${totalMin}분</div></div>`;
  }

  const listEl = document.getElementById("walkHistory");
  if (!listEl) return;
  const filtered = state.walks.filter(w => {
    if (walkFilterMode === "7d") return (w.date || "") >= weekStartStr;
    if (walkFilterMode === "month") return (w.date || "").startsWith(monthPrefix);
    return true;
  });

  listEl.innerHTML = filtered.length
    ? filtered.map(w => `
        <div class="list-item" style="align-items:flex-start;">
          <div style="flex:1; min-width:0;">
            <div><strong>${esc(w.who)} · ${w.minutes}분 (${formatDist(w.meters)})</strong></div>
            <div class="list-sub">${esc(w.date)} · +${w.points}P</div>
            ${formatTurnaroundHtml(w.turnaround)}
          </div>
          <button class="mini-btn del" onclick="deleteWalk('${esc(w.id)}', this)">삭제</button>
        </div>`).join("")
    : `<div class="list-sub" style="padding:12px 0; text-align:center;">선택한 기간의 산책 기록이 없습니다.</div>`;
}

function renderHomeWalkSummary() {
  const box = document.getElementById("homeWalkSummary");
  if (!box) return;
  const last = state.walks[0];
  const streak = calcWalkStreak();
  if (!last) {
    box.innerHTML = `<div class="card-title"><span>🐾 최근 산책 요약</span></div><div class="list-sub">아직 산책 기록이 없습니다.</div>`;
    return;
  }
  box.innerHTML = `
    <div class="card-title">
      <span>🐾 최근 산책 · ${streak > 0 ? `${streak}일 연속 🔥` : esc(last.date)}</span>
      <span class="list-sub">${esc(last.who)}</span>
    </div>
    <div class="summary-row">
      <div class="summary-box"><div class="label">산책 시간</div><div class="val">${last.minutes}분</div></div>
      <div class="summary-box"><div class="label">이동 거리</div><div class="val">${formatDist(last.meters)}</div></div>
      <div class="summary-box"><div class="label">획득 점수</div><div class="val">+${last.points}P</div></div>
    </div>
    ${last.turnaround ? `<div style="margin-top:8px;">${formatTurnaroundHtml(last.turnaround)}</div>` : ""}`;
}

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000, toRad = x => x * Math.PI / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function reverseGeocodeShort(lat, lon, timeoutMs = 4000) {
  const fallback = `${Number(lat).toFixed(4)}, ${Number(lon).toFixed(4)}`;
  const ctrl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=ko`,
      ctrl ? { signal: ctrl.signal } : undefined
    );
    const data = await res.json();
    if (data && data.display_name) {
      return data.display_name.split(",").map(s => s.trim()).filter(Boolean).slice(0, 3).join(" ");
    }
    return fallback;
  } catch {
    return fallback;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchAddress(lat, lon) {
  state.lastAddress = await reverseGeocodeShort(lat, lon);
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
    const lat = pos.coords.latitude, lon = pos.coords.longitude;
    if (!state.activeWalk.startPos) {
      state.activeWalk.startPos = { lat, lon };
    }
    if (lastPos) {
      const seg = haversine(lastPos.lat, lastPos.lon, lat, lon);
      state.activeWalk.meters += seg;
    } else {
      fetchAddress(lat, lon);
    }
    // 출발점 기준 가장 멀리 간 곳(반환점) 실시간 갱신
    const distFromStart = haversine(state.activeWalk.startPos.lat, state.activeWalk.startPos.lon, lat, lon);
    if (!state.activeWalk.farthest || distFromStart > (Number(state.activeWalk.farthest.distM) || 0)) {
      state.activeWalk.farthest = { lat, lon, distM: Math.round(distFromStart), time: nowTimeStr() };
    }
    lastPos = { lat, lon };
    updateWalkUI();
  }, () => {}, { enableHighAccuracy: true });
}

function updateWalkUI() {
  if (!state.activeWalk) return;
  const r = state.rules || DEFAULT_RULES;
  const sec = Math.floor((Date.now() - state.activeWalk.startTs) / 1000), min = Math.floor(sec / 60), meters = Math.round(state.activeWalk.meters);
  const pts = r.walkBase + (min * r.walkPerMin) + (Math.floor(meters / 100) * r.walkPer100m);
  document.getElementById("walkTime").textContent = `${min}분 ${sec % 60}초`;
  document.getElementById("walkDist").textContent = formatDist(meters);
  document.getElementById("walkEstPts").textContent = `${pts} P`;
  const locEl = document.getElementById("walkLocInfo");
  if (locEl) {
    const farDist = state.activeWalk.farthest && state.activeWalk.farthest.distM > 0
      ? ` · 🚩 반환점 직선 ${formatDist(state.activeWalk.farthest.distM)}`
      : "";
    locEl.textContent = `📍 ${state.lastAddress || "위치 수신 중..."}${farDist}`;
  }
}

async function toggleWalk() {
  const r = state.rules || DEFAULT_RULES;
  if (!state.activeWalk) {
    state.activeWalk = { who: currentUser || "찬희", startTs: Date.now(), meters: 0, startPos: null, farthest: null };
    lastPos = null; walkTimerId = setInterval(updateWalkUI, 1000);
    requestWakeLock(); startGpsWatch();
    addEventLog("산책 시작", "배라 산책을 시작했어요!");
    saveState(); renderAll();
  } else {
    if (isPointMutating) return toast("산책 기록을 저장 중입니다...");
    const wBtn = document.getElementById("walkToggleBtn");
    if (wBtn) { wBtn.disabled = true; wBtn.textContent = "⏳ 반환점 확인 중..."; }
    clearInterval(walkTimerId); walkTimerId = null;
    if (watchId !== null && navigator.geolocation) { navigator.geolocation.clearWatch(watchId); watchId = null; }
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }

    const active = state.activeWalk;
    if (!active.endedTs) active.endedTs = Date.now();
    const min = Math.max(1, Math.floor((active.endedTs - active.startTs) / 60000));
    const meters = Math.round(active.meters);
    const pts = r.walkBase + (min * r.walkPerMin) + (Math.floor(meters / 100) * r.walkPer100m);
    const who = active.who;

    let turnaround = active.resolvedTurnaround || null;
    if (!turnaround && active.farthest && active.farthest.lat != null && active.farthest.lon != null) {
      const addr = await reverseGeocodeShort(active.farthest.lat, active.farthest.lon, 4000);
      turnaround = {
        lat: active.farthest.lat,
        lon: active.farthest.lon,
        distM: Math.round(active.farthest.distM || 0),
        time: active.farthest.time || nowTimeStr(),
        address: addr
      };
      active.resolvedTurnaround = turnaround;
    }

    await commitPointMutation({
      btnEl: wBtn,
      busyLabel: "⏳ 서버에 점수 반영 중...",
      mutate: (draft) => {
        if (!draft.points[who]) draft.points[who] = { earned: 0, spent: 0 };
        draft.walks.unshift({ id: makeId(), who, date: todayStr(), minutes: min, meters, points: pts, turnaround, updatedAt: Date.now() });
        draft.points[who].earned += pts;
        addPointLog(who, pts, `산책 완료 (${min}분, ${formatDist(meters)})`, draft);
        addEventLog("산책 완료", `${min}분, ${formatDist(meters)}${turnaround ? ` · 반환점 ${turnaround.address}` : ""} (+${pts}P)`, draft);
        draft.activeWalk = null;
      },
      onSuccess: () => {
        toast(`산책 완료! ${who}님에게 +${pts}P 적립!`);
      }
    });
  }
}

async function deleteWalk(id, triggerBtn = null) {
  const w = state.walks.find(x => x.id === id);
  if (!w || !confirm("이 산책 기록을 삭제하고 적립된 점수를 회수할까요?")) return;

  await commitPointMutation({
    btnEl: triggerBtn,
    busyLabel: "⏳...",
    mutate: (draft) => {
      const target = draft.walks.find(x => x.id === id);
      if (!target) return { abort: "이미 삭제된 산책 기록입니다." };
      if (!draft.points[target.who]) draft.points[target.who] = { earned: 0, spent: 0 };
      const pts = Number(target.points) || 0;
      draft.points[target.who].earned = Math.max(0, draft.points[target.who].earned - pts);
      if (pts > 0) addPointLog(target.who, -pts, `산책 기록 삭제 (${target.date})`, draft);
      draft.walks = draft.walks.filter(x => x.id !== id);
      draft.deletedIds.push(id);
    },
    onSuccess: () => {
      toast("산책 기록이 삭제되고 점수가 회수되었어요.");
    }
  });
}


/* ==========================================================================
   [12. 전체 화면 렌더링 (renderAll)]
   ========================================================================== */
function renderAll() {
  const r = state.rules || DEFAULT_RULES;
  syncPointDisplays();
  const mIcon = document.getElementById("menuUserIcon");
  const mName = document.getElementById("menuUserName");
  if (mIcon) mIcon.textContent = currentUser ? getMemberIcon(currentUser) : "👤";
  if (mName) mName.textContent = currentUser ? `${currentUser} (접속 중)` : "로그인이 필요해요";
  const walkRuleEl = document.getElementById("walkRuleText");
  if (walkRuleEl) walkRuleEl.textContent = `기본 ${r.walkBase}P + 1분당 ${r.walkPerMin}P + 100m당 ${r.walkPer100m}P`;
  const withBaeraSub = document.getElementById("schWithBaeraSub");
  if (withBaeraSub) withBaeraSub.textContent = `+${r.withBaeraBonus}점`;
  const personalSub = document.getElementById("schPersonalSub");
  if (personalSub) personalSub.textContent = `-${r.personalCost}점`;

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

  const targetG = (Number(state.targetGirth) > 0) ? Number(state.targetGirth) : 0;
  const gBadgeEl = document.getElementById("targetGirthBadge");
  if (gBadgeEl) gBadgeEl.textContent = targetG > 0 ? `둘레 ${targetG.toFixed(1)}cm` : "둘레 목표";
  const hasGirth = state.girth && state.girth.value > 0;
  const currentG = hasGirth ? Number(state.girth.value) : 0;
  const gValEl = document.getElementById("girthValue");
  const gDateEl = document.getElementById("girthDate");
  const gAlertEl = document.getElementById("girthAlert");
  if (gValEl) gValEl.textContent = hasGirth ? `${currentG.toFixed(1)} cm` : "- cm";
  if (gDateEl) gDateEl.textContent = hasGirth && state.girth.date ? `최근 측정일: ${state.girth.date}` : "최근 측정일: 없음";
  if (gAlertEl) {
    if (!hasGirth) {
      gAlertEl.innerHTML = "";
    } else if (targetG > 0) {
      gAlertEl.innerHTML = currentG > targetG
        ? `<div class="badge badge-red">📏 목표 배 둘레(${targetG.toFixed(1)}cm) ${(currentG - targetG).toFixed(1)}cm 초과</div>`
        : `<div class="badge badge-girth">📏 목표 배 둘레(${targetG.toFixed(1)}cm) 범위 (${+(targetG - currentG).toFixed(1)}cm 여유)</div>`;
    } else {
      const sortedG = [...(state.girthHistory || [])].sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.updatedAt || 0) - (a.updatedAt || 0));
      if (sortedG.length >= 2) {
        const diff = +(Number(sortedG[0].value) - Number(sortedG[1].value)).toFixed(1);
        gAlertEl.innerHTML = `<div class="badge ${diff > 0 ? "badge-orange" : "badge-girth"}">📏 이전 배 둘레 대비 ${diff > 0 ? "+" : ""}${diff.toFixed(1)}cm</div>`;
      } else {
        gAlertEl.innerHTML = "";
      }
    }
  }

  renderHomeWeightCard(targetW);
  renderWeightChart(targetW);
  renderGirthChart(targetG);
  setHealthChartView(healthChartView);
  renderMealGuideCard();

  document.getElementById("snackList").innerHTML = state.snacks.length
    ? state.snacks.map(s => {
        const sKcal = getSnackTotalKcal(s);
        const sDate = getSnackDate(s);
        return `<div class="list-item">
        <div><strong>${esc(s.name)} ${s.count ? `${esc(s.count)}개` : ""}${sKcal > 0 ? ` <span class="badge badge-orange" style="padding:1px 6px; font-size:10px;">${sKcal}kcal</span>` : ""}</strong>
        <div class="list-sub">${esc(s.who)} · ${sDate ? `${esc(sDate)} ` : ""}${esc(s.time)}${s.memo ? " · " + esc(s.memo) : ""}</div></div>
        <div class="item-actions">
          <button class="mini-btn" onclick="openSnackModal('${esc(s.id)}')">수정</button>
          <button class="mini-btn del" onclick="deleteSnack('${esc(s.id)}')">삭제</button>
        </div></div>`;
      }).join("")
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
  const banner = document.getElementById("homeBanner");
  const locRow = document.getElementById("homeLocRow");
  const locPill = document.getElementById("homeLocationPill");
  const locRefreshBtn = document.getElementById("homeLocRefreshBtn");
  banner.className = "status-banner";
  locRow.style.display = "flex";
  if (state.activeWalk) {
    banner.classList.add("walk");
    document.getElementById("homeBannerTitle").textContent = `지금 ${state.activeWalk.who}와 산책 중이에요!`;
    document.getElementById("homeBannerSub").textContent = `배라 아이콘을 눌러 사진을 확인하세요`;
    locPill.className = "badge badge-blue";
    locPill.textContent = `📍 배라 위치: ${state.lastAddress || "현재 위치 확인 중..."}`;
    if (locRefreshBtn) locRefreshBtn.style.display = "inline-block";
  } else if (withBaeraOut) {
    banner.classList.add("walk");
    document.getElementById("homeBannerTitle").textContent = `지금 ${withBaeraOut}와 외출 중이에요!`;
    document.getElementById("homeBannerSub").textContent = statuses[withBaeraOut].allDay ? "종일 외출" : `${statuses[withBaeraOut].returnTime} 귀가 예정`;
    locPill.className = "badge badge-blue";
    locPill.textContent = `📍 배라 위치: ${state.lastAddress || "외출 위치 확인 중..."}`;
    if (locRefreshBtn) locRefreshBtn.style.display = "inline-block";
  } else if (homeMembers.length > 0) {
    banner.classList.add("safe");
    const companionText = homeMembers.length === MEMBERS.length ? "온 가족과" : `${homeMembers.join(", ")}와`;
    document.getElementById("homeBannerTitle").textContent = `집에 ${companionText} 함께 있어요!`;
    document.getElementById("homeBannerSub").textContent = `왼쪽 배라 아이콘을 누르면 구글 포토로 이동해요`;
    locPill.className = "badge badge-green";
    locPill.textContent = `📍 배라 위치: 집`;
    if (locRefreshBtn) locRefreshBtn.style.display = "none";
  } else {
    banner.classList.add("alone");
    document.getElementById("homeBannerTitle").textContent = `혼자 집을 지키고 있어요`;
    document.getElementById("homeBannerSub").textContent = `빨리 돌아와 주세요!`;
    locPill.className = "badge badge-red";
    locPill.textContent = `📍 배라 위치: 집 (혼자)`;
    if (locRefreshBtn) locRefreshBtn.style.display = "none";
  }

  document.getElementById("familyGrid").innerHTML = MEMBERS.map(m => {
    const st = statuses[m];
    return `<div class="member-card"><div class="member-icon">${esc(getMemberIcon(m))}</div>
      <div><div class="member-name">${m}</div>
      <div class="member-state ${st.out ? "out" : "home"}">${st.out ? "외출 중" : "집"}</div>
      ${st.out ? `<div class="member-return">${st.allDay ? "종일 외출" : `${esc(st.returnTime)} 귀가 예정`}</div>` : ""}</div></div>`;
  }).join("");

  try { renderHomeWalkSummary(); } catch {}
  try { renderHospitalSummaryInto("homeHospitalCard"); } catch {}
  try { renderWeeklyFamilySchedule(); } catch {}
  try { renderCalendar(); } catch {}
  try { renderWalkStatsAndHistory(); } catch {}
  try { renderPointsSection(); } catch {}
  try { renderMonthlyOutingStats(); renderRankingLists(); } catch {}

  const wBtn = document.getElementById("walkToggleBtn");
  if (state.activeWalk) {
    wBtn.textContent = "🏁 산책 완료!"; wBtn.className = "btn btn-danger";
    if (!walkTimerId) walkTimerId = setInterval(updateWalkUI, 1000);
    updateWalkUI();
  } else {
    wBtn.textContent = "🐾 산책 가자!"; wBtn.className = "btn btn-primary";
    const locEl = document.getElementById("walkLocInfo");
    if (locEl) locEl.textContent = state.lastAddress ? `📍 최근 위치: ${state.lastAddress}` : "산책을 시작하면 거리와 반환점을 자동 기록해요.";
  }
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
   [14. 배라 멍멍! 실제 음성 및 스플래시 실행]
   ========================================================================== */
let barkPlayed = false;
let barkInFlight = false;

function getBarkAudio() {
  let el = document.getElementById("barkAudio");
  if (!el) {
    el = new Audio("bark.mp3?v=7");
    el.id = "barkAudio";
    el.preload = "auto";
    el.playsInline = true;
  }
  el.volume = 1.0;
  return el;
}

function playDogBarkSound() {
  if (barkPlayed || barkInFlight) return;
  try {
    const audio = getBarkAudio();
    audio.currentTime = 0;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === "function") {
      barkInFlight = true;
      playPromise.then(() => {
        barkPlayed = true;
        barkInFlight = false;
      }).catch((e) => {
        barkInFlight = false;
        console.log("Bark autoplay blocked:", e);
      });
    } else {
      barkPlayed = true;
    }
  } catch (e) {
    barkInFlight = false;
    console.log("Audio bark failed:", e);
  }
}

// 스플래시 화면 제어
function runSplashScreen() {
  const splash = document.getElementById("splash-screen");
  if (!splash) return;

  // 자동재생 차단 환경(모바일 등) 대비: 첫 터치/클릭 시 한 번만 재생
  const unlockAndBark = () => {
    if (barkPlayed) return;
    playDogBarkSound();
  };
  document.addEventListener("pointerdown", unlockAndBark, { once: true });
  document.addEventListener("click", unlockAndBark, { once: true });

  // 실행 0.25초 후 자동 재생 시도
  setTimeout(() => {
    playDogBarkSound();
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
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js?v=14").catch(() => {});
}
bindTabSwipe();
bindCalendarSwipe();
bindModalSwipeClose();
bindPullToRefreshGuard();
renderAll();
checkPinLock();
checkBirthdayAlerts();
if (state.activeWalk) { requestWakeLock(); startGpsWatch(); }
syncFromCloud(false);
setInterval(() => { if (!state.activeWalk) syncFromCloud(false); }, 15000);

// 스플래시 시작
runSplashScreen();