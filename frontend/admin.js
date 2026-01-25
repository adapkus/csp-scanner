const adminStatus = document.getElementById("adminStatus");
const adminUpdatedLocal = document.getElementById("adminUpdatedLocal");
const adminStaleBadge = document.getElementById("adminStaleBadge");
const adminTotal = document.getElementById("adminTotal");
const adminDevice = document.getElementById("adminDevice");
const adminUpdated = document.getElementById("adminUpdated");
const adminMarket = document.getElementById("adminMarket");
const adminMode = document.getElementById("adminMode");
const adminVix = document.getElementById("adminVix");
const adminRegime = document.getElementById("adminRegime");
const adminTickersCount = document.getElementById("adminTickersCount");
const adminChainsCount = document.getElementById("adminChainsCount");
const adminCacheUpdated = document.getElementById("adminCacheUpdated");
const adminStaleCount = document.getElementById("adminStaleCount");
const adminTickerStatus = document.getElementById("adminTickerStatus");
const adminRaw = document.getElementById("adminRaw");
const adminCopyRaw = document.getElementById("adminCopyRaw");
const adminRefresh = document.getElementById("adminRefresh");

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

function updateCacheStatus(data) {
  if (!data) return;
  const tickers = data.tickers_cached || [];
  const staleMap = data.stale_by_ticker || {};
  const anyStale = Object.values(staleMap).some(Boolean);
  const marketOpen = isMarketOpenNy();

  if (adminStatus) {
    const latestScan = data.last_update_utc ? formatLocalShort(data.last_update_utc) : "No scans yet";
    const headline = marketOpen ? "Market open" : "Market closed";
    adminStatus.innerHTML = `
      <span class="pi-status-text">Latest scan: ${latestScan}</span>
      <span class="pi-status-chip">${headline}</span>
    `;
  }

  if (adminUpdatedLocal) {
    adminUpdatedLocal.textContent = data.last_update_utc
      ? `Last update: ${new Date(data.last_update_utc).toLocaleString()}`
      : "Last update: -";
  }
  if (adminStaleBadge) adminStaleBadge.hidden = !anyStale;
  if (adminTotal) adminTotal.textContent = data.chains_cached_count ?? 0;
  if (adminUpdated) adminUpdated.textContent = data.last_update_utc || "-";
  if (adminCacheUpdated) adminCacheUpdated.textContent = data.last_update_utc || "-";
  if (adminTickersCount) adminTickersCount.textContent = tickers.length;
  if (adminChainsCount) adminChainsCount.textContent = data.chains_cached_count || 0;
  if (adminStaleCount) adminStaleCount.textContent = Object.values(staleMap).filter(Boolean).length;

  if (adminTickerStatus) {
    if (!tickers.length) {
      adminTickerStatus.textContent = "No tickers yet.";
    } else {
      adminTickerStatus.innerHTML = tickers
        .map((ticker) => {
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
        })
        .join("");
    }
  }
}

function updateLatestPayload(data) {
  if (!data) return;
  const payload = data.payload || {};
  if (adminDevice) adminDevice.textContent = data.device_id || payload.device_id || "-";
  if (adminUpdated) adminUpdated.textContent = data.last_update_utc || payload.last_update_utc || "-";
  if (adminMarket) adminMarket.textContent = payload.market_status || "-";
  if (adminMode) adminMode.textContent = payload.mode || "latest scan";
  if (adminVix) adminVix.textContent = payload.vix ?? "-";
  if (adminRegime) adminRegime.textContent = payload.regime ?? "-";
  if (adminRaw) adminRaw.textContent = JSON.stringify(data, null, 2);
}

async function fetchCacheStatus() {
  const resp = await fetch("/api/cache/status");
  if (!resp.ok) throw new Error(`status ${resp.status}`);
  const data = await resp.json();
  updateCacheStatus(data);
  return data;
}

async function fetchLatestScan() {
  const resp = await fetch("/api/pi-latest");
  if (!resp.ok) throw new Error(`status ${resp.status}`);
  const data = await resp.json();
  updateLatestPayload(data);
  return data;
}

async function refreshAdmin() {
  try {
    await Promise.all([fetchCacheStatus(), fetchLatestScan()]);
  } catch (err) {
    if (adminStatus) adminStatus.textContent = `Error loading audit data: ${err.message}`;
  }
}

if (adminCopyRaw) {
  adminCopyRaw.addEventListener("click", async () => {
    if (!adminRaw || !adminRaw.textContent) return;
    try {
      await navigator.clipboard.writeText(adminRaw.textContent);
      adminCopyRaw.textContent = "Copied";
      setTimeout(() => (adminCopyRaw.textContent = "Copy JSON"), 1200);
    } catch (err) {
      adminCopyRaw.textContent = "Copy failed";
      setTimeout(() => (adminCopyRaw.textContent = "Copy JSON"), 1200);
    }
  });
}

if (adminRefresh) {
  adminRefresh.addEventListener("click", () => {
    refreshAdmin();
  });
}

refreshAdmin();
setInterval(refreshAdmin, 30000);
