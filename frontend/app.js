let runScanInFlight = false;
const scanFeed = document.getElementById("scanFeed");
const tierTable = document.getElementById("tierTable");
const tradeCards = document.getElementById("tradeCards");
const tradeCardsSection = document.getElementById("tradeCardsSection");
const selectedCardsContainer = document.getElementById("selectedTradeCards");
const selectedCountEl = document.getElementById("selectedCount");
const selectedEmptyState = document.getElementById("selectedEmptyState");
const explainTitle = document.getElementById("explainTitle");
const explainTier = document.getElementById("explainTier");
const explainPremium = document.getElementById("explainPremium");
const explainCollateral = document.getElementById("explainCollateral");
const explainBreakEven = document.getElementById("explainBreakEven");
const explainMaxLoss = document.getElementById("explainMaxLoss");
const explainReturn = document.getElementById("explainReturn");
const explainRisk = document.getElementById("explainRisk");
const explainNote = document.getElementById("explainNote");
const tradeModal = document.getElementById("tradeModal");
const piStatus = document.getElementById("piStatus");
const piStaleBadge = document.getElementById("piStaleBadge");
const piDevice = document.getElementById("piDevice");
const piUpdated = document.getElementById("piUpdated");
const piMarket = document.getElementById("piMarket");
const piMode = document.getElementById("piMode");
const piVix = document.getElementById("piVix");
const piRegime = document.getElementById("piRegime");
const piTable = document.getElementById("piTable");
const piRaw = document.getElementById("piRaw");
const piTotal = document.getElementById("piTotal");
const piUpdatedLocal = document.getElementById("piUpdatedLocal");
const piTickersCount = document.getElementById("piTickersCount");
const piChainsCount = document.getElementById("piChainsCount");
const piCacheUpdated = document.getElementById("piCacheUpdated");
const piStaleCount = document.getElementById("piStaleCount");
const piTickerStatus = document.getElementById("piTickerStatus");
const copyTierTableButton = document.getElementById("copyTierTable");
const copyPiTableButton = document.getElementById("copyPiTable");
const copyPiRawButton = document.getElementById("copyPiRaw");
const toast = document.getElementById("toast");
const marketBanner = document.getElementById("marketBanner");
const marketBannerState = document.getElementById("marketBannerState");
const marketBannerTime = document.getElementById("marketBannerTime");
const marketBannerNote = document.getElementById("marketBannerNote");
const pnlOverlay = document.getElementById("pnlOverlay");
const pnlOverlayPanel = document.getElementById("pnlOverlayPanel");
const pnlOverlayTitle = document.getElementById("pnlOverlayTitle");
const pnlOverlaySubtitle = document.getElementById("pnlOverlaySubtitle");
const pnlOverlayChart = document.getElementById("pnlOverlayChart");
const compareDrawer = document.getElementById("compareDrawer");
const compareGrid = document.getElementById("compareGrid");
const compareStatus = document.getElementById("compareStatus");
const compareSelectedBtn = document.getElementById("compareSelectedBtn");
const openTradeSorterBtn = document.getElementById("openTradeSorterBtn");
const tradeSorterOverlay = document.getElementById("tradeSorterOverlay");
const tradeSorterCard = document.getElementById("tradeSorterCard");
const tradeSorterCount = document.getElementById("tradeSorterCount");
const tradeSorterEmpty = document.getElementById("tradeSorterEmpty");
const tradeSorterAcceptBtn = document.getElementById("tradeSorterAcceptBtn");
const tradeSorterRejectBtn = document.getElementById("tradeSorterRejectBtn");
const tradeSorterStatus = document.getElementById("tradeSorterStatus");
const tradeSorterPanel = tradeSorterOverlay?.querySelector(".trade-sorter-panel");
const pinSelectedToggle = document.getElementById("pinSelectedToggle");
const tierColumnsBtn = document.getElementById("tierColumnsBtn");
const tierColumnsPanel = document.getElementById("tierColumnsPanel");
const tierColumnsPinnedList = document.getElementById("tierColumnsPinnedList");
const tierColumnsEditableList = document.getElementById("tierColumnsEditableList");
const tierColumnsReset = document.getElementById("tierColumnsReset");
const tierColumnsPresetButtons = Array.from(document.querySelectorAll("[data-tier-preset]"));
let filterCountEl = document.getElementById("filterCount");
const filterChipsEl = document.getElementById("filterChips");
let filtersToggleBtn = document.getElementById("filtersToggleBtn");
let filterCountRetryScheduled = false;
const filtersDrawer = document.getElementById("filtersDrawer");
const filtersDrawerBackdrop = document.getElementById("filtersDrawerBackdrop");
const filtersDrawerClose = document.getElementById("filtersDrawerClose");
const filtersApplyBtn = document.getElementById("filtersApplyBtn");
const filtersResetBtn = document.getElementById("filtersResetBtn");
const filtersUnsaved = document.getElementById("filtersUnsaved");
const taxRateInput = document.getElementById("taxRate");
const maxCollateralInput = document.getElementById("maxCollateral");
const deltaMinInput = document.getElementById("deltaMin");
const deltaMaxInput = document.getElementById("deltaMax");
const dteMinInput = document.getElementById("dteMin");
const dteMaxInput = document.getElementById("dteMax");
const minCreditInput = document.getElementById("minCredit");
const minAfterTaxInput = document.getElementById("minAfterTax");
const minOiInput = document.getElementById("minOi");
const maxSpreadInput = document.getElementById("maxSpread");
const tierFilterInputs = Array.from(document.querySelectorAll('input[name="tierFilter"]'));
const tierOrder = ["core", "hybrid", "aggressive"];
const DEFAULT_VISIBLE_ROWS = 10;
const DEFAULT_TIER_SORT = { key: "after_tax_est_%", direction: "desc" };
const TIER_COLUMN_DEFAULT_ORDER = [
  "ticker",
  "underlying_now",
  "strike",
  "dte",
  "delta",
  "after_tax",
  "spread_pct",
  "collateral",
  "review",
];
const TIER_COLUMN_LOCKS = {
  ticker: "left",
  review: "right",
};
const TIER_COLUMNS_STORAGE_KEY = "tierColumns";
const TIER_COLUMN_PRESETS = {
  minimal: ["underlying_now", "strike", "dte", "delta", "after_tax"],
  yield: ["after_tax", "spread_pct", "delta", "dte", "strike", "underlying_now", "collateral"],
  execution: ["strike", "underlying_now", "spread_pct", "dte", "delta", "collateral", "after_tax"],
};
const tierExpandState = {};
const getTierValue = () => tierFilterInputs.find((input) => input.checked)?.value || "all";
const setTierValue = (value) => {
  const match = tierFilterInputs.find((input) => input.value === value);
  if (match) match.checked = true;
};
const filterInputs = [
  taxRateInput,
  maxCollateralInput,
  deltaMinInput,
  deltaMaxInput,
  dteMinInput,
  dteMaxInput,
  minCreditInput,
  minAfterTaxInput,
  minOiInput,
  maxSpreadInput,
];
const getTierDefault = () => tierFilterInputs.find((input) => input.defaultChecked)?.value || "all";
const FILTER_TOTAL = filterInputs.length + 1;

function createDefaultFilters() {
  return {
    taxRate: Number(taxRateInput.defaultValue || 0) / 100,
    maxCollateral: Number(maxCollateralInput.defaultValue || 0),
    deltaMin: Number(deltaMinInput.defaultValue || 0),
    deltaMax: Number(deltaMaxInput.defaultValue || 1),
    dteMin: Number(dteMinInput.defaultValue || 0),
    dteMax: Number(dteMaxInput.defaultValue || 60),
    minCredit: Number(minCreditInput.defaultValue || 0),
    minAfterTax: Number(minAfterTaxInput.defaultValue || 0),
    minOi: Number(minOiInput.defaultValue || 0),
    maxSpread: Number(maxSpreadInput.defaultValue || 0) / 100,
    tier: getTierDefault(),
  };
}

const DEFAULT_FILTERS = createDefaultFilters();
let appliedFilters = { ...DEFAULT_FILTERS };
let draftFilters = { ...DEFAULT_FILTERS };
const presetButtons = Array.from(document.querySelectorAll(".preset-btn"));
const presetInputsMap = {
  deltaMin: deltaMinInput,
  deltaMax: deltaMaxInput,
  dteMin: dteMinInput,
  dteMax: dteMaxInput,
  minOi: minOiInput,
  maxSpread: maxSpreadInput,
  minCredit: minCreditInput,
  minAfterTax: minAfterTaxInput,
};
const PRESET_VALUES = {
  conservative: {
    deltaMin: 0.08,
    deltaMax: 0.18,
    dteMin: 7,
    dteMax: 21,
    minOi: 300,
    maxSpread: 6,
    minCredit: 0,
    minAfterTax: 4,
    tier: "core",
  },
  "core-wheel": {
    deltaMin: 0.1,
    deltaMax: 0.22,
    dteMin: 7,
    dteMax: 15,
    minOi: 200,
    maxSpread: 10,
    minCredit: 0,
    minAfterTax: 6,
    tier: "core",
  },
  "high-yield": {
    deltaMin: 0.2,
    deltaMax: 0.35,
    dteMin: 5,
    dteMax: 12,
    minOi: 150,
    maxSpread: 12,
    minCredit: 0,
    minAfterTax: 10,
    tier: "aggressive",
  },
};

function normalizeStoredFilters(payload) {
  if (!payload || typeof payload !== "object") {
    return { ...DEFAULT_FILTERS };
  }
  const normalized = { ...DEFAULT_FILTERS };
  const mapping = {
    taxRate: (value) => {
      const num = Number(value);
      if (!Number.isFinite(num)) return normalized.taxRate;
      return num > 1 ? num / 100 : num;
    },
    maxSpread: (value) => {
      const num = Number(value);
      if (!Number.isFinite(num)) return normalized.maxSpread;
      return num > 1 ? num / 100 : num;
    },
    tier: (value) => (typeof value === "string" ? value : normalized.tier),
  };
  Object.keys(normalized).forEach((key) => {
    if (key === "tier" || key === "taxRate" || key === "maxSpread") return;
    const raw = payload[key];
    if (raw === undefined) return;
    const num = Number(raw);
    normalized[key] = Number.isFinite(num) ? num : normalized[key];
  });
  if (payload.taxRate !== undefined) {
    normalized.taxRate = mapping.taxRate(payload.taxRate);
  }
  if (payload.maxSpread !== undefined) {
    normalized.maxSpread = mapping.maxSpread(payload.maxSpread);
  }
  if (payload.tier !== undefined) {
    normalized.tier = mapping.tier(payload.tier);
  }
  return normalized;
}

function parseFilterValue(key, raw) {
  const value = raw === "" || raw === null ? null : Number(raw);
  if (!Number.isFinite(value)) return DEFAULT_FILTERS[key];
  if (key === "taxRate" || key === "maxSpread") {
    return value > 1 ? value / 100 : value;
  }
  return value;
}

function formatFilterInputValue(key, value) {
  const normalized = Number.isFinite(value) ? value : 0;
  if (key === "taxRate" || key === "maxSpread") {
    return (normalized * 100).toString();
  }
  return normalized.toString();
}

function updateDraftFromInput(input) {
  const key = input.id;
  draftFilters = {
    ...draftFilters,
    [key]: parseFilterValue(key, input.value),
  };
}

function updateFilterInputsFromDraft() {
  filterInputs.forEach((input) => {
    const key = input.id;
    if (!draftFilters.hasOwnProperty(key)) return;
    input.value = formatFilterInputValue(key, draftFilters[key]);
  });
  if (draftFilters.tier) {
    setTierValue(draftFilters.tier);
  }
}
let lastCandidates = [];
let lastScans = [];
const tierSortConfig = tierOrder.reduce((acc, tier) => {
  acc[tier] = { ...DEFAULT_TIER_SORT };
  return acc;
}, {});
let pinModeEnabled = false;
const PINNED_TIER_KEYS = ["CORE", "HYBRID", "AGGRESSIVE"];
const pinnedByTier = {
  CORE: new Set(),
  HYBRID: new Set(),
  AGGRESSIVE: new Set(),
};
let piCandidates = [];
let cacheStatus = null;
const newsCache = {};
const pnlOverlayState = {
  rangeMode: "focused",
  baseParams: null,
  spot: null,
};
const compareState = [];
const tradeDetailState = new Map();
const TRADE_SELECTION_STORAGE_KEY = "cspSelectedTrades";
const SUGGESTED_DISMISS_KEY = "cspSuggestedDismissed";
const PIN_MODE_STORAGE_KEY = "pinModeEnabled";
const PINNED_BY_TIER_STORAGE_KEY = "pinnedByTier";
const selectedTradeMeta = new Map();
const selectedTradeIds = new Set();
const selectedTrades = new Map();
const suggestedLimit = 3;

let suggestedScores = [];
let dismissedSuggestedIds = new Set();
const AUTO_PICK_LIMIT = 3;
let rankedCandidates = [];
let tradeSorterQueue = [];
let tradeSorterIndex = 0;
const tradeSorterRejected = new Set();
let toastTimer = null;
const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex=\"-1\"])",
].join(",");

function loadSuggestedCardState() {
  try {
    const raw = localStorage.getItem(SUGGESTED_DISMISS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        dismissedSuggestedIds = new Set(parsed);
      }
    }
  } catch (err) {
    // ignore
  }
}

function persistSuggestedDismissals() {
  try {
    localStorage.setItem(SUGGESTED_DISMISS_KEY, JSON.stringify(Array.from(dismissedSuggestedIds)));
  } catch (err) {
    // ignore
  }
}

function markSuggestedDismissed(tradeId) {
  if (!tradeId) return;
  dismissedSuggestedIds.add(tradeId);
  persistSuggestedDismissals();
}

function resetSuggestedDismissals() {
  if (!dismissedSuggestedIds.size) return;
  dismissedSuggestedIds.clear();
  persistSuggestedDismissals();
}

function persistSuggestedExpanded() {
  // No-op: suggested cards are no longer rendered.
}

function setSuggestedExpanded(next) {
  persistSuggestedExpanded();
}
loadSuggestedCardState();
let activeFocusTrap = null;
let lastFocusedElement = null;
const PI_TABLE_HEADERS = [
  "ticker", "tier", "expiry", "dte", "strike", "underlying_now", "delta",
  "credit_est_usd", "after_tax_est_%", "bid", "ask", "mid", "mark", "oi",
  "spread_pct", "collateral"
];
const PI_TABLE_LABELS = {
  ticker: "Ticker",
  tier: "Tier",
  expiry: "Expiry",
  dte: "DTE",
  strike: "Strike",
  underlying_now: "Spot",
  delta: "Delta",
  credit_est_usd: "Credit $",
  "after_tax_est_%": "After Tax %",
  bid: "Bid",
  ask: "Ask",
  mid: "Mid",
  mark: "Mark",
  oi: "OI",
  spread_pct: "Spread %",
  collateral: "Collateral $"
};
const DEFAULT_MIN_OI = 200;
const DEFAULT_MAX_SPREAD = 0.10;
const NY_TZ = "America/New_York";

function isMarketOpenNy() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: NY_TZ,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type)?.value;
  const weekday = get("weekday") || "";
  const hour = Number(get("hour") || 0);
  const minute = Number(get("minute") || 0);
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday);
  if (day === 0 || day === 6) return false;
  const totalMinutes = hour * 60 + minute;
  return totalMinutes >= 570 && totalMinutes <= 960;
}

function formatNyTime() {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: NY_TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date());
}

function updateMarketBanner() {
  if (!marketBanner || !marketBanner.isConnected || !marketBannerState || !marketBannerTime) return;
  const marketOpen = isMarketOpenNy();
  marketBannerState.textContent = marketOpen ? "Market open" : "Market closed";
  marketBannerTime.textContent = `· ${formatNyTime()} ET`;
  if (marketBannerNote) {
    marketBannerNote.textContent = "· Last available market data · Quotes delayed 15 min";
  }
  marketBanner.classList.toggle("is-open", marketOpen);
  marketBanner.classList.toggle("is-closed", !marketOpen);
}

function showToast(message) {
  if (!toast) return;
  const isTextOnly = typeof message === "string";
  const actionLabel = isTextOnly ? null : message.actionLabel;
  const onAction = isTextOnly ? null : message.onAction;
  const duration = isTextOnly ? 3000 : (message.duration ?? 3000);
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  toast.replaceChildren();
  const textSpan = document.createElement("span");
  textSpan.className = "toast-message";
  textSpan.textContent = isTextOnly ? message : message.text;
  toast.appendChild(textSpan);
  if (actionLabel) {
    const actionButton = document.createElement("button");
    actionButton.type = "button";
    actionButton.className = "toast-action";
    actionButton.textContent = actionLabel;
    actionButton.addEventListener("click", () => {
      if (onAction) onAction();
      hideToast();
    });
    toast.appendChild(actionButton);
  }
  toast.hidden = false;
  requestAnimationFrame(() => {
    toast.classList.add("show");
  });
  toastTimer = setTimeout(() => {
    hideToast();
  }, duration);
}

function hideToast() {
  if (!toast) return;
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  toast.classList.remove("show");
  toast.hidden = true;
}

function getFocusable(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(focusableSelector)).filter(
    (el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true"
  );
}

function activateFocusTrap(container, focusTarget) {
  if (!container) return;
  lastFocusedElement = document.activeElement;
  activeFocusTrap = { container };
  const focusable = getFocusable(container);
  const target = focusTarget || focusable[0] || container;
  if (target && typeof target.focus === "function") {
    target.focus();
  }
}

function releaseFocusTrap() {
  if (!activeFocusTrap) return;
  activeFocusTrap = null;
  if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
    lastFocusedElement.focus();
  }
  lastFocusedElement = null;
}

function handleFocusTrap(event) {
  if (!activeFocusTrap || event.key !== "Tab") return;
  const container = activeFocusTrap.container;
  if (!container) return;
  const focusable = getFocusable(container);
  if (!focusable.length) {
    event.preventDefault();
    container.focus();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const activeEl = document.activeElement;
  if (event.shiftKey && activeEl === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && activeEl === last) {
    event.preventDefault();
    first.focus();
  }
}

document.addEventListener("keydown", handleFocusTrap);

function copyTextToClipboard(text, successMessage, failMessage) {
  let copied = false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    copied = document.execCommand("copy");
    textarea.remove();
  } catch (err) {
    copied = false;
  }
  if (!copied && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      showToast(successMessage);
    }).catch(() => {
      showToast(failMessage);
    });
  } else {
    showToast(copied ? successMessage : failMessage);
  }
}

function computeTradeId(item) {
  const ticker = item.ticker ?? "";
  const expiry = item.expiry ?? "";
  const strikeValue = Number.isFinite(Number(item.strike)) ? Number(item.strike).toFixed(2) : `${item.strike ?? ""}`;
  const type = item.type ?? item.option_type ?? "put";
  return `${ticker}|${expiry}|${strikeValue}|${type}`;
}

function getTradeId(item) {
  if (!item) return "";
  return item.trade_id ?? computeTradeId(item);
}

function normalizeTierKey(tier) {
  const key = String(tier || "").toUpperCase();
  if (PINNED_TIER_KEYS.includes(key)) {
    return key;
  }
  return "CORE";
}

function getRowIdForPin(row, tierKey) {
  const baseId = getTradeId(row) || computeTradeId(row);
  return `${tierKey}|${baseId}`;
}

function loadPinState() {
  if (!window.localStorage) return;
  try {
    const rawMode = localStorage.getItem(PIN_MODE_STORAGE_KEY);
    if (rawMode !== null) {
      pinModeEnabled = rawMode === "true";
    }
  } catch (err) {
    pinModeEnabled = false;
  }
  try {
    const rawPinned = localStorage.getItem(PINNED_BY_TIER_STORAGE_KEY);
    if (!rawPinned) return;
    const parsed = JSON.parse(rawPinned);
    PINNED_TIER_KEYS.forEach((tierKey) => {
      const ids = Array.isArray(parsed?.[tierKey]) ? parsed[tierKey] : [];
      pinnedByTier[tierKey] = new Set(ids.filter(Boolean));
    });
  } catch (err) {
    PINNED_TIER_KEYS.forEach((tierKey) => {
      pinnedByTier[tierKey] = new Set();
    });
  }
}

function savePinState() {
  if (!window.localStorage) return;
  try {
    localStorage.setItem(PIN_MODE_STORAGE_KEY, pinModeEnabled ? "true" : "false");
    const payload = PINNED_TIER_KEYS.reduce((acc, tierKey) => {
      acc[tierKey] = Array.from(pinnedByTier[tierKey] || []);
      return acc;
    }, {});
    localStorage.setItem(PINNED_BY_TIER_STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    // Ignore storage failures.
  }
}

function getTotalPinnedCount() {
  return PINNED_TIER_KEYS.reduce((sum, tierKey) => sum + (pinnedByTier[tierKey]?.size || 0), 0);
}

function updatePinControls() {
  if (pinSelectedToggle) {
    pinSelectedToggle.checked = pinModeEnabled;
    pinSelectedToggle.setAttribute("aria-checked", pinModeEnabled ? "true" : "false");
  }
}

function pinRow(item) {
  const tierKey = normalizeTierKey(item?.tier);
  const rowId = getRowIdForPin(item, tierKey);
  pinnedByTier[tierKey].add(rowId);
  savePinState();
  updatePinControls();
}

function unpinRow(item) {
  const tierKey = normalizeTierKey(item?.tier);
  const rowId = getRowIdForPin(item, tierKey);
  pinnedByTier[tierKey].delete(rowId);
  savePinState();
  updatePinControls();
}

function clearAllPins() {
  PINNED_TIER_KEYS.forEach((tierKey) => {
    pinnedByTier[tierKey].clear();
  });
  savePinState();
  updatePinControls();
}

loadPinState();

if (pinSelectedToggle) {
  updatePinControls();
  pinSelectedToggle.addEventListener("change", () => {
    pinModeEnabled = pinSelectedToggle.checked;
    savePinState();
    updatePinControls();
    if (pinModeEnabled) {
      if (!selectedTradeIds.size) {
        clearAllPins();
      } else {
        selectedTradeIds.forEach((tradeId) => {
          const row = selectedTrades.get(tradeId);
          if (row) {
            pinRow(row);
          }
        });
      }
    } else {
      clearAllPins();
    }
    if (lastCandidates && lastCandidates.length) {
      renderTable(lastCandidates);
    } else if (piCandidates && piCandidates.length) {
      renderTable(piCandidates);
    } else {
      renderTable([]);
    }
  });
}

function loadTradeSelections() {
  if (!window.localStorage) return;
  try {
    const raw = localStorage.getItem(TRADE_SELECTION_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    const stored = Array.isArray(parsed) ? parsed : [];
    stored.forEach((tradeId) => {
      if (tradeId) selectedTradeIds.add(tradeId);
    });
  } catch (err) {
    selectedTradeIds.clear();
  }
}

function saveTradeSelections() {
  if (!window.localStorage) return;
  localStorage.setItem(TRADE_SELECTION_STORAGE_KEY, JSON.stringify(Array.from(selectedTradeIds)));
}

function highlightTradeCard(tradeId) {
  if (!tradeId) return;
  const card = tradeCards?.querySelector(`[data-trade-id="${tradeId}"]`);
  if (!card) return;
  card.classList.add("highlighted");
  setTimeout(() => {
    card.classList.remove("highlighted");
  }, 800);
}

function scrollToTradeCards(tradeId) {
  if (!tradeCardsSection) return;
  tradeCardsSection.scrollIntoView({ behavior: "smooth", block: "start" });
  if (tradeId) {
    setTimeout(() => {
      highlightTradeCard(tradeId);
    }, 320);
  }
}

function addTradeSelection(item, options = {}) {
  const tradeId = getTradeId(item);
  if (selectedTradeIds.has(tradeId)) return;
  const source = options.source || "user_selected";
  selectedTradeIds.add(tradeId);
  selectedTrades.set(tradeId, item);
  selectedTradeMeta.set(tradeId, { selected_source: source });
  if (pinModeEnabled) {
    pinRow(item);
  }
  removeSuggestedEntry(tradeId);
  saveTradeSelections();
  if (!options.silent) {
    showToast({
      text: `Added ${item.ticker} ${item.strike.toFixed(2)} ${item.expiry} to Trade Cards`,
      actionLabel: "View cards",
      onAction: () => scrollToTradeCards(tradeId),
      duration: 3200,
    });
  }
}

function removeTradeSelection(tradeId, item) {
  if (!selectedTradeIds.has(tradeId)) return;
  const row = item ?? selectedTrades.get(tradeId);
  selectedTradeIds.delete(tradeId);
  selectedTrades.delete(tradeId);
  selectedTradeMeta.delete(tradeId);
  if (pinModeEnabled && row) {
    unpinRow(row);
  }
  saveTradeSelections();
  if (row) {
    showToast({
      text: `Removed ${row.ticker} ${row.strike.toFixed(2)} ${row.expiry} from Selected Trades.`,
      duration: 2200,
    });
  }
}

function resetSelectedTrades({ skipRender = false } = {}) {
  selectedTradeIds.clear();
  selectedTrades.clear();
  selectedTradeMeta.clear();
  saveTradeSelections();
  if (pinModeEnabled) {
    clearAllPins();
  }
  if (!skipRender) {
    buildSuggestedTrades(lastCandidates);
    if (lastCandidates && lastCandidates.length) {
      renderTable(lastCandidates);
    } else if (piCandidates && piCandidates.length) {
      renderTable(piCandidates);
    } else {
      renderTable([]);
    }
  }
}

function clearTradeSelections() {
  resetSelectedTrades();
}

function toggleTradeSelection(item) {
  if (!item) return;
  const tradeId = getTradeId(item);
  if (selectedTradeIds.has(tradeId)) {
    removeTradeSelection(tradeId, item);
  } else {
    addTradeSelection(item);
  }
  if (lastCandidates && lastCandidates.length) {
    renderTable(lastCandidates);
  } else if (piCandidates && piCandidates.length) {
    renderTable(piCandidates);
  }
}

loadTradeSelections();

function normCdf(x) {
  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x) / Math.sqrt(2);
  const t = 1 / (1 + 0.3275911 * absX);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf = 1 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-absX * absX);
  return 0.5 * (1 + sign * erf);
}

function putDelta(spot, strike, dteDays, rate, iv) {
  if (!spot || !strike || !dteDays || !iv) return null;
  const T = dteDays / 365;
  if (T <= 0) return null;
  const sigma = iv > 0 ? iv : 0.3;
  const d1 = (Math.log(spot / strike) + (rate + 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T));
  return normCdf(d1) - 1;
}

function formatScanLine(scan) {
  const parts = [];
  if (scan.rsi !== undefined && scan.rsi !== null) {
    parts.push(`RSI: ${scan.rsi.toFixed(1)}`);
  }
  if (scan.macd_line !== undefined && scan.macd_signal !== undefined) {
    parts.push(`MACD: ${scan.macd_line.toFixed(2)}/${scan.macd_signal.toFixed(2)}`);
  }
  if (scan.ema20 !== undefined) {
    parts.push(`EMA20: ${scan.ema20.toFixed(2)}`);
  }
  if (scan.sma50 !== undefined) {
    parts.push(`SMA50: ${scan.sma50.toFixed(2)}`);
  }
  if (scan.sma200 !== undefined && scan.sma200 !== null) {
    parts.push(`SMA200: ${scan.sma200.toFixed(2)}`);
  }
  if (scan.vol_rank !== undefined && scan.vol_rank !== null) {
    parts.push(`VolRank: ${scan.vol_rank.toFixed(1)}`);
  }
  if (scan.wheel_score !== undefined) {
    parts.push(`Wheel: ${scan.wheel_score.toFixed(0)}`);
  }
  if (scan.trend_risk !== undefined) {
    parts.push(`Trend: ${scan.trend_risk.toFixed(0)}`);
  }
  const metrics = parts.length ? parts.join(", ") : "Metrics unavailable";
  const spotSource = scan.spot_source === "cache"
    ? "latest scan"
    : (scan.spot_source === "pi" ? "scan" : (scan.spot_source || "scan"));
  return `=== Scanning ${scan.ticker} === Spot(now): ${scan.spot.toFixed(2)} (source: ${spotSource}) | ${metrics}`;
}

function groupByTier(candidates) {
  return candidates.reduce((acc, row) => {
    acc[row.tier] = acc[row.tier] || [];
    acc[row.tier].push(row);
    return acc;
  }, {});
}

function getTierSortConfig(tier) {
  if (!tierSortConfig[tier]) {
    tierSortConfig[tier] = { ...DEFAULT_TIER_SORT };
  }
  return tierSortConfig[tier];
}

function sortCandidates(candidates, config = DEFAULT_TIER_SORT) {
  const { key, direction } = config;
  const multiplier = direction === "asc" ? 1 : -1;
  return candidates.slice().sort((a, b) => {
    const aVal = a[key];
    const bVal = b[key];
    if (aVal === bVal) {
      return 0;
    }
    return (aVal > bVal ? 1 : -1) * multiplier;
  });
}

const TIER_COLUMNS = {
  ticker: {
    label: "Ticker",
    key: "ticker",
    sortable: false,
    render: (row) => `
      <div class="ticker-cell">
        <button class="ticker-link" type="button">${row.ticker}</button>
      </div>
    `,
    copy: (row) => row.ticker,
  },
  expiry: {
    label: "Expiry",
    key: "expiry",
    sortable: false,
    render: (row) => row.expiry,
    copy: (row) => row.expiry,
  },
  underlying_now: {
    label: "Spot",
    key: "underlying_now",
    sortable: true,
    render: (row) => row.underlying_now.toFixed(2),
    copy: (row) => row.underlying_now.toFixed(2),
  },
  strike: {
    label: "Strike",
    key: "strike",
    sortable: true,
    render: (row) => row.strike.toFixed(2),
    copy: (row) => row.strike.toFixed(2),
  },
  dte: {
    label: "DTE",
    key: "dte",
    sortable: true,
    render: (row) => row.dte,
    copy: (row) => row.dte,
  },
  delta: {
    label: "Delta",
    key: "delta",
    sortable: true,
    render: (row) => {
      if (row.delta === null || row.delta === undefined) return "-";
      return row.delta.toFixed(3);
    },
    copy: (row) => (row.delta === null || row.delta === undefined ? "-" : row.delta.toFixed(3)),
  },
  after_tax: {
    label: "After Tax %",
    key: "after_tax_est_%",
    sortable: true,
    render: (row) => `${(row.after_tax_user ?? row["after_tax_est_%"]).toFixed(1)}%`,
    copy: (row) => `${(row.after_tax_user ?? row["after_tax_est_%"]).toFixed(1)}%`,
  },
  spread_pct: {
    label: "Spread %",
    key: "spread_pct",
    sortable: true,
    render: (row) => formatPercent(row.spread_pct),
    copy: (row) => formatPercent(row.spread_pct),
  },
  collateral: {
    label: "Collateral $",
    key: "collateral",
    sortable: true,
    render: (row) => row.collateral.toLocaleString(),
    copy: (row) => row.collateral,
  },
  review: {
    label: "Review",
    sortable: false,
    render: (row, context) => `
      <button class="table-action-btn ${context.isSelected ? "selected" : ""}" type="button" data-trade-review="${context.tradeId}" aria-pressed="${context.isSelected}">
        ${context.isSelected
          ? `<span class="btn-default">Added</span><span class="btn-hover">Remove</span>`
          : `<span class="btn-default">Add to cards</span>`}
      </button>
    `,
    copy: (row, context) => (context.isSelected ? "In cards" : ""),
  },
};

let tierColumnState = null;
let activeDragRow = null;
let lastDragTarget = null;
let pendingTierTableRender = null;

function normalizeTierColumnState(state) {
  const baseOrder = Array.isArray(state?.order) ? state.order : [];
  const baseVisible = new Set(Array.isArray(state?.visible) ? state.visible : []);
  let order = baseOrder.filter((key) => TIER_COLUMN_DEFAULT_ORDER.includes(key));
  TIER_COLUMN_DEFAULT_ORDER.forEach((key) => {
    if (!order.includes(key)) order.push(key);
  });
  order = order.filter((key) => key !== "ticker" && key !== "review");
  order = ["ticker", ...order, "review"].filter((key) => TIER_COLUMN_DEFAULT_ORDER.includes(key));
  const visible = new Set();
  order.forEach((key) => {
    if (baseVisible.has(key)) visible.add(key);
  });
  visible.add("ticker");
  visible.add("review");
  return { order, visible };
}

function loadTierColumnState() {
  try {
    const raw = localStorage.getItem(TIER_COLUMNS_STORAGE_KEY);
    if (!raw) return normalizeTierColumnState({ order: TIER_COLUMN_DEFAULT_ORDER, visible: TIER_COLUMN_DEFAULT_ORDER });
    return normalizeTierColumnState(JSON.parse(raw));
  } catch (err) {
    return normalizeTierColumnState({ order: TIER_COLUMN_DEFAULT_ORDER, visible: TIER_COLUMN_DEFAULT_ORDER });
  }
}

function saveTierColumnState() {
  if (!tierColumnState) return;
  const payload = {
    order: tierColumnState.order,
    visible: Array.from(tierColumnState.visible),
  };
  localStorage.setItem(TIER_COLUMNS_STORAGE_KEY, JSON.stringify(payload));
}

function setTierColumnState(nextState, options = {}) {
  tierColumnState = normalizeTierColumnState(nextState);
  saveTierColumnState();
  renderTierColumnPicker();
  if (!options.skipRender) {
    renderTable(lastCandidates);
  }
}

function getActiveTierColumns() {
  if (!tierColumnState) return TIER_COLUMN_DEFAULT_ORDER;
  return tierColumnState.order.slice();
}

function getVisibleTierColumns() {
  if (!tierColumnState) return TIER_COLUMN_DEFAULT_ORDER;
  return tierColumnState.order.filter((key) => tierColumnState.visible.has(key));
}

function toggleTierColumnVisibility(key, isVisible) {
  if (TIER_COLUMN_LOCKS[key]) return;
  const visible = new Set(tierColumnState.visible);
  if (isVisible) {
    visible.add(key);
  } else {
    visible.delete(key);
  }
  setTierColumnState({ order: tierColumnState.order, visible: Array.from(visible) });
}

function scheduleTierTableRender() {
  if (pendingTierTableRender) return;
  pendingTierTableRender = requestAnimationFrame(() => {
    pendingTierTableRender = null;
    renderTable(lastCandidates);
  });
}

function animateListReorder(list, action) {
  const rows = Array.from(list.children);
  const first = new Map(rows.map((row) => [row, row.getBoundingClientRect()]));
  action();
  const last = new Map(rows.map((row) => [row, row.getBoundingClientRect()]));
  rows.forEach((row) => {
    const firstRect = first.get(row);
    const lastRect = last.get(row);
    if (!firstRect || !lastRect) return;
    const dx = firstRect.left - lastRect.left;
    const dy = firstRect.top - lastRect.top;
    if (dx || dy) {
      row.animate(
        [
          { transform: `translate(${dx}px, ${dy}px)` },
          { transform: "translate(0, 0)" },
        ],
        { duration: 120, easing: "ease-out" }
      );
    }
  });
}

function updateTierOrderFromEditableList() {
  if (!tierColumnsEditableList) return;
  const editableOrder = Array.from(tierColumnsEditableList.children)
    .map((row) => row.dataset.columnKey)
    .filter(Boolean);
  const order = [
    ...tierColumnState.order.filter((key) => TIER_COLUMN_LOCKS[key] === "left"),
    ...editableOrder,
    ...tierColumnState.order.filter((key) => TIER_COLUMN_LOCKS[key] === "right"),
  ];
  tierColumnState = normalizeTierColumnState({
    order,
    visible: Array.from(tierColumnState.visible),
  });
  saveTierColumnState();
  scheduleTierTableRender();
}

function reorderTierColumns(dragRow, targetRow, before) {
  if (!dragRow || !targetRow || dragRow === targetRow) return;
  const list = tierColumnsEditableList;
  if (before && dragRow.nextSibling === targetRow) return;
  if (!before && targetRow.nextSibling === dragRow) return;
  const reference = before ? targetRow : targetRow.nextSibling;
  if (reference === dragRow) return;
  animateListReorder(list, () => {
    list.insertBefore(dragRow, reference);
  });
  updateTierOrderFromEditableList();
}

function clearDragTargets() {
  if (!tierColumnsEditableList) return;
  tierColumnsEditableList.querySelectorAll(".drag-target-before, .drag-target-after").forEach((el) => {
    el.classList.remove("drag-target-before", "drag-target-after");
    delete el.dataset.dragBefore;
  });
}

function applyTierPreset(presetKey) {
  const preset = TIER_COLUMN_PRESETS[presetKey];
  if (!preset) return;
  const pinnedLeft = ["ticker"];
  const pinnedRight = ["review"];
  const presetOrder = preset.filter((key) => TIER_COLUMN_DEFAULT_ORDER.includes(key));
  const remaining = TIER_COLUMN_DEFAULT_ORDER.filter(
    (key) => !pinnedLeft.includes(key) && !pinnedRight.includes(key) && !presetOrder.includes(key)
  );
  const order = [...pinnedLeft, ...presetOrder, ...remaining, ...pinnedRight];
  const visible = new Set([...presetOrder, ...pinnedLeft, ...pinnedRight]);
  setTierColumnState({ order, visible: Array.from(visible) });
}

function renderTierColumnPicker() {
  if (!tierColumnsPinnedList || !tierColumnsEditableList || !tierColumnState) return;
  tierColumnsPinnedList.innerHTML = "";
  tierColumnsEditableList.innerHTML = "";
  const pinnedKeys = tierColumnState.order.filter((key) => TIER_COLUMN_LOCKS[key]);
  const editableKeys = tierColumnState.order.filter((key) => !TIER_COLUMN_LOCKS[key]);

  pinnedKeys.forEach((key) => {
    const column = TIER_COLUMNS[key];
    if (!column) return;
    const row = document.createElement("div");
    row.className = "column-picker-row pinned";
    const pin = document.createElement("span");
    pin.className = "column-pin";
    const label = document.createElement("div");
    label.className = "column-picker-label";
    label.textContent = column.label;
    const pill = document.createElement("span");
    pill.className = "pill";
    pill.textContent = "Pinned";
    label.appendChild(pill);
    row.appendChild(pin);
    row.appendChild(label);
    tierColumnsPinnedList.appendChild(row);
  });

  editableKeys.forEach((key) => {
    const column = TIER_COLUMNS[key];
    if (!column) return;
    const row = document.createElement("div");
    row.className = "column-picker-row";
    row.draggable = true;
    row.dataset.columnKey = key;
    const dragHandle = document.createElement("span");
    dragHandle.className = "column-drag-handle";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "column-picker-checkbox";
    checkbox.checked = tierColumnState.visible.has(key);
    checkbox.addEventListener("click", (event) => {
      event.stopPropagation();
    });
    checkbox.addEventListener("change", (event) => {
      toggleTierColumnVisibility(key, event.target.checked);
    });
    const label = document.createElement("div");
    label.className = "column-picker-label";
    label.textContent = column.label;
    row.addEventListener("dragstart", (event) => {
      activeDragRow = row;
      row.classList.add("dragging");
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", key);
        event.dataTransfer.setDragImage(row, 24, 16);
      }
    });
    row.addEventListener("dragend", () => {
      activeDragRow = null;
      lastDragTarget = null;
      row.classList.remove("dragging");
      clearDragTargets();
    });
    row.addEventListener("dragover", (event) => {
      event.preventDefault();
      const target = event.currentTarget;
      if (!activeDragRow || activeDragRow === target) return;
      const rect = target.getBoundingClientRect();
      const before = event.clientY < rect.top + rect.height / 2;
      const targetKey = target.dataset.columnKey;
      if (lastDragTarget !== targetKey || target.dataset.dragBefore !== String(before)) {
        clearDragTargets();
        target.classList.add(before ? "drag-target-before" : "drag-target-after");
        target.dataset.dragBefore = String(before);
        lastDragTarget = targetKey;
        reorderTierColumns(activeDragRow, target, before);
      }
    });
    row.addEventListener("dragleave", (event) => {
      if (event.currentTarget === row) {
        row.classList.remove("drag-target-before", "drag-target-after");
      }
    });
    row.addEventListener("drop", (event) => {
      event.preventDefault();
      clearDragTargets();
    });
    row.addEventListener("click", (event) => {
      event.stopPropagation();
      if (event.target === checkbox || event.target.closest(".column-drag-handle")) return;
      toggleTierColumnVisibility(key, !tierColumnState.visible.has(key));
    });
    row.appendChild(dragHandle);
    row.appendChild(label);
    row.appendChild(checkbox);
    tierColumnsEditableList.appendChild(row);
  });
}

function setTierColumnsPanelOpen(isOpen) {
  if (!tierColumnsPanel || !tierColumnsBtn) return;
  tierColumnsPanel.hidden = !isOpen;
  tierColumnsBtn.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) {
    renderTierColumnPicker();
  }
}

function handleTierColumnsClickOutside(event) {
  if (!tierColumnsPanel || tierColumnsPanel.hidden) return;
  if (tierColumnsPanel.contains(event.target)) return;
  if (tierColumnsBtn && tierColumnsBtn.contains(event.target)) return;
  setTierColumnsPanelOpen(false);
}

tierColumnState = loadTierColumnState();
renderTierColumnPicker();

function getPinnedGroups(tierRows, pinnedSet, tierKey, sortConfig) {
  const pinnedRows = [];
  const unpinnedRows = [];
  tierRows.forEach((row) => {
    const rowId = getRowIdForPin(row, tierKey);
    const tradeId = getTradeId(row);
    if (pinnedSet.has(rowId) && selectedTradeIds.has(tradeId)) {
      pinnedRows.push(row);
    } else {
      unpinnedRows.push(row);
    }
  });
  return {
    pinnedRows: sortCandidates(pinnedRows, sortConfig),
    unpinnedRows: sortCandidates(unpinnedRows, sortConfig),
  };
}

function prunePins(fullCandidates) {
  if (!pinModeEnabled) return;
  if (!selectedTradeIds.size) {
    if (getTotalPinnedCount()) {
      clearAllPins();
    }
    return;
  }
  if (!fullCandidates || !fullCandidates.length) return;
  const validByTier = PINNED_TIER_KEYS.reduce((acc, tierKey) => {
    acc[tierKey] = new Set();
    return acc;
  }, {});
  fullCandidates.forEach((row) => {
    const tradeId = getTradeId(row);
    if (!selectedTradeIds.has(tradeId)) return;
    const tierKey = normalizeTierKey(row.tier);
    validByTier[tierKey].add(getRowIdForPin(row, tierKey));
  });
  let changed = false;
  PINNED_TIER_KEYS.forEach((tierKey) => {
    const current = pinnedByTier[tierKey] || new Set();
    const next = new Set(Array.from(current).filter((rowId) => validByTier[tierKey].has(rowId)));
    if (next.size !== current.size) {
      pinnedByTier[tierKey] = next;
      changed = true;
    }
  });
  if (changed) {
    savePinState();
    updatePinControls();
  }
}

function renderScans(scans) {
  if (!scanFeed) return;
  scanFeed.innerHTML = "";
  if (!scans.length) {
    scanFeed.innerHTML = `<div class="scan-item">Waiting for scan details.</div>`;
    return;
  }
  scans.forEach((scan, index) => {
    const div = document.createElement("div");
    div.className = "scan-item";
    div.style.animation = `fadeInUp 0.4s ease ${index * 0.05}s both`;
    div.textContent = formatScanLine(scan);
    scanFeed.appendChild(div);
  });
}

function renderPiTable(results, marketStatus) {
  if (!piTable) return;
  if (!results || results.length === 0) {
    const message = marketStatus && marketStatus.toLowerCase().includes("outside regular hours")
      ? marketStatus
      : "No candidates passed filters.";
    piTable.innerHTML = `<div class="pi-empty">${message}</div>`;
    return;
  }

  const rows = results.map((row) => `
    <tr>
      <td>${row.ticker}</td>
      <td>${row.tier}</td>
      <td>${row.expiry}</td>
      <td>${row.dte}</td>
      <td>${row.strike.toFixed(2)}</td>
      <td>${row.underlying_now.toFixed(2)}</td>
      <td>${row.delta === null || row.delta === undefined ? "-" : row.delta.toFixed(3)}</td>
      <td>${row.credit_est_usd.toFixed(2)}</td>
      <td>${(row["after_tax_est_%"] ?? 0).toFixed(1)}%</td>
      <td>${row.bid.toFixed(2)}</td>
      <td>${row.ask.toFixed(2)}</td>
      <td>${row.mid.toFixed(2)}</td>
      <td>${row.mark.toFixed(2)}</td>
      <td>${row.oi}</td>
      <td>${formatPercent(row.spread_pct)}</td>
      <td>${row.collateral}</td>
    </tr>
  `).join("");

  const headerRow = PI_TABLE_HEADERS.map((key) => `<th>${PI_TABLE_LABELS[key]}</th>`).join("");
  piTable.innerHTML = `
    <table>
      <thead><tr>${headerRow}</tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function toTsv(headers, rows) {
  return [headers.join("\t"), ...rows.map((row) => headers.map((key) => row[key]).join("\t"))].join("\n");
}

function buildTierTableCopy(candidates) {
  if (!candidates.length) {
    return "No tier summary data.";
  }
  const activeColumns = getVisibleTierColumns();
  const headers = activeColumns.map((key) => TIER_COLUMNS[key]?.label || key);
  const grouped = groupByTier(candidates);
  const rows = [];
  tierOrder.forEach((tier) => {
    const tierRows = grouped[tier] || [];
    if (!tierRows.length) return;
    const sortedRows = sortCandidates(tierRows, getTierSortConfig(tier));
    const { visibleRows } = getVisibleTierRows(
      sortedRows,
      selectedTradeIds,
      Boolean(tierExpandState[tier]),
      DEFAULT_VISIBLE_ROWS
    );
    visibleRows.forEach((row) => {
      const tradeId = getTradeId(row);
      const rowOutput = {};
      activeColumns.forEach((key) => {
        const column = TIER_COLUMNS[key];
        if (!column) return;
        const copyValue = column.copy ? column.copy(row, { tradeId, isSelected: selectedTradeIds.has(tradeId) }) : (row[column.key] ?? "");
        rowOutput[column.label] = copyValue;
      });
      rows.push(rowOutput);
    });
  });
  return toTsv(headers, rows);
}

function buildPiTableCopy(results) {
  if (!results.length) {
    return "No scan table data.";
  }
  const rows = results.map((row) => ({
    ticker: row.ticker,
    tier: row.tier,
    expiry: row.expiry,
    dte: row.dte,
    strike: row.strike.toFixed(2),
    underlying_now: row.underlying_now.toFixed(2),
    delta: row.delta.toFixed(3),
    credit_est_usd: row.credit_est_usd.toFixed(2),
    "after_tax_est_%": `${row["after_tax_est_%"].toFixed(1)}%`,
    bid: row.bid.toFixed(2),
    ask: row.ask.toFixed(2),
    mid: row.mid.toFixed(2),
    mark: row.mark.toFixed(2),
    oi: row.oi,
    spread_pct: formatPercent(row.spread_pct),
    collateral: row.collateral
  }));
  return toTsv(PI_TABLE_HEADERS, rows);
}

function flashCopied(button) {
  if (!button) return;
  const original = button.textContent;
  button.textContent = "Copied";
  button.classList.add("copied");
  setTimeout(() => {
    button.textContent = original;
    button.classList.remove("copied");
  }, 1500);
}

async function copyToClipboard(text, button) {
  if (!text) return;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    flashCopied(button);
  } catch (err) {
    piStatus.textContent = `Copy failed: ${err.message}`;
  }
}

function buildScansFromResults(results) {
  const map = new Map();
  results.forEach((row) => {
    if (!map.has(row.ticker)) {
      map.set(row.ticker, {
        ticker: row.ticker,
        spot: row.underlying_now,
        spot_source: row.underlying_src || "pi",
        rsi: row.rsi,
        vol_rank: row.vol_rank,
        wheel_score: row.wheel_score,
        trend_risk: row.trend_risk,
      });
    }
  });
  return Array.from(map.values());
}

function getSettings() {
  return { ...appliedFilters };
}

function computeAfterTax(row, taxRate) {
  const strike = row.strike ?? 0;
  const credit = (row.credit_est_usd ?? 0) / 100;
  const dte = row.dte ?? 0;
  if (!strike || !dte) {
    return row["after_tax_est_%"] ?? 0;
  }
  const premCollat = credit / strike;
  const annReturn = premCollat * (365 / dte) * 100;
  return annReturn * (1 - taxRate);
}

function compactTradeForPrompt(trade) {
  if (!trade) return null;
  const keys = [
    "ticker", "strike", "expiry", "dte", "delta",
    "after_tax_annualized_return", "after_tax_est_%", "after_tax_user",
    "spread_pct", "trend_risk", "oi", "iv", "mid", "mark",
  ];
  return keys.reduce((acc, key) => {
    if (trade[key] !== undefined) acc[key] = trade[key];
    return acc;
  }, {});
}

function buildChatGptPrompt(selected, alternatives, headlines, contextMeta, status = "selected") {
  const selectedCompact = compactTradeForPrompt(selected);
  const alternativesCompact = alternatives.slice(0, 3).map(compactTradeForPrompt);
  const context = {
    earnings_days_away: selected?.earnings_days_away ?? null,
    macro_within_48h: null,
    headlines: headlines || [],
    market_status: contextMeta?.market_status ?? null,
    last_cache_update: contextMeta?.last_cache_update ?? null,
  };
  const statusIntro =
    status === "suggested"
      ? "Start with a validation and risk check: treat this as a scan-level idea before execution."
      : "Start with an execution decision: treat this as a selected trade ready for validation.";
  const lines = [
    statusIntro,
    "CSP Redeployment Decision - Professional Options Trader Mode",
    "Evaluate the candidate CSPs in the JSON above.",
    "Make a single final decision. Do not hedge, revise, or explain a change in decision.",
    `Search the web for ${selected?.ticker || "the selected ticker"} and include any relevant recent headlines in your decision.`,
    "Choose either:",
    "* 1 Best Trade + 1 Backup Trade, OR",
    "* NO TRADE (if edge is poor)",
    "NO TRADE is a valid professional outcome when edge is poor.",
    "Primary objective",
    "Maximize after-tax annualized return while controlling risk.",
    "Required evaluation factors",
    "You must explicitly weigh:",
    "* After-tax annualized return",
    "* Delta (assignment probability)",
    "* DTE (prefer 7–12)",
    "* Technicals (RSI, MACD, EMA20/SMA50/SMA200)",
    "* Volatility (vol_rank, rv20)",
    "* Trend risk score",
    "* Wheel suitability (quality of assignment)",
    "* Liquidity: OI + spread%",
    "* Macro environment",
    "* Upcoming earnings",
    "* Recent news or bubble risk",
    "Decision rules",
    "* Reject trades with poor technicals AND weak yield.",
    "* Avoid DTE > 15 unless yield and technicals are exceptional.",
    "* Avoid trades with high trend risk (> 60) unless wheel is extremely attractive.",
    "* Prefer deltas 0.10–0.25 unless wheel justifies higher.",
    "* If all candidates are weak, recommend NO TRADE (sitting flat = smart).",
    "* Never force a trade because collateral is free.",
    "* Do not use language like \"if I must pick\" or \"least bad\". Return the final answer only.",
    "",
    "Selected Trade",
    JSON.stringify(selectedCompact),
    "",
    "Alternative Trades",
    JSON.stringify(alternativesCompact),
    "",
    "Context",
    JSON.stringify({
      ...context,
      headlines_source: "Google News RSS (if provided)",
    }),
    "",
    "Output format",
    "1. Best Trade - ticker, strike, expiry, DTE, delta, after-tax yield, ~3 bullets on why",
    "2. Backup Trade - different risk level (more conservative or aggressive)",
    "3. Risk Summary - major risks to the primary trade",
    "4. Execution Notes - spreads, timing (enter now vs open tomorrow)",
    "5. If NO TRADE → explain why waiting is best (2–4 bullets)",
    "Always include reasoning bullets (no hedging).",
  ];
  return lines.join("\n");
}

function prefetchNewsForTickers(tickers) {
  tickers.forEach((ticker) => {
    if (!ticker || newsCache[ticker]) return;
    fetch(`/api/news?ticker=${encodeURIComponent(ticker)}`)
      .then((resp) => (resp.ok ? resp.json() : null))
      .then((data) => {
        if (data && data.headlines) {
          newsCache[ticker] = data.headlines;
        }
      })
      .catch(() => {});
  });
}

function enrichCandidates(results, settings) {
  return results.map((row) => ({
    ...row,
    after_tax_user: computeAfterTax(row, settings.taxRate),
    collateral: row.collateral ?? Math.round((row.strike ?? 0) * 100),
  }));
}

function applyUserFilters(results) {
  const settings = getSettings();
  return enrichCandidates(results, settings).filter((row) => {
    if (settings.tier !== "all" && row.tier !== settings.tier) return false;
    if (row.collateral > settings.maxCollateral && settings.maxCollateral > 0) return false;
    if (row.delta !== null && row.delta !== undefined) {
      if (row.delta < settings.deltaMin || row.delta > settings.deltaMax) return false;
    }
    if (row.dte < settings.dteMin || row.dte > settings.dteMax) return false;
    if (row.credit_est_usd < settings.minCredit) return false;
    if ((row.after_tax_user ?? 0) < settings.minAfterTax) return false;
    if ((row.oi ?? 0) < settings.minOi) return false;
    if ((row.spread_pct ?? 0) > settings.maxSpread) return false;
    return true;
  });
}

function removeSuggestedEntry(tradeId) {
  if (!tradeId) return;
  const normalizedId = tradeId.toString();
  suggestedScores = suggestedScores.filter((entry) => getTradeId(entry.row) !== normalizedId);
}

function queueSuggestedTrade(row, options = {}) {
  if (!row) return;
  const tradeId = getTradeId(row);
  if (!tradeId || selectedTradeIds.has(tradeId)) return;
  if (dismissedSuggestedIds.has(tradeId)) return;
  removeSuggestedEntry(tradeId);
  const rating = scoreCandidate(row);
  suggestedScores = [{ row, rating }, ...suggestedScores];
}

function buildSuggestedTrades(candidates) {
  if (!candidates || !candidates.length) {
    suggestedScores = [];
    return;
  }
  const seen = new Set();
  const entries = [];
  candidates.forEach((row) => {
    const tradeId = getTradeId(row);
    if (!tradeId) return;
    if (seen.has(tradeId)) return;
    if (selectedTradeIds.has(tradeId)) return;
    if (dismissedSuggestedIds.has(tradeId)) return;
    seen.add(tradeId);
    entries.push({ row, rating: scoreCandidate(row) });
  });
  entries.sort((a, b) => b.rating.score - a.rating.score);
  suggestedScores = entries;
}

function rankCandidates(candidates) {
  if (!Array.isArray(candidates) || !candidates.length) return [];
  const seen = new Set();
  const entries = [];
  candidates.forEach((row) => {
    const tradeId = getTradeId(row);
    if (!tradeId || seen.has(tradeId)) return;
    seen.add(tradeId);
    entries.push({ row, rating: scoreCandidate(row) });
  });
  entries.sort((a, b) => b.rating.score - a.rating.score);
  return entries;
}

function applyAutoPicksFromRanked(entries) {
  resetSelectedTrades({ skipRender: true });
  if (!entries.length) {
    rankedCandidates = [];
    return;
  }
  rankedCandidates = entries.slice();
  const picks = [];
  const seen = new Set();
  for (const entry of entries) {
    const tradeId = getTradeId(entry.row);
    if (!tradeId || seen.has(tradeId)) continue;
    seen.add(tradeId);
    picks.push(entry);
    if (picks.length >= AUTO_PICK_LIMIT) break;
  }
  picks.forEach((entry) => {
    addTradeSelection(entry.row, { source: "auto_pick", silent: true });
  });
  if (picks.length) {
    showToast({
      text: `${picks.length} trade${picks.length === 1 ? "" : "s"} auto-added from the scan.`,
      duration: 2600,
    });
  }
}

function updateMainFromCandidates(results) {
  piCandidates = results;
  const filtered = applyUserFilters(results);
  const fullCandidates = enrichCandidates(results, getSettings());
  lastCandidates = filtered;
  lastScans = buildScansFromResults(filtered);
  renderScans(lastScans);
  const rankedEntries = rankCandidates(filtered);
  applyAutoPicksFromRanked(rankedEntries);
  buildSuggestedTrades(lastCandidates);
  prunePins(fullCandidates);
  renderTable(lastCandidates);
  updateTradeSorterButton();
  if (piStatus && piTable) {
    renderPiTable(filtered, piStatus.textContent);
  }
}

async function fetchCacheStatus() {
  piStatus.textContent = "Checking latest scan...";
  try {
    const response = await fetch("/api/cache/status");
    if (!response.ok) {
      throw new Error(`Scan unavailable (${response.status})`);
    }
    const data = await response.json();
    cacheStatus = data;
    const tickers = data.tickers_cached || [];
    if (!tickers.length) {
      piStatus.textContent = "No scans yet. Run a scan to get started.";
    } else {
      const marketOpen = isMarketOpenNy();
      const headline = marketOpen ? "Market open" : "Market closed";
      const latestScan = `Latest scan: ${formatLocalShort(data.last_update_utc)}`;
      piStatus.innerHTML = `
        <span class="pi-status-text">${latestScan}</span>
        <span class="pi-status-chip">${headline}</span>
      `;
    }
    piDevice.textContent = "latest scan";
    piUpdated.textContent = data.last_update_utc || "-";
    piCacheUpdated.textContent = data.last_update_utc || "-";
    if (data.last_update_utc) {
      const localTime = new Date(data.last_update_utc).toLocaleString();
      piUpdatedLocal.textContent = `Last update: ${localTime}`;
    } else {
      piUpdatedLocal.textContent = "Last update: -";
    }
    piMarket.textContent = "-";
    piMode.textContent = "latest scan";
    piVix.textContent = "-";
    piRegime.textContent = "-";
    const staleMap = data.stale_by_ticker || {};
    const anyStale = Object.values(staleMap).some(Boolean);
    piStaleBadge.hidden = !anyStale;
    piTickersCount.textContent = tickers.length;
    piChainsCount.textContent = data.chains_cached_count || 0;
    piStaleCount.textContent = Object.values(staleMap).filter(Boolean).length;
    piTotal.textContent = data.chains_cached_count || 0;
    piRaw.textContent = JSON.stringify(data, null, 2);
    if (piTickerStatus) {
      if (!tickers.length) {
        piTickerStatus.textContent = "No tickers yet.";
      } else {
        const marketOpen = isMarketOpenNy();
        piTickerStatus.innerHTML = tickers.map((ticker) => {
          const lastUpdate = data.last_update_by_ticker?.[ticker];
          const local = lastUpdate ? new Date(lastUpdate).toLocaleString() : "-";
          const isStale = Boolean(staleMap[ticker]);
          const badgeLabel = marketOpen
            ? (isStale ? "stale" : "fresh")
            : (isStale ? "stale" : "as of close");
          return `
            <div class="status-row">
              <strong>${ticker}</strong>
              <span class="status-time">${local}</span>
              <span class="status-badge ${isStale ? "stale" : ""}">${badgeLabel}</span>
            </div>
          `;
        }).join("");
      }
    }
    return data;
  } catch (err) {
    piStatus.textContent = `Scan status error: ${err.message}`;
    piTable.innerHTML = `<div class="pi-empty">Unable to load scan status.</div>`;
    piStaleBadge.hidden = true;
    if (piTickerStatus) {
      piTickerStatus.textContent = "No scan status loaded.";
    }
    piRaw.textContent = "No payload loaded.";
    return null;
  }
}

async function fetchChainForTicker(ticker, dteMin, dteMax) {
  const params = new URLSearchParams({
    ticker,
    dte_min: String(dteMin ?? 0),
    dte_max: String(dteMax ?? 60),
  });
  const response = await fetch(`/api/options/chain?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Scan data unavailable (${response.status})`);
  }
  return await response.json();
}

function computeWheelScore(metrics, spot) {
  let score = 50;
  const rsi = metrics.rsi;
  if (rsi !== undefined && rsi !== null) {
    if (rsi >= 30 && rsi <= 60) score += 20;
    else if (rsi < 30) score += 10;
    else score -= 10;
  }
  const refMa = metrics.sma200 ?? metrics.sma50;
  if (refMa !== undefined && refMa !== null) {
    score += spot >= refMa ? 15 : -10;
  }
  if (metrics.macd_line !== undefined && metrics.macd_line !== null) {
    score += metrics.macd_line > 0 ? 10 : -5;
  }
  return clamp(score, 0, 100);
}

function computeTrendRisk(metrics, spot) {
  let score = 0;
  if (metrics.ema20 !== undefined && spot < metrics.ema20) score += 15;
  if (metrics.sma50 !== undefined && spot < metrics.sma50) score += 15;
  if (metrics.rsi !== undefined) {
    if (metrics.rsi < 30) score += 25;
    else if (metrics.rsi < 40) score += 10;
    else if (metrics.rsi > 70) score += 5;
  }
  if (metrics.macd_line !== undefined && metrics.macd_line < 0) score += 15;
  return clamp(score, 0, 100);
}

function classifyRiskTier(row) {
  const d = row.delta ?? 0;
  const dte = row.dte ?? 0;
  const volRank = row.vol_rank;
  const wheelScore = row.wheel_score ?? 0;
  const trendScore = row.trend_risk ?? 0;
  const afterTax = row["after_tax_est_%"] ?? 0;
  if (afterTax < 5) {
    return null;
  }
  const coreVolCap = 70;
  const coreTrendCap = 40;
  const hybridTrendCap = 60;
  const aggrTrendCap = 70;

  if (d >= 0.10 && d <= 0.15 && dte >= 7 && dte <= 15) {
    if ((volRank ?? 0) <= coreVolCap && trendScore <= coreTrendCap) {
      return "core";
    }
  }
  if (d >= 0.15 && d <= 0.22 && dte >= 5 && dte <= 15) {
    if (trendScore <= hybridTrendCap && afterTax >= 8) {
      return "hybrid";
    }
  }
  if (d >= 0.22 && d <= 0.35 && dte >= 3 && dte <= 10) {
    if (wheelScore >= 50 && trendScore <= aggrTrendCap && afterTax >= 10) {
      return "aggressive";
    }
  }
  if (d <= 0.15) return "core";
  if (d <= 0.22) return "hybrid";
  return "aggressive";
}

function buildCandidatesFromChain(response, settings) {
  if (!response || !response.ok) return [];
  const underlying = response.underlying || {};
  const spotFallback = underlying.spot ?? null;
  const metrics = {
    rsi: underlying.rsi,
    macd_line: underlying.macd_line,
    macd_signal: underlying.macd_signal,
    ema20: underlying.ema20,
    sma50: underlying.sma50,
    sma200: underlying.sma200,
    rv20: underlying.rv20,
    vol_rank: underlying.vol_rank,
  };
  const results = [];
  response.expiries.forEach((expiryBlock) => {
    const spot = expiryBlock.spot ?? spotFallback;
    const tsUtc = expiryBlock.ts_utc ?? underlying.ts_utc ?? null;
    const dte = expiryBlock.dte ?? 0;
    (expiryBlock.puts || []).forEach((put) => {
      const bid = Number(put.bid ?? 0);
      const ask = Number(put.ask ?? 0);
      const mid = bid && ask ? (bid + ask) / 2 : 0;
      const mark = bid && ask ? bid + 0.4 * (ask - bid) : mid;
      const creditEst = mark * 100;
      const iv = Number(put.iv ?? 0.3) || 0.3;
      const spreadPct = Number(
        put.spread_pct ?? (mid ? (ask - bid) / mid : 0)
      );
      const delta = putDelta(spot, put.strike, dte, 0.05, iv);
      const row = {
        ticker: response.ticker,
        expiry: expiryBlock.expiry,
        dte,
        strike: Number(put.strike),
        underlying_now: Number(spot),
        underlying_src: underlying.spot_src || "cache",
        underlying_is_stale: Boolean(underlying.spot_is_stale),
        delta: delta !== null ? Math.abs(delta) : null,
        "after_tax_est_%": computeAfterTax({
          strike: Number(put.strike),
          credit_est_usd: creditEst,
          dte,
        }, settings.taxRate),
        credit_est_usd: creditEst,
        est_price_type: "mark",
        bid,
        ask,
        mid,
        mark,
        oi: Number(put.oi ?? 0),
        spread_pct: spreadPct,
        collateral: Math.round(Number(put.strike) * 100),
        rsi: metrics.rsi,
        vol_rank: metrics.vol_rank,
        wheel_score: computeWheelScore(metrics, spot ?? 0),
        trend_risk: computeTrendRisk(metrics, spot ?? 0),
        macd_line: metrics.macd_line,
        macd_signal: metrics.macd_signal,
        ema20: metrics.ema20,
        sma50: metrics.sma50,
        sma200: metrics.sma200,
        rv20: metrics.rv20,
        ts_utc: tsUtc,
      };
      row.trade_id = computeTradeId(row);
      row.tier = classifyRiskTier(row);
      results.push(row);
    });
  });
  return results;
}

async function fetchChainsForTickers(tickers) {
  const settings = getSettings();
  const dteMin = settings.dteMin ?? 0;
  const dteMax = settings.dteMax ?? 60;
  const requests = tickers.map((ticker) => fetchChainForTicker(ticker, dteMin, dteMax)
    .catch(() => ({ ok: false, ticker })));
  const responses = await Promise.all(requests);
  const results = responses.flatMap((resp) => buildCandidatesFromChain(resp, settings));
  updateMainFromCandidates(results);
}

function renderTable(candidates) {
  tierTable.innerHTML = "";
  const grouped = groupByTier(candidates);
  const activeColumns = getActiveTierColumns();
  const visibleColumns = new Set(
    tierColumnState ? Array.from(tierColumnState.visible) : TIER_COLUMN_DEFAULT_ORDER
  );
  const metricColumnsVisible = activeColumns.filter(
    (columnKey) => !TIER_COLUMN_LOCKS[columnKey] && visibleColumns.has(columnKey)
  );

  tierOrder.forEach((tier) => {
    if (!grouped[tier] || grouped[tier].length === 0) {
      return;
    }
    const tierSort = getTierSortConfig(tier);
    const tierKey = normalizeTierKey(tier);
    const pinnedSet = pinnedByTier[tierKey] || new Set();
    const sortedRows = sortCandidates(grouped[tier], tierSort);
    let pinnedRows = [];
    let unpinnedRows = sortedRows;
    if (pinModeEnabled) {
      const groups = getPinnedGroups(grouped[tier], pinnedSet, tierKey, tierSort);
      pinnedRows = groups.pinnedRows;
      unpinnedRows = groups.unpinnedRows;
    }
    const block = document.createElement("div");
    block.className = "tier-block";
    block.dataset.tier = tier;

    const header = document.createElement("div");
    header.className = "tier-header";
    const title = document.createElement("h3");
    title.textContent = tier;
    header.appendChild(title);

    const headerActions = document.createElement("div");
    headerActions.className = "tier-header-actions";

    const totalRows = grouped[tier].length;
    const isExpanded = Boolean(tierExpandState[tier]);
    if (totalRows > DEFAULT_VISIBLE_ROWS) {
      const rowControl = document.createElement("div");
      rowControl.className = "tier-rows-control";
      const rowLabel = document.createElement("span");
      rowLabel.className = "tier-rows-label";
      rowLabel.textContent = `Rows: ${totalRows}`;
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "tier-toggle-btn";
      toggle.textContent = isExpanded
        ? `Show top ${DEFAULT_VISIBLE_ROWS}`
        : "Show all";
      toggle.addEventListener("click", () => {
        tierExpandState[tier] = !isExpanded;
        renderTable(lastCandidates);
      });
      rowControl.appendChild(rowLabel);
      rowControl.appendChild(toggle);
      headerActions.appendChild(rowControl);
    }
    if (pinModeEnabled && pinnedRows.length > 0) {
      const pinnedIndicator = document.createElement("span");
      pinnedIndicator.className = "tier-pinned-indicator";
      pinnedIndicator.textContent = `Pinned: ${pinnedRows.length}`;
      headerActions.appendChild(pinnedIndicator);
    }
    header.appendChild(headerActions);
    block.appendChild(header);

    const table = document.createElement("table");
    table.classList.add("tier-table-fixed");
    table.style.setProperty("--metric-count", String(Math.max(metricColumnsVisible.length, 1)));
    const widthMap = {
      ticker: "110px",
      expiry: "90px",
      underlying_now: "85px",
      strike: "90px",
      dte: "60px",
      delta: "75px",
      after_tax: "140px",
      spread_pct: "110px",
      collateral: "130px",
      review: "160px",
    };
    const pinnedWidth = [
      widthMap.ticker,
      widthMap.review,
    ].filter(Boolean).join(" + ");
    if (pinnedWidth) {
      table.style.setProperty("--pinned-width", `calc(${pinnedWidth})`);
    }
    const colgroup = document.createElement("colgroup");
    activeColumns.forEach((columnKey) => {
      const col = document.createElement("col");
      col.classList.add("tier-col");
      if (TIER_COLUMN_LOCKS[columnKey]) {
        col.classList.add("tier-col-pinned");
      } else {
        col.classList.add("tier-col-metric");
      }
      const width = widthMap[columnKey];
      if (width) {
        col.style.width = width;
      }
      if (!visibleColumns.has(columnKey)) {
        col.classList.add("col-hidden");
      }
      colgroup.appendChild(col);
    });
    table.appendChild(colgroup);
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    activeColumns.forEach((columnKey) => {
      const column = TIER_COLUMNS[columnKey];
      if (!column) return;
      const isVisible = visibleColumns.has(columnKey);
      const th = document.createElement("th");
      th.textContent = column.label;
      th.classList.add(`col-${columnKey.replace(/[^a-z0-9]+/gi, "-")}`);
      th.classList.add(TIER_COLUMN_LOCKS[columnKey] ? "col-pinned" : "col-metric");
      if (!isVisible) {
        th.classList.add("col-hidden");
        th.setAttribute("aria-hidden", "true");
      }
      if (column.sortable && isVisible) {
        th.classList.add("sortable");
        th.dataset.key = column.key;
        if (tierSort.key === column.key) {
          th.classList.add("is-sorted");
        }
        const indicator = document.createElement("span");
        indicator.className = "sort-indicator";
        indicator.innerHTML = `
          <span class="arrow ${tierSort.direction === "asc" && tierSort.key === column.key ? "active" : ""}">▲</span>
          <span class="arrow ${tierSort.direction === "desc" && tierSort.key === column.key ? "active" : ""}">▼</span>
        `;
        th.appendChild(indicator);
        th.addEventListener("click", () => {
          const key = column.key;
          if (tierSort.key === key) {
            tierSort.direction = tierSort.direction === "asc" ? "desc" : "asc";
          } else {
            tierSort.key = key;
            tierSort.direction = "desc";
          }
          renderTable(lastCandidates);
        });
      }
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    const tbody = document.createElement("tbody");
    table.appendChild(thead);
    table.appendChild(tbody);
    const visiblePinned = pinnedRows.slice();
    let visibleUnpinned = unpinnedRows.slice();
    if (!isExpanded) {
      const remainingSlots = Math.max(DEFAULT_VISIBLE_ROWS - pinnedRows.length, 0);
      visibleUnpinned = unpinnedRows.slice(0, remainingSlots);
    }

    const appendDividerRow = (label) => {
      const divider = document.createElement("tr");
      divider.className = "pinned-divider-row";
      const cell = document.createElement("td");
      cell.colSpan = activeColumns.length;
      cell.textContent = label;
      divider.appendChild(cell);
      tbody.appendChild(divider);
    };

    const appendRow = (row) => {
      const tr = document.createElement("tr");
      tr.dataset.ticker = row.ticker;
      tr.dataset.expiry = row.expiry;
      const tradeId = getTradeId(row);
      const isSelected = selectedTradeIds.has(tradeId);
      if (isSelected) {
        selectedTrades.set(tradeId, row);
      }
      tr.classList.toggle("selected", isSelected);
      activeColumns.forEach((columnKey) => {
        const column = TIER_COLUMNS[columnKey];
        if (!column) return;
        const isVisible = visibleColumns.has(columnKey);
        const td = document.createElement("td");
        td.classList.add(`col-${columnKey.replace(/[^a-z0-9]+/gi, "-")}`);
        td.classList.add(TIER_COLUMN_LOCKS[columnKey] ? "col-pinned" : "col-metric");
        if (!isVisible) {
          td.classList.add("col-hidden");
          td.setAttribute("aria-hidden", "true");
          td.innerHTML = "";
        } else {
          td.innerHTML = column.render(row, { isSelected, tradeId });
        }
        tr.appendChild(td);
      });
      tr.querySelector(".ticker-link").addEventListener("click", (event) => {
        event.stopPropagation();
        updateExplain(row);
        openModal();
      });
      const reviewButton = tr.querySelector("[data-trade-review]");
      if (reviewButton) {
        reviewButton.addEventListener("click", (event) => {
          event.stopPropagation();
          toggleTradeSelection(row);
        });
      }
      tbody.appendChild(tr);
    };

    if (pinModeEnabled && visiblePinned.length) {
      appendDividerRow("Pinned");
      visiblePinned.forEach(appendRow);
      if (visibleUnpinned.length) {
        appendDividerRow("All trades");
      }
    }
    visibleUnpinned.forEach(appendRow);

    const tableScroll = document.createElement("div");
    tableScroll.className = "tier-table-scroll";
    tableScroll.appendChild(table);
    block.appendChild(tableScroll);
    tierTable.appendChild(block);
  });

  renderTradeCards(candidates);
  updatePinControls();
}

function formatCurrency(value) {
  if (!Number.isFinite(value)) return "-";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatCurrencyAxis(value) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

function formatPercent(value) {
  if (value === null || value === undefined) return "-";
  return `${(value * 100).toFixed(1)}%`;
}

function formatLocalShort(value) {
  if (!value) return "-";
  const dateValue = new Date(value);
  if (Number.isNaN(dateValue.getTime())) return "-";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(dateValue);
}

function buildTraceTooltip(trace) {
  const items = trace
    .map((check) => {
      const statusClass = check.pass ? "pass" : "fail";
      const statusText = check.pass ? "Pass" : "Fail";
      return `
        <li>
          <span class="trace-tooltip-status ${statusClass}">${statusText}</span>
          <span class="trace-tooltip-label">${check.label}</span>
          <span class="trace-tooltip-detail">${check.detail}</span>
        </li>
      `;
    })
    .join("");
  return `
    <span class="trace-tooltip" role="tooltip">
      <span class="trace-tooltip-title">Check details</span>
      <ul>${items}</ul>
    </span>
  `;
}

function buildPnlSeries({
  spot,
  strike,
  creditPerShare,
  contracts = 1,
  multiplier = 100,
  points = 100,
  minFactor = 0.6,
  maxFactor = 1.4,
  minPrice,
  maxPrice,
}) {
  const fallbackMin = spot * minFactor;
  const fallbackMax = spot * maxFactor;
  let minS = Number.isFinite(minPrice) ? minPrice : fallbackMin;
  let maxS = Number.isFinite(maxPrice) ? maxPrice : fallbackMax;
  if (minS >= maxS) {
    minS = fallbackMin;
    maxS = fallbackMax;
  }
  const step = (maxS - minS) / (points - 1);
  const series = [];
  let minPnl = Infinity;
  let maxPnl = -Infinity;
  for (let i = 0; i < points; i += 1) {
    const price = minS + step * i;
    const intrinsic = Math.max(0, strike - price);
    const perSharePnl = creditPerShare - intrinsic;
    const totalPnl = perSharePnl * multiplier * contracts;
    minPnl = Math.min(minPnl, totalPnl);
    maxPnl = Math.max(maxPnl, totalPnl);
    series.push({ x: price, y: totalPnl });
  }
  const breakEven = strike - creditPerShare;
  const maxProfit = creditPerShare * multiplier * contracts;
  const worstLoss = -(strike - creditPerShare) * multiplier * contracts;
  const notional = strike * multiplier * contracts;
  return {
    series,
    spot,
    strike,
    multiplier,
    contracts,
    notional,
    minS,
    maxS,
    minPnl,
    maxPnl,
    breakEven,
    maxProfit,
    worstLoss,
  };
}

function getYAxisRange(payload, focusMode) {
  const { minPnl, maxPnl, maxProfit, notional } = payload;
  if (!focusMode) {
    const padding = Math.max(50, (maxPnl - minPnl) * 0.1);
    return { yMin: minPnl - padding, yMax: maxPnl + padding };
  }
  const profitBand = Math.max(1, Math.abs(maxProfit));
  const lossCap = -Math.max(profitBand * 2.5, (notional || 0) * 0.01, 200);
  const focusMin = Math.max(minPnl, lossCap);
  const focusMax = Math.max(maxPnl, Math.max(150, profitBand * 1.4));
  const padding = Math.max(20, (focusMax - focusMin) * 0.08);
  return { yMin: focusMin - padding, yMax: focusMax + padding };
}

function createPnlChart(canvas, payload, focusMode) {
  if (!canvas || !window.Chart || !payload) return;
  if (canvas._chart) {
    canvas._chart.destroy();
  }
  const {
    series,
    minS,
    maxS,
    minPnl,
    maxPnl,
    breakEven,
    maxProfit,
    worstLoss,
  } = payload;
  const { yMin, yMax } = getYAxisRange(payload, focusMode);
  const chart = new Chart(canvas.getContext("2d"), {
    type: "line",
    data: {
      datasets: [
        {
          label: "P&L",
          data: series,
          borderColor: "#86d8c8",
          backgroundColor: "rgba(134, 216, 200, 0.12)",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.25,
          fill: { target: { value: 0 } },
        },
        {
          label: "Breakeven",
          type: "scatter",
          data: [{ x: breakEven, y: 0 }],
          pointRadius: 4,
          pointHoverRadius: 5,
          backgroundColor: "#ffd579",
          borderColor: "#ffd579",
        },
        {
          label: "Spot",
          data: [
            { x: payload.spot, y: yMin },
            { x: payload.spot, y: yMax },
          ],
          borderColor: "rgba(255, 255, 255, 0.35)",
          borderDash: [6, 6],
          borderWidth: 1,
          pointRadius: 0,
        },
        {
          label: "Zero",
          data: [
            { x: minS, y: 0 },
            { x: maxS, y: 0 },
          ],
          borderColor: "rgba(255, 255, 255, 0.25)",
          borderWidth: 1,
          pointRadius: 0,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      interaction: { mode: "nearest", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => {
              if (!items.length) return "";
              return `S ${items[0].parsed.x.toFixed(2)}`;
            },
            label: (item) => `P&L ${formatCurrency(item.parsed.y)}`,
          },
        },
      },
      scales: {
        x: {
          type: "linear",
          grid: { color: "rgba(255, 255, 255, 0.06)" },
          ticks: {
            color: "#9aa4b2",
            callback: (value) => Number(value).toFixed(0),
          },
        },
        y: {
          min: yMin,
          max: yMax,
          grid: { color: "rgba(255, 255, 255, 0.06)" },
          ticks: {
            color: "#9aa4b2",
            callback: (value) => formatCurrencyAxis(Number(value)),
          },
        },
      },
    },
  });
  canvas._chart = chart;
  canvas.dataset.maxProfit = formatCurrency(maxProfit);
  canvas.dataset.worstLoss = formatCurrency(worstLoss);
}

function updatePnlStats(container, payload) {
  if (!container || !payload) return;
  const maxProfit = container.querySelector(".pnl-max-profit");
  const worstLoss = container.querySelector(".pnl-worst-loss");
  const breakeven = container.querySelector(".pnl-breakeven");
  if (maxProfit) maxProfit.textContent = formatCurrency(payload.maxProfit);
  if (worstLoss) worstLoss.textContent = formatCurrency(payload.worstLoss);
  if (breakeven) breakeven.textContent = payload.breakEven.toFixed(2);
}

function computePnlPayload(baseParams, viewState) {
  const ranges = {
    full: { minFactor: 0.6, maxFactor: 1.4 },
  };
  if (viewState.rangeMode === "focused") {
    const spot = baseParams.spot;
    const strike = baseParams.strike;
    const credit = Number.isFinite(baseParams.creditPerShare) ? baseParams.creditPerShare : 0;
    const anchorLow = Math.min(spot, strike);
    const anchorHigh = Math.max(spot, strike);
    const span = Math.max(spot * 0.06, credit * 6, strike * 0.03, 4);
    const minPrice = Math.max(1, anchorLow - span * 1.2);
    const maxPrice = anchorHigh + span * 1.3;
    return buildPnlSeries({
      ...baseParams,
      minPrice,
      maxPrice,
    });
  }
  const range = ranges[viewState.rangeMode] || ranges.full;
  return buildPnlSeries({
    ...baseParams,
    ...range,
  });
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function renderPnlOverlay() {
  if (!pnlOverlayPanel || !pnlOverlayChart || !pnlOverlayState.baseParams) return;
  const payload = computePnlPayload(pnlOverlayState.baseParams, {
    rangeMode: pnlOverlayState.rangeMode,
  });
  createPnlChart(pnlOverlayChart, payload, pnlOverlayState.rangeMode === "focused");
  updatePnlStats(pnlOverlayPanel, payload);
  const spotEl = pnlOverlayPanel.querySelector(".pnl-spot");
  if (spotEl) spotEl.textContent = payload.spot.toFixed(2);
}

function openPnlOverlay(item) {
  if (!pnlOverlay || !pnlOverlayPanel || !item) return;
  const credit = item.credit_est_usd || 0;
  const strike = item.strike || 0;
  const contracts = item.contracts ?? 1;
  const multiplier = item.multiplier ?? 100;
  const dte = item.dte ?? 0;
  const creditPerShare = credit / multiplier;
  const spot = item.underlying_now ?? 0;
  if (!spot || !strike) {
    showToast("P&L curve unavailable for this trade.");
    return;
  }

  pnlOverlayState.baseParams = {
    spot,
    strike,
    creditPerShare,
    contracts,
    multiplier,
  };
  pnlOverlayState.rangeMode = "focused";
  pnlOverlayState.spot = spot;

  if (pnlOverlayTitle) {
    pnlOverlayTitle.textContent = `${item.ticker} ${item.expiry}`;
  }
  if (pnlOverlaySubtitle) {
    pnlOverlaySubtitle.textContent = `Strike ${strike.toFixed(2)} · Credit ${formatCurrency(credit)} · DTE ${dte}`;
  }

  const rangeButtons = pnlOverlayPanel.querySelectorAll(".pnl-toggle-btn");
  rangeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.range === "focused");
  });

  pnlOverlay.classList.add("open");
  pnlOverlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  renderPnlOverlay();
  const closeBtn = pnlOverlayPanel.querySelector("[data-pnl-close]");
  activateFocusTrap(pnlOverlayPanel, closeBtn);
}

function closePnlOverlay() {
  if (!pnlOverlay) return;
  pnlOverlay.classList.remove("open");
  pnlOverlay.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
  pnlOverlayState.baseParams = null;
  releaseFocusTrap();
}

function openCompareDrawer() {
  if (!compareDrawer) return;
  compareDrawer.classList.add("open");
  compareDrawer.setAttribute("aria-hidden", "false");
  const panel = compareDrawer.querySelector(".compare-shell");
  const closeBtn = compareDrawer.querySelector(".compare-close");
  activateFocusTrap(panel, closeBtn);
}

function closeCompareDrawer() {
  if (!compareDrawer) return;
  compareDrawer.classList.remove("open");
  compareDrawer.setAttribute("aria-hidden", "true");
  releaseFocusTrap();
}

function buildCompareSnapshot(item) {
  const credit = item.credit_est_usd || 0;
  const strike = item.strike || 0;
  const multiplier = item.multiplier ?? 100;
  const creditPerShare = credit / multiplier;
  const breakEven = strike - creditPerShare;
  const maxLoss = strike * multiplier - credit;
  const rating = scoreCandidate(item);
  return {
    key: item.key,
    title: `${item.ticker} ${item.expiry}`,
    afterTax: item.after_tax_user ?? item["after_tax_est_%"] ?? 0,
    delta: item.delta,
    dte: item.dte,
    strike,
    spot: item.underlying_now,
    credit,
    breakEven,
    mid: item.mid,
    mark: item.mark,
    score: rating.score,
    yieldScore: rating.components.yield,
    wheelScore: rating.components.wheel,
    liquidityScore: rating.components.liquidity,
    techScore: rating.components.technicals,
    riskScore: rating.components.risk,
    maxLoss,
  };
}

function formatMaybe(value, formatter) {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  return formatter(value);
}

const COMPARE_METRICS = [
  { key: "afterTax", label: "After tax", format: (value) => `${value.toFixed(1)}%`, highlight: "max" },
  { key: "delta", label: "Delta", format: (value) => formatMaybe(value, (v) => v.toFixed(3)), highlight: "min" },
  { key: "dte", label: "DTE", format: (value) => formatMaybe(value, (v) => v), highlight: null },
  { key: "maxLoss", label: "Max loss", format: (value) => formatCurrency(value), highlight: "min" },
  { key: "strike", label: "Strike", format: (value) => formatMaybe(value, (v) => v.toFixed(2)), highlight: null },
  { key: "spot", label: "Spot", format: (value) => formatMaybe(value, (v) => v.toFixed(2)), highlight: null },
  { key: "credit", label: "Credit", format: (value) => formatCurrency(value), highlight: "max" },
  { key: "breakEven", label: "Break even", format: (value) => formatMaybe(value, (v) => v.toFixed(2)), highlight: null },
  { key: "mid", label: "Mid", format: (value) => formatMaybe(value, (v) => v.toFixed(2)), highlight: null },
  { key: "mark", label: "Mark", format: (value) => formatMaybe(value, (v) => v.toFixed(2)), highlight: null },
  { key: "score", label: "Score", format: (value) => formatMaybe(value, (v) => v.toFixed(1)), highlight: null },
  { key: "yieldScore", label: "Yield score", format: (value) => formatMaybe(value, (v) => v.toFixed(1)), highlight: null },
  { key: "wheelScore", label: "Wheel score", format: (value) => formatMaybe(value, (v) => Math.round(v)), highlight: "max" },
  { key: "liquidityScore", label: "Liquidity score", format: (value) => formatMaybe(value, (v) => Math.round(v)), highlight: "max" },
  { key: "techScore", label: "Tech score", format: (value) => formatMaybe(value, (v) => Math.round(v)), highlight: null },
  { key: "riskScore", label: "Risk score", format: (value) => formatMaybe(value, (v) => Math.round(v)), highlight: "min" },
];

function getBestCompareValue(rows, key, mode) {
  const values = rows
    .map((row) => row[key])
    .filter((value) => Number.isFinite(value));
  if (!values.length) return null;
  return mode === "min" ? Math.min(...values) : Math.max(...values);
}

function buildComparisonExportText(snapshots) {
  const header = ["Metric", ...snapshots.map((snap) => snap.title)];
  const rows = COMPARE_METRICS.map((metric) => [
    metric.label,
    ...snapshots.map((snap) => metric.format(snap[metric.key])),
  ]);
  return [header, ...rows].map((row) => row.join("\t")).join("\n");
}

function exportCompareSelection() {
  if (!compareState.length) {
    showToast("Select trades to compare.");
    return;
  }
  const snapshots = compareState.map(buildCompareSnapshot);
  const payload = buildComparisonExportText(snapshots);
  copyTextToClipboard(payload, "Comparison copied to clipboard.", "Unable to copy comparison.");
}

function renderCompareDrawer() {
  if (!compareGrid || !compareStatus) return;
  const count = compareState.length;
  if (count === 0) {
    compareStatus.textContent = "Select 2 to 4 trades to compare.";
    compareGrid.innerHTML = `<div class="compare-empty">No trades selected.</div>`;
    updateComparePageButton();
    return;
  }
  if (count === 1) {
    compareStatus.textContent = "1 trade selected. Select 1 to 3 more.";
  } else {
    compareStatus.textContent = `${count} trades selected`;
  }
  const snapshots = compareState.map(buildCompareSnapshot);
  const headerCells = snapshots.map((snap) => `
    <th>
      <div class="compare-col-header">
        <span>${snap.title}</span>
        <button class="compare-remove" type="button" data-compare-remove="${snap.key}">Remove</button>
      </div>
    </th>
  `).join("");
  const rows = COMPARE_METRICS.map((metric) => {
    const bestValue = metric.highlight ? getBestCompareValue(snapshots, metric.key, metric.highlight) : null;
    const cells = snapshots.map((snap) => {
      const rawValue = snap[metric.key];
      const isBest = metric.highlight
        && Number.isFinite(rawValue)
        && bestValue !== null
        && Math.abs(rawValue - bestValue) < 1e-6;
      const cellClass = isBest ? "compare-cell highlight" : "compare-cell";
      return `<td class="${cellClass}"><span>${metric.format(rawValue)}</span></td>`;
    }).join("");
    return `<tr><th>${metric.label}</th>${cells}</tr>`;
  }).join("");
  compareGrid.innerHTML = `
    <table class="compare-table">
      <thead>
        <tr>
          <th>Metric</th>
          ${headerCells}
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
  `;
  compareGrid.querySelectorAll("[data-compare-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      removeFromCompare(button.dataset.compareRemove);
    });
  });
  openCompareDrawer();
  updateComparePageButton();
}

function removeFromCompare(key) {
  const idx = compareState.findIndex((item) => item.key === key);
  if (idx >= 0) {
    const [removed] = compareState.splice(idx, 1);
    if (removed) {
      const tradeId = getTradeId(removed);
      if (selectedTradeIds.has(tradeId)) {
        removeTradeSelection(tradeId, removed);
        if (lastCandidates && lastCandidates.length) {
          renderTable(lastCandidates);
        }
      }
    }
    renderCompareDrawer();
    if (!compareState.length) {
      closeCompareDrawer();
    }
  }
}

function updateComparePageButton() {
  if (!compareSelectedBtn) return;
  compareSelectedBtn.disabled = selectedTradeIds.size < 2;
}

if (compareSelectedBtn) {
  compareSelectedBtn.addEventListener("click", () => {
    const selected = Array.from(selectedTradeIds)
      .map((tradeId) => selectedTrades.get(tradeId))
      .filter(Boolean);
    if (selected.length < 2) return;
    if (selected.length > 4) {
      showToast("Compare is limited to 4 trades. Remove trades to compare.");
      return;
    }
    compareState.length = 0;
    selected.forEach((item) => {
      const key = `${item.ticker}-${item.expiry}-${item.strike}`;
      compareState.push({ ...item, key });
    });
    renderCompareDrawer();
  });
}

function computeLiquidityScore(row) {
  const spread = row.spread_pct ?? 1;
  const oi = row.oi ?? 0;
  const spreadScore = clamp(1 - spread / 0.10, 0, 1);
  const oiScore = clamp(oi / 1000, 0, 1);
  return (spreadScore * 0.6 + oiScore * 0.4) * 100;
}

function computeTechnicalsScore(row) {
  let score = 50;
  if (row.underlying_now !== undefined && row.sma50 !== undefined) {
    score += row.underlying_now >= row.sma50 ? 15 : -10;
  }
  if (row.underlying_now !== undefined && row.sma200) {
    score += row.underlying_now >= row.sma200 ? 10 : -10;
  }
  if (row.rsi !== undefined) {
    if (row.rsi >= 35 && row.rsi <= 65) score += 15;
    if (row.rsi < 30 || row.rsi > 75) score -= 15;
  }
  if (row.macd_line !== undefined && row.macd_signal !== undefined) {
    score += row.macd_line >= row.macd_signal ? 10 : -10;
  }
  return clamp(score, 0, 100);
}

function scoreCandidate(row) {
  const afterTax = row.after_tax_user ?? row["after_tax_est_%"] ?? 0;
  const wheel = row.wheel_score ?? 50;
  const liquidity = computeLiquidityScore(row);
  const technicals = computeTechnicalsScore(row);
  const trendRisk = row.trend_risk ?? 0;

  const score =
    afterTax * 0.45 +
    wheel * 0.20 +
    liquidity * 0.15 +
    technicals * 0.10 -
    trendRisk * 0.10;

  return {
    score: Math.round(score * 10) / 10,
    components: {
      yield: afterTax,
      wheel,
      liquidity,
      technicals,
      risk: trendRisk,
    },
  };
}

function passesHardFilters(row) {
  const spread = row.spread_pct ?? 1;
  const oi = row.oi ?? 0;
  const dte = row.dte ?? 0;
  const delta = row.delta ?? 0;
  const trendRisk = row.trend_risk ?? 0;
  const wheelScore = row.wheel_score ?? 0;
  const earningsWithin7 = row.earnings_within_7_days === true;

  if (spread > 0.10) return false;
  if (oi < 200) return false;
  if (dte < 7 || dte > 15) return false;
  if (delta < 0.10 || delta > 0.25) return false;
  if (earningsWithin7) return false;
  if (trendRisk > 60 && wheelScore < 70) return false;
  return true;
}

function buildDecisionTrace(row) {
  const spread = row.spread_pct ?? 1;
  const oi = row.oi ?? 0;
  const dte = row.dte ?? 0;
  const delta = row.delta ?? 0;
  const trendRisk = row.trend_risk ?? 0;
  const wheelScore = row.wheel_score ?? 0;
  const earningsWithin7 = row.earnings_within_7_days === true;
  const trendFail = trendRisk > 60 && wheelScore < 70;
  const checks = [
    {
      label: "Earnings",
      pass: !earningsWithin7,
      detail: earningsWithin7 ? "Earnings within 7 days" : "No earnings in next 7 days",
    },
    {
      label: "Spread",
      pass: spread <= 0.10,
      detail: `Spread ${formatPercent(spread)} ${spread <= 0.10 ? "<= 10%" : "> 10%"}`,
    },
    {
      label: "OI",
      pass: oi >= 200,
      detail: `OI ${oi} ${oi >= 200 ? ">= 200" : "< 200"}`,
    },
    {
      label: "DTE",
      pass: dte >= 7 && dte <= 15,
      detail: `DTE ${dte} ${dte >= 7 && dte <= 15 ? "in 7-15" : "outside 7-15"}`,
    },
    {
      label: "Delta",
      pass: delta >= 0.10 && delta <= 0.25,
      detail: `Delta ${row.delta === null || row.delta === undefined ? "-" : row.delta.toFixed(3)} ${
        delta >= 0.10 && delta <= 0.25 ? "in 0.10-0.25" : "outside 0.10-0.25"
      }`,
    },
    {
      label: "Trend",
      pass: !trendFail,
      detail: trendFail
        ? `Trend ${Math.round(trendRisk)} > 60 and Wheel ${Math.round(wheelScore)} < 70`
        : `Trend ${Math.round(trendRisk)} / Wheel ${Math.round(wheelScore)} ok`,
    },
  ];
  return checks;
}

function updateExplain(row) {
  const credit = row.credit_est_usd || 0;
  const strike = row.strike || 0;
  const collateral = strike * 100;
  const breakEven = strike - credit / 100;
  const maxLoss = collateral - credit;
  const deltaText = row.delta === null || row.delta === undefined ? "-" : row.delta.toFixed(3);
  explainTitle.textContent = `${row.ticker} ${row.expiry}`;
  explainTier.textContent = row.tier || "-";
  explainPremium.textContent = formatCurrency(credit);
  explainCollateral.textContent = formatCurrency(collateral);
  explainBreakEven.textContent = breakEven.toFixed(2);
  explainMaxLoss.textContent = formatCurrency(maxLoss);
  explainReturn.textContent = `${row["after_tax_est_%"].toFixed(1)}%`;
  explainRisk.textContent = `${deltaText} / ${row.dte}d`;
  explainNote.textContent = `Mid ${row.mid.toFixed(2)} · Mark ${row.mark.toFixed(2)} · OI ${row.oi}`;
}

function openModal() {
  tradeModal.classList.add("open");
  tradeModal.setAttribute("aria-hidden", "false");
  const panel = tradeModal.querySelector(".modal-panel");
  const closeBtn = tradeModal.querySelector(".modal-close");
  activateFocusTrap(panel, closeBtn);
}

function closeModal() {
  tradeModal.classList.remove("open");
  tradeModal.setAttribute("aria-hidden", "true");
  releaseFocusTrap();
}

function renderTradeCards(candidates) {
  const pool = Array.isArray(candidates) ? candidates : [];
  const filtered = pool.filter(passesHardFilters);
  const scoredCandidates = filtered
    .map((row) => ({ row, rating: scoreCandidate(row) }))
    .sort((a, b) => b.rating.score - a.rating.score);
  const selectedEntries = Array.from(selectedTradeIds)
    .map((tradeId) => selectedTrades.get(tradeId))
    .filter(Boolean)
    .map((row) => ({ row, rating: scoreCandidate(row) }));
  renderSelectedSection(selectedEntries, scoredCandidates);
  updateTradeCardCounts(selectedEntries.length, 0);
  updateTradeSorterButton();
  updateComparePageButton();
}

function renderSelectedSection(entries, scoredCandidates) {
  if (!selectedCardsContainer) return;
  selectedCardsContainer.innerHTML = "";
  if (!entries.length) {
    if (selectedEmptyState) {
      const emptyText = selectedEmptyState.querySelector("p");
      if (emptyText) {
        if (piCandidates.length && !lastCandidates.length) {
          emptyText.textContent = "No trades meet your current filters. Loosen filters or open the Trade Sorter after adjusting.";
        } else {
          emptyText.textContent = "No trades selected yet. Run a scan or use the Trade Sorter to add cards.";
        }
      }
      selectedEmptyState.classList.add("visible");
    }
    return;
  }
  if (selectedEmptyState) selectedEmptyState.classList.remove("visible");
  const entryTickers = Array.from(new Set(entries.map((entry) => entry.row.ticker)));
  prefetchNewsForTickers(entryTickers);
  entries.forEach((entry) => {
    const item = entry.row;
    const rating = entry.rating;
    const alternatives = scoredCandidates
      .filter((alt) => alt.row && getTradeId(alt.row) !== getTradeId(item))
      .slice(0, 4)
      .map((alt) => alt.row);
    const credit = item.credit_est_usd || 0;
    const strike = item.strike || 0;
    const multiplier = item.multiplier ?? 100;
    const creditPerShare = credit / multiplier;
    const collateral = strike * multiplier;
    const breakEven = strike - creditPerShare;
    const maxLoss = collateral - credit;
    const spot = item.underlying_now || 0;
    const bufferValue = spot - strike;
    const bufferPct = spot ? (bufferValue / spot) * 100 : 0;
    const bufferText = `${bufferPct.toFixed(1)}%`;
    const bufferWarn = bufferValue < 0;
    const trace = buildDecisionTrace(item);
    const passCount = trace.filter((check) => check.pass).length;
    const failCount = trace.length - passCount;
    const traceTooltip = buildTraceTooltip(trace);
    const summaryLabel = failCount ? `Checks ${passCount}/${trace.length}` : "ALL CHECKS PASSED";
    const summaryClass = failCount ? "fail" : "pass";
    const summaryChip = `<span class="trace-chip ${summaryClass} has-tooltip" tabindex="0">${summaryLabel}${traceTooltip}</span>`;
    const card = document.createElement("article");
    card.className = "trade-card selected";
    const deltaText = item.delta === null || item.delta === undefined ? "-" : item.delta.toFixed(3);
    const tradeId = getTradeId(item);
    const meta = selectedTradeMeta.get(tradeId);
    const statusLabel =
      meta?.selected_source === "auto_pick"
        ? "Auto"
        : meta?.selected_source === "user_selected"
        ? "Selected"
        : null;
    const statusClass = meta?.selected_source === "auto_pick" ? "auto" : "selected";
    const afterTaxValue = item.after_tax_user ?? item["after_tax_est_%"] ?? 0;
    const detailsOpen = tradeDetailState.get(tradeId) === true;
    const tooltipScore = "Overall score blends yield, wheel, liquidity, technicals, and risk.";
    const tooltipWheel = "Higher means the wheel setup looks stronger.";
    const tooltipTech = "Higher means price action and momentum look healthier.";
    const tooltipRisk = "Higher means more trend risk.";
    const tooltipLiquidity = "Higher means tighter spreads and stronger open interest.";
    card.innerHTML = `
      <header>
        <div class="trade-header-stack">
          <div class="trade-title-row">
            <h3>${item.ticker} ${item.expiry}</h3>
            <button
              class="trade-remove-btn"
              type="button"
              data-trade-remove="${tradeId}"
              aria-label="Remove from cards"
              title="Remove from cards"
            >
              x
            </button>
          </div>
          <div class="trade-tags">
            <span class="tier-pill tier-pill-${item.tier}">${item.tier}</span>
            ${statusLabel ? `<span class="trade-badge ${statusClass}">${statusLabel}</span>` : ""}
          </div>
        </div>
      </header>
      <div class="trade-tier trade-decision">
        <div class="metric-block">
          <span class="metric-label">After Tax %</span>
          <strong class="metric-value metric-value-lg">${afterTaxValue.toFixed(1)}%</strong>
        </div>
        <div class="metric-block">
          <span class="metric-label">Delta</span>
          <strong class="metric-value metric-value-lg">${deltaText}</strong>
        </div>
        <div class="metric-block">
          <span class="metric-label">DTE</span>
          <strong class="metric-value metric-value-lg">${item.dte}</strong>
        </div>
      </div>
      <div class="trade-tier trade-context">
        <div class="metric-block">
          <span class="metric-label">Strike</span>
          <strong class="metric-value">${item.strike.toFixed(2)}</strong>
        </div>
        <div class="metric-block">
          <span class="metric-label">Spot</span>
          <strong class="metric-value">${item.underlying_now.toFixed(2)}</strong>
        </div>
        <div class="metric-block">
          <span class="metric-label">Buffer</span>
          <strong class="metric-value ${bufferWarn ? "metric-value-warn" : ""}">${bufferText}</strong>
        </div>
      </div>
      <div class="trade-tier trade-secondary">
        <div class="metric-block">
          <span class="metric-label">Credit</span>
          <strong class="metric-value">${formatCurrency(credit)}</strong>
        </div>
        <div class="metric-block">
          <span class="metric-label">Break even</span>
          <strong class="metric-value">${breakEven.toFixed(2)}</strong>
        </div>
        <div class="metric-block">
          <span class="metric-label">Mid</span>
          <strong class="metric-value">${item.mid.toFixed(2)}</strong>
        </div>
        <div class="metric-block">
          <span class="metric-label">Mark</span>
          <strong class="metric-value">${item.mark.toFixed(2)}</strong>
        </div>
        <div class="metric-block assignment-exposure">
          <span class="metric-label">Assignment exposure</span>
          <strong class="metric-value metric-value-sm">${formatCurrency(maxLoss)}</strong>
        </div>
      </div>
      <div class="trade-signals">
        <div class="trade-signals-summary">
          ${summaryChip}
          <button class="trade-toggle-btn" type="button" aria-expanded="${detailsOpen}">${detailsOpen ? "Hide details" : "Review details"}</button>
        </div>
        <div class="trade-details" aria-hidden="${!detailsOpen}">
          <div class="trade-detail-grid">
            <div class="metric-block">
              <span class="metric-label has-tooltip" tabindex="0">Score
                <span class="metric-tooltip" role="tooltip">${tooltipScore}</span>
              </span>
              <strong class="metric-value">${rating.score.toFixed(1)}</strong>
            </div>
            <div class="metric-block">
              <span class="metric-label">Yield</span>
              <strong class="metric-value">${rating.components.yield.toFixed(1)}</strong>
            </div>
            <div class="metric-block">
              <span class="metric-label has-tooltip" tabindex="0">Wheel
                <span class="metric-tooltip" role="tooltip">${tooltipWheel}</span>
              </span>
              <strong class="metric-value">${Math.round(rating.components.wheel)}</strong>
            </div>
            <div class="metric-block">
              <span class="metric-label has-tooltip" tabindex="0">Liquidity
                <span class="metric-tooltip" role="tooltip">${tooltipLiquidity}</span>
              </span>
              <strong class="metric-value">${Math.round(rating.components.liquidity)}</strong>
            </div>
            <div class="metric-block">
              <span class="metric-label has-tooltip" tabindex="0">Tech
                <span class="metric-tooltip" role="tooltip">${tooltipTech}</span>
              </span>
              <strong class="metric-value">${Math.round(rating.components.technicals)}</strong>
            </div>
            <div class="metric-block">
              <span class="metric-label has-tooltip" tabindex="0">Risk
                <span class="metric-tooltip" role="tooltip">${tooltipRisk}</span>
              </span>
              <strong class="metric-value">${Math.round(rating.components.risk)}</strong>
            </div>
          </div>
        </div>
      </div>
      <div class="trade-actions">
        <button class="trade-primary-btn" type="button">View P&amp;L</button>
        <button class="export-chatgpt-btn trade-tertiary-btn" type="button">
          Analyze with ChatGPT
        </button>
      </div>
    `;
    card.dataset.tradeId = tradeId;
    card.classList.toggle("details-open", detailsOpen);
    const removeBtn = card.querySelector(".trade-remove-btn");
    if (removeBtn) {
      removeBtn.addEventListener("click", () => {
        removeTradeSelection(tradeId);
        renderTable(lastCandidates);
      });
    }
    const chatBtn = card.querySelector(".export-chatgpt-btn");
    if (chatBtn) {
      chatBtn.addEventListener("click", () => {
        handleChatGptAction(item, alternatives, "selected");
      });
    }
    const primaryBtn = card.querySelector(".trade-primary-btn");
    if (primaryBtn) {
      primaryBtn.addEventListener("click", () => {
        openPnlOverlay(item);
      });
    }
    const toggleBtn = card.querySelector(".trade-toggle-btn");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        toggleTradeDetails(tradeId);
      });
    }
    selectedCardsContainer.appendChild(card);
  });
}

function toggleTradeDetails(tradeId) {
  const nextState = tradeDetailState.get(tradeId) !== true;
  const cards = tradeCards?.querySelectorAll(".trade-card") ?? [];
  cards.forEach((tradeCard) => {
    const tradeCardId = tradeCard.dataset.tradeId;
    if (tradeCardId) {
      tradeDetailState.set(tradeCardId, nextState);
    }
    tradeCard.classList.toggle("details-open", nextState);
    const toggleBtn = tradeCard.querySelector(".trade-toggle-btn");
    if (toggleBtn) {
      toggleBtn.textContent = nextState ? "Hide details" : "Review details";
      toggleBtn.setAttribute("aria-expanded", String(nextState));
    }
    const detailsEl = tradeCard.querySelector(".trade-details");
    if (detailsEl) {
      detailsEl.setAttribute("aria-hidden", String(!nextState));
    }
  });
}

function updateTradeCardCounts(selectedCount, suggestedCount) {
  if (selectedCountEl) {
    selectedCountEl.textContent = selectedCount;
  }
}

function updateTradeSorterButton() {
  if (!openTradeSorterBtn) return;
  const hasCandidates = rankedCandidates.length > 0;
  openTradeSorterBtn.disabled = !hasCandidates;
  openTradeSorterBtn.classList.toggle("is-disabled", !hasCandidates);
  if (!hasCandidates) {
    openTradeSorterBtn.setAttribute("aria-disabled", "true");
  } else {
    openTradeSorterBtn.removeAttribute("aria-disabled");
  }
}

function getTradeSorterQueue() {
  if (!rankedCandidates.length) return [];
  return rankedCandidates
    .map((entry) => entry.row)
    .filter((row) => {
      const tradeId = getTradeId(row);
      if (!tradeId) return false;
      if (selectedTradeIds.has(tradeId)) return false;
      return true;
    });
}

function buildSorterCard(row) {
  if (!row) return null;
  const tradeId = getTradeId(row);
  const deltaText = row.delta === null || row.delta === undefined ? "-" : row.delta.toFixed(3);
  const afterTaxValue = row.after_tax_user ?? row["after_tax_est_%"] ?? 0;
  const spot = row.underlying_now || 0;
  const bufferValue = spot - (row.strike || 0);
  const bufferPct = spot ? (bufferValue / spot) * 100 : 0;
  const bufferText = `${bufferPct.toFixed(1)}%`;
  const bufferWarn = bufferValue < 0;
  const trace = buildDecisionTrace(row);
  const passCount = trace.filter((check) => check.pass).length;
  const failCount = trace.length - passCount;
  const traceTooltip = buildTraceTooltip(trace);
  const summaryLabel = failCount ? `Checks ${passCount}/${trace.length}` : "ALL CHECKS PASSED";
  const summaryClass = failCount ? "fail" : "pass";
  const summaryChip = `<span class="trace-chip ${summaryClass} has-tooltip" tabindex="0">${summaryLabel}${traceTooltip}</span>`;
  const card = document.createElement("article");
  card.className = "trade-card sorter";
  card.dataset.tradeId = tradeId;
  card.innerHTML = `
    <header>
      <div class="trade-header-stack">
        <div class="trade-title-row">
          <h3>${row.ticker} ${row.expiry}</h3>
        </div>
        <div class="trade-tags">
          <span class="tier-pill tier-pill-${row.tier}">${row.tier}</span>
        </div>
      </div>
    </header>
    <div class="trade-tier trade-decision">
      <div class="metric-block">
        <span class="metric-label">After Tax %</span>
        <strong class="metric-value metric-value-lg">${afterTaxValue.toFixed(1)}%</strong>
      </div>
      <div class="metric-block">
        <span class="metric-label">Delta</span>
        <strong class="metric-value metric-value-lg">${deltaText}</strong>
      </div>
      <div class="metric-block">
        <span class="metric-label">DTE</span>
        <strong class="metric-value metric-value-lg">${row.dte}</strong>
      </div>
    </div>
    <div class="trade-tier trade-context">
      <div class="metric-block">
        <span class="metric-label">Strike</span>
        <strong class="metric-value">${(row.strike || 0).toFixed(2)}</strong>
      </div>
      <div class="metric-block">
        <span class="metric-label">Spot</span>
        <strong class="metric-value">${spot.toFixed(2)}</strong>
      </div>
      <div class="metric-block">
        <span class="metric-label">Buffer</span>
        <strong class="metric-value ${bufferWarn ? "metric-value-warn" : ""}">${bufferText}</strong>
      </div>
    </div>
    <div class="trade-signals">
      <div class="trade-signals-summary">
        ${summaryChip}
      </div>
    </div>
  `;
  return card;
}

function renderTradeSorterCandidate() {
  if (!tradeSorterCard) return;
  const total = tradeSorterQueue.length;
  const candidate = getCurrentSorterCandidate();
  if (tradeSorterCount) {
    tradeSorterCount.textContent = total
      ? `Candidate ${Math.min(tradeSorterIndex + 1, total)} of ${total}`
      : "Candidate 0 of 0";
  }
  tradeSorterCard.replaceChildren();
  if (!candidate) {
    if (tradeSorterEmpty) tradeSorterEmpty.hidden = false;
    if (tradeSorterStatus) {
      tradeSorterStatus.textContent = piCandidates.length && !lastCandidates.length
        ? "No trades meet your current filters. Adjust filters to unlock candidates."
        : "No more candidates to review. Loosen filters or rerun the scan to see more ideas.";
    }
    if (tradeSorterAcceptBtn) tradeSorterAcceptBtn.disabled = true;
    if (tradeSorterRejectBtn) tradeSorterRejectBtn.disabled = true;
    return;
  }
  if (tradeSorterEmpty) tradeSorterEmpty.hidden = true;
  if (tradeSorterStatus) {
    tradeSorterStatus.textContent = "Review candidates one by one. Accept adds to Selected Trades, reject skips to the next idea.";
  }
  const card = buildSorterCard(candidate);
  if (card) tradeSorterCard.appendChild(card);
  if (tradeSorterAcceptBtn) tradeSorterAcceptBtn.disabled = false;
  if (tradeSorterRejectBtn) tradeSorterRejectBtn.disabled = false;
}

function getCurrentSorterCandidate() {
  const total = tradeSorterQueue.length;
  while (tradeSorterIndex < total) {
    const row = tradeSorterQueue[tradeSorterIndex];
    const tradeId = getTradeId(row);
    if (!tradeId || selectedTradeIds.has(tradeId) || tradeSorterRejected.has(tradeId)) {
      tradeSorterIndex += 1;
      continue;
    }
    return row;
  }
  return null;
}

function openTradeSorter() {
  if (!tradeSorterOverlay) return;
  tradeSorterQueue = getTradeSorterQueue();
  tradeSorterIndex = 0;
  tradeSorterRejected.clear();
  tradeSorterOverlay.classList.add("open");
  tradeSorterOverlay.setAttribute("aria-hidden", "false");
  renderTradeSorterCandidate();
  activateFocusTrap(tradeSorterPanel || tradeSorterOverlay, tradeSorterAcceptBtn || tradeSorterPanel || tradeSorterOverlay);
}

function closeTradeSorter() {
  if (!tradeSorterOverlay) return;
  tradeSorterOverlay.classList.remove("open");
  tradeSorterOverlay.setAttribute("aria-hidden", "true");
  releaseFocusTrap();
}

function handleChatGptAction(item, alternatives, status) {
  const tickersForNews = [item.ticker, ...alternatives.map((alt) => alt.ticker)].filter(Boolean);
  const mergedHeadlines = [];
  tickersForNews.forEach((ticker) => {
    const items = newsCache[ticker] || [];
    items.forEach((headline) => {
      mergedHeadlines.push({ ticker, ...headline });
    });
  });
  const prompt = buildChatGptPrompt(
    item,
    alternatives,
    mergedHeadlines.slice(0, 5),
    {
      market_status: piStatus.textContent,
      last_cache_update: piCacheUpdated.textContent,
    },
    status
  );
  let copied = false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = prompt;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    copied = document.execCommand("copy");
    textarea.remove();
  } catch (err) {
    copied = false;
  }
  if (!copied && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(prompt).then(() => {
      showToast("Prompt copied. Paste into ChatGPT.");
    }).catch(() => {
      showToast("Unable to copy prompt.");
    });
  } else {
    showToast(copied ? "Prompt copied. Paste into ChatGPT." : "Unable to copy prompt.");
  }
  const newTab = window.open("https://chatgpt.com/", "_blank", "noopener");
  if (newTab) {
    newTab.focus();
  }
  tickersForNews.forEach((ticker) => {
    if (newsCache[ticker]) return;
    fetch(`/api/news?ticker=${encodeURIComponent(ticker)}`)
      .then((resp) => (resp.ok ? resp.json() : null))
      .then((data) => {
        if (data && data.headlines) {
          newsCache[ticker] = data.headlines;
        }
      })
      .catch(() => {});
  });
}

async function runScan({ tickers = [] } = {}) {
  if (runScanInFlight) return;
  runScanInFlight = true;
  resetSuggestedDismissals();
  try {
    const sanitizedTickers = tickers.map((t) => t.trim().toUpperCase()).filter(Boolean);
    localStorage.setItem("cspTickers", sanitizedTickers.join(", "));
    if (sanitizedTickers.length) {
      await fetchChainsForTickers(sanitizedTickers);
    }
  } finally {
    runScanInFlight = false;
    updateFiltersApplyState();
  }
}

window.runCspScan = runScan;
window.openFiltersDrawer = openFiltersDrawer;

if (copyTierTableButton) {
  copyTierTableButton.addEventListener("click", () => {
    const text = buildTierTableCopy(lastCandidates);
    copyToClipboard(text, copyTierTableButton);
  });
}

if (copyPiTableButton) {
  copyPiTableButton.addEventListener("click", () => {
    const text = buildPiTableCopy(piCandidates);
    copyToClipboard(text, copyPiTableButton);
  });
}

if (copyPiRawButton) {
  copyPiRawButton.addEventListener("click", () => {
    const text = piRaw.textContent || "";
    copyToClipboard(text, copyPiRawButton);
  });
}

if (pnlOverlayPanel) {
  const rangeButtons = pnlOverlayPanel.querySelectorAll(".pnl-toggle-btn");

  rangeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      rangeButtons.forEach((btn) => btn.classList.remove("active"));
      button.classList.add("active");
      pnlOverlayState.rangeMode = button.dataset.range;
      renderPnlOverlay();
    });
  });
}

window.addEventListener("load", () => {
  filtersToggleBtn = document.getElementById("filtersToggleBtn");
  filterCountEl = document.getElementById("filterCount");
  const savedFilters = loadSavedFilterSettings();
  if (savedFilters) {
    appliedFilters = savedFilters;
    draftFilters = { ...appliedFilters };
  }
  updateFilterInputsFromDraft();
  updateFilterCount();
  updateFilterChips();
  updatePresetState();
  updateFiltersApplyState();
  const savedTickers = localStorage.getItem("selectedTickers") || localStorage.getItem("cspTickers");
  const tickers = (savedTickers || "")
    .split(",")
    .map((t) => t.trim().toUpperCase())
    .filter(Boolean);
  if (tickers.length) {
    fetchChainsForTickers(tickers);
  }
  updateMarketBanner();
  if (marketBanner && marketBanner.isConnected) {
    setInterval(updateMarketBanner, 60000);
  }
});

const FILTER_CHIP_DEFINITIONS = [
  { id: "deltaMin", label: "Delta min", format: (filters) => Number(filters.deltaMin).toFixed(2) },
  { id: "deltaMax", label: "Delta max", format: (filters) => Number(filters.deltaMax).toFixed(2) },
  { id: "dteMin", label: "DTE min", format: (filters) => `${Number(filters.dteMin)}d` },
  { id: "dteMax", label: "DTE max", format: (filters) => `${Number(filters.dteMax)}d` },
  { id: "minCredit", label: "Min credit", format: (filters) => formatCurrency(filters.minCredit) },
  { id: "minAfterTax", label: "Min after-tax", format: (filters) => `${Number(filters.minAfterTax).toFixed(1)}%` },
  { id: "minOi", label: "Min OI", format: (filters) => Number(filters.minOi).toLocaleString("en-US") },
  { id: "maxSpread", label: "Max spread", format: (filters) => formatPercent(filters.maxSpread) },
  { id: "taxRate", label: "Tax rate", format: (filters) => `${(filters.taxRate * 100).toFixed(0)}%` },
  { id: "maxCollateral", label: "Max collateral", format: (filters) => formatCurrency(filters.maxCollateral) },
];

function formatCompactNumber(value, decimals = 2) {
  return Number(value).toFixed(decimals).replace(/\.?0+$/, "");
}

function formatCompactPercent(value, decimals = 1) {
  return `${formatCompactNumber(value, decimals)}%`;
}

function buildChipText(filters, id) {
  const delta = "Δ";
  switch (id) {
    case "deltaMin":
      return `${delta} ≥ ${formatCompactNumber(filters.deltaMin, 2)}`;
    case "deltaMax":
      return `${delta} ≤ ${formatCompactNumber(filters.deltaMax, 2)}`;
    case "dteMin":
      return `DTE ≥ ${Math.round(filters.dteMin)}`;
    case "dteMax":
      return `DTE ≤ ${Math.round(filters.dteMax)}`;
    case "minAfterTax":
      return `After-tax ≥ ${formatCompactPercent(filters.minAfterTax, 1)}`;
    case "minOi":
      return `OI ≥ ${Number(filters.minOi).toLocaleString("en-US")}`;
    case "maxSpread":
      return `Spread ≤ ${formatCompactPercent(filters.maxSpread * 100, 1)}`;
    case "minCredit":
      return `Credit ≥ ${formatCurrency(filters.minCredit)}`;
    case "maxCollateral":
      return `Collateral ≤ ${formatCurrency(filters.maxCollateral)}`;
    case "taxRate":
      return `Tax ${formatCompactPercent(filters.taxRate * 100, 0)}`;
    default:
      return "";
  }
}

function countActiveFilters(filters) {
  const tolerance = 1e-6;
  let active = 0;
  FILTER_CHIP_DEFINITIONS.forEach((spec) => {
    const current = Number(filters[spec.id]);
    const baseline = Number(DEFAULT_FILTERS[spec.id]);
    if (Number.isFinite(current) && Math.abs(current - baseline) > tolerance) {
      active += 1;
    }
  });
  if (filters.tier !== DEFAULT_FILTERS.tier) {
    active += 1;
  }
  return active;
}

function updateFilterCount() {
  if (!filterCountEl) {
    filterCountEl = document.getElementById("filterCount");
  }
  if (!filterCountEl) {
    if (!filterCountRetryScheduled) {
      filterCountRetryScheduled = true;
      requestAnimationFrame(() => {
        filterCountRetryScheduled = false;
        updateFilterCount();
      });
    }
    return;
  }
  const active = countActiveFilters(appliedFilters);
  if (active > 0) {
    filterCountEl.textContent = `${active}/${FILTER_TOTAL}`;
    filtersToggleBtn?.classList.add("is-active");
  } else {
    filterCountEl.textContent = "";
    filtersToggleBtn?.classList.remove("is-active");
  }
}

function hasPendingFilterChanges() {
  const tolerance = 1e-6;
  const keys = Object.keys(DEFAULT_FILTERS);
  for (const key of keys) {
    const draftValue = draftFilters[key];
    const appliedValue = appliedFilters[key];
    if (typeof draftValue === "string" || typeof appliedValue === "string") {
      if (draftValue !== appliedValue) return true;
      continue;
    }
    const draftNum = Number(draftValue);
    const appliedNum = Number(appliedValue);
    if (Number.isFinite(draftNum) && Number.isFinite(appliedNum)) {
      if (Math.abs(draftNum - appliedNum) > tolerance) return true;
    } else if (draftValue !== appliedValue) {
      return true;
    }
  }
  return false;
}

function updateFiltersApplyState() {
  if (filtersApplyBtn) {
    const pending = hasPendingFilterChanges();
    filtersApplyBtn.disabled = runScanInFlight || !pending;
    if (filtersUnsaved) {
      filtersUnsaved.hidden = !pending;
    }
  }
}

function updateFilterChips(useDraft = false) {
  if (!filterChipsEl) return;
  const filters = useDraft ? draftFilters : appliedFilters;
  filterChipsEl.replaceChildren();
  const chips = [];
  FILTER_CHIP_DEFINITIONS.forEach((spec) => {
    const current = filters[spec.id];
    const baseline = DEFAULT_FILTERS[spec.id];
    if (!Number.isFinite(current) && !Number.isFinite(baseline)) return;
    if (Number.isFinite(current) && Math.abs(current - baseline) > 1e-6) {
      const compactText = buildChipText(filters, spec.id);
      chips.push({
        id: spec.id,
        text: compactText || `${spec.label} ${spec.format(filters)}`,
      });
    }
  });
  if (filters.tier !== DEFAULT_FILTERS.tier) {
    const tierValue = filters.tier || DEFAULT_FILTERS.tier;
    const tierLabel = tierValue.charAt(0).toUpperCase() + tierValue.slice(1);
    chips.push({ id: "tier", text: `Tier: ${tierLabel}` });
  }
  if (!chips.length) {
    const placeholder = document.createElement("span");
    placeholder.className = "filter-placeholder";
    placeholder.textContent = "No filters applied";
    filterChipsEl.appendChild(placeholder);
    return;
  }
  chips.forEach((chip) => {
    const chipEl = document.createElement("span");
    chipEl.className = "filter-chip";
    const labelEl = document.createElement("span");
    labelEl.className = "filter-chip-text";
    labelEl.textContent = chip.text;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "X";
    button.setAttribute("aria-label", `Remove ${chip.text} filter`);
    button.dataset.filterClear = chip.id;
    chipEl.append(labelEl, button);
    filterChipsEl.appendChild(chipEl);
  });
}

const updatePresetState = () => {
  if (!presetButtons.length) return;
  const matchedPreset = Object.entries(PRESET_VALUES).find(([, preset]) => {
    const tierMatch = preset.tier ? appliedFilters.tier === preset.tier : true;
    if (!tierMatch) return false;
    return Object.entries(preset).every(([key, value]) => {
      if (key === "tier") return true;
      const current = appliedFilters[key];
      return Number(current) === Number(value);
    });
  })?.[0];
  presetButtons.forEach((button) => {
    const isActive = button.dataset.preset === matchedPreset;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
};

function applyPreset(presetName) {
  const preset = PRESET_VALUES[presetName];
  if (!preset) return;
  Object.entries(preset).forEach(([key, value]) => {
    if (key === "tier") {
      draftFilters.tier = value;
      setTierValue(value);
      return;
    }
    const input = presetInputsMap[key];
    if (input !== undefined) {
      input.value = value;
      updateDraftFromInput(input);
    }
  });
  updateFilterChips(true);
  updateFiltersApplyState();
}

filterInputs.forEach((input) => {
  input.addEventListener("input", () => {
    handleDraftInputChange(input);
  });
});

tierFilterInputs.forEach((input) => {
  input.addEventListener("change", () => {
    draftFilters.tier = input.value;
    updateFilterChips(true);
    if (filtersApplyBtn && !runScanInFlight) {
      filtersApplyBtn.disabled = false;
    }
  });
});

presetButtons.forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    applyPreset(button.dataset.preset);
  });
});

if (filtersResetBtn) {
  filtersResetBtn.addEventListener("click", (event) => {
    event.preventDefault();
    resetFilters({ apply: false });
    updateFiltersApplyState();
  });
}

if (filtersDrawerClose) {
  filtersDrawerClose.addEventListener("click", () => {
    closeFiltersDrawer();
  });
}

if (filtersDrawerBackdrop) {
  filtersDrawerBackdrop.addEventListener("click", () => {
    closeFiltersDrawer();
  });
}

if (filtersApplyBtn) {
  filtersApplyBtn.addEventListener("click", () => {
    if (runScanInFlight) return;
    applyFilters();
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && filtersDrawer?.classList.contains("open")) {
    closeFiltersDrawer();
  }
  if (event.key === "Escape" && tradeSorterOverlay?.classList.contains("open")) {
    closeTradeSorter();
  }
});

if (filterChipsEl) {
  filterChipsEl.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter-clear]");
    if (!button) return;
    const filterId = button.dataset.filterClear;
    if (filterId) {
      clearDraftFilter(filterId);
    }
  });
}

if (openTradeSorterBtn) {
  openTradeSorterBtn.addEventListener("click", () => {
    openTradeSorter();
  });
}

if (tradeSorterOverlay) {
  tradeSorterOverlay.addEventListener("click", (event) => {
    if (event.target.matches("[data-sorter-close]")) {
      closeTradeSorter();
    }
  });
}

if (tradeSorterAcceptBtn) {
  tradeSorterAcceptBtn.addEventListener("click", () => {
    const candidate = getCurrentSorterCandidate();
    if (!candidate) return;
    addTradeSelection(candidate, { source: "user_selected", silent: true });
    showToast({
      text: `Added ${candidate.ticker} ${candidate.strike.toFixed(2)} ${candidate.expiry} to Selected Trades`,
      duration: 2200,
    });
    renderTradeCards(lastCandidates);
    renderTable(lastCandidates);
    tradeSorterIndex += 1;
    renderTradeSorterCandidate();
  });
}

if (tradeSorterRejectBtn) {
  tradeSorterRejectBtn.addEventListener("click", () => {
    const candidate = getCurrentSorterCandidate();
    if (!candidate) return;
    const tradeId = getTradeId(candidate);
    if (tradeId) tradeSorterRejected.add(tradeId);
    tradeSorterIndex += 1;
    renderTradeSorterCandidate();
  });
}

function persistFilterSettings() {
  if (!window.localStorage) return;
  localStorage.setItem("cspSettings", JSON.stringify(appliedFilters));
}

function loadSavedFilterSettings() {
  if (!window.localStorage) return null;
  try {
    const raw = localStorage.getItem("cspSettings");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeStoredFilters(parsed);
  } catch (err) {
    return null;
  }
}

function applyFilters({ skipRefresh = false } = {}) {
  appliedFilters = { ...draftFilters };
  persistFilterSettings();
  updateFilterCount();
  updateFilterChips();
  updatePresetState();
  updateFilterInputsFromDraft();
  updateFiltersApplyState();
  if (!skipRefresh) {
    updateMainFromCandidates(piCandidates);
  }
  closeFiltersDrawer();
}

function resetFilters({ apply = false } = {}) {
  draftFilters = { ...DEFAULT_FILTERS };
  updateFilterInputsFromDraft();
  updateFilterChips(true);
  updateFiltersApplyState();
  if (apply) {
    applyFilters();
  }
}

function clearDraftFilter(filterId) {
  if (!filterId) return;
  if (filterId === "tier") {
    draftFilters = { ...draftFilters, tier: DEFAULT_FILTERS.tier };
    setTierValue(draftFilters.tier);
  } else if (draftFilters.hasOwnProperty(filterId)) {
    draftFilters = { ...draftFilters, [filterId]: DEFAULT_FILTERS[filterId] };
    const input = document.getElementById(filterId);
    if (input) {
      input.value = formatFilterInputValue(filterId, draftFilters[filterId]);
    }
  }
  updateFilterChips(true);
  updateFiltersApplyState();
}

function handleDraftInputChange(input) {
  updateDraftFromInput(input);
  updateFilterChips(true);
  updateFiltersApplyState();
}

function openFiltersDrawer() {
  if (!filtersDrawer) return;
  if (!filtersToggleBtn) {
    filtersToggleBtn = document.getElementById("filtersToggleBtn");
  }
  if (filtersDrawerBackdrop) {
    filtersDrawerBackdrop.hidden = false;
  }
  filtersDrawerBackdrop?.classList.add("visible");
  filtersDrawer.classList.add("open");
  filtersDrawer.setAttribute("aria-hidden", "false");
  if (filtersToggleBtn) {
    filtersToggleBtn.setAttribute("aria-expanded", "true");
  }
  draftFilters = { ...appliedFilters };
  updateFilterInputsFromDraft();
  updateFilterChips(true);
  updateFiltersApplyState();
  activateFocusTrap(filtersDrawer, filtersDrawerClose || filtersDrawer);
}

function closeFiltersDrawer() {
  if (!filtersDrawer) return;
  if (!filtersToggleBtn) {
    filtersToggleBtn = document.getElementById("filtersToggleBtn");
  }
  filtersDrawerBackdrop?.classList.remove("visible");
  if (filtersDrawerBackdrop) {
    filtersDrawerBackdrop.hidden = true;
  }
  filtersDrawer.classList.remove("open");
  filtersDrawer.setAttribute("aria-hidden", "true");
  if (filtersToggleBtn) {
    filtersToggleBtn.setAttribute("aria-expanded", "false");
  }
  releaseFocusTrap();
  updateFilterChips();
}

tradeModal.addEventListener("click", (event) => {
  if (event.target.matches("[data-close]")) {
    closeModal();
  }
});

document.querySelectorAll("[data-close]").forEach((btn) => {
  btn.addEventListener("click", closeModal);
});

if (pnlOverlay) {
  pnlOverlay.addEventListener("click", (event) => {
    if (event.target.matches("[data-pnl-close]")) {
      closePnlOverlay();
    }
  });
  pnlOverlay.querySelectorAll("[data-pnl-close]").forEach((btn) => {
    btn.addEventListener("click", closePnlOverlay);
  });
}

if (compareDrawer) {
  compareDrawer.addEventListener("click", (event) => {
    if (event.target.closest(".compare-close")) {
      closeCompareDrawer();
    }
    if (event.target.closest(".compare-export")) {
      exportCompareSelection();
    }
    if (event.target.closest(".compare-clear")) {
      compareState.length = 0;
      clearTradeSelections();
      renderCompareDrawer();
      closeCompareDrawer();
    }
  });
}

if (tierColumnsBtn && tierColumnsPanel) {
  tierColumnsBtn.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    setTierColumnsPanelOpen(tierColumnsPanel.hidden);
  });
}

if (tierColumnsReset) {
  tierColumnsReset.addEventListener("click", (event) => {
    event.preventDefault();
    setTierColumnState({ order: TIER_COLUMN_DEFAULT_ORDER, visible: TIER_COLUMN_DEFAULT_ORDER });
  });
}

if (tierColumnsPresetButtons.length) {
  tierColumnsPresetButtons.forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      applyTierPreset(button.dataset.tierPreset);
    });
  });
}

document.addEventListener("click", handleTierColumnsClickOutside);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeModal();
    closePnlOverlay();
    closeCompareDrawer();
    setTierColumnsPanelOpen(false);
  }
});
