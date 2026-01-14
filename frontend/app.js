const runButton = document.getElementById("runScan");
const tickersInput = document.getElementById("tickers");
const statusEl = document.getElementById("status");
const totalCount = document.getElementById("totalCount");
const coreCount = document.getElementById("coreCount");
const hybridCount = document.getElementById("hybridCount");
const aggressiveCount = document.getElementById("aggressiveCount");
const scanFeed = document.getElementById("scanFeed");
const tierTable = document.getElementById("tierTable");

const tierOrder = ["core", "hybrid", "aggressive"];

function formatScanLine(scan) {
  return `=== Scanning ${scan.ticker} === Spot(now): ${scan.spot.toFixed(2)} (source: ${scan.spot_source}) | ` +
    `RSI: ${scan.rsi.toFixed(1)}, MACD: ${scan.macd_line.toFixed(2)}/${scan.macd_signal.toFixed(2)}, ` +
    `EMA20: ${scan.ema20.toFixed(2)}, SMA50: ${scan.sma50.toFixed(2)}, ` +
    `SMA200: ${scan.sma200.toFixed(2)}, VolRank: ${scan.vol_rank.toFixed(1)}`;
}

function groupByTier(candidates) {
  return candidates.reduce((acc, row) => {
    acc[row.tier] = acc[row.tier] || [];
    acc[row.tier].push(row);
    return acc;
  }, {});
}

function renderSummary(summary) {
  totalCount.textContent = summary.total_candidates || 0;
  coreCount.textContent = summary.by_tier?.core || 0;
  hybridCount.textContent = summary.by_tier?.hybrid || 0;
  aggressiveCount.textContent = summary.by_tier?.aggressive || 0;
}

function renderScans(scans) {
  scanFeed.innerHTML = "";
  scans.forEach((scan, index) => {
    const div = document.createElement("div");
    div.className = "scan-item";
    div.style.animation = `fadeInUp 0.4s ease ${index * 0.05}s both`;
    div.textContent = formatScanLine(scan);
    scanFeed.appendChild(div);
  });
}

function renderTable(candidates) {
  tierTable.innerHTML = "";
  const grouped = groupByTier(candidates);

  tierOrder.forEach((tier) => {
    if (!grouped[tier] || grouped[tier].length === 0) {
      return;
    }
    const block = document.createElement("div");
    block.className = "tier-block";

    const title = document.createElement("h3");
    title.textContent = tier;
    block.appendChild(title);

    const table = document.createElement("table");
    table.innerHTML = `
      <thead>
        <tr>
          <th>Ticker</th>
          <th>Expiry</th>
          <th>DTE</th>
          <th>Strike</th>
          <th>Spot</th>
          <th>Delta</th>
          <th>After Tax %</th>
          <th>Credit $</th>
          <th>Mid</th>
          <th>Mark</th>
          <th>OI</th>
        </tr>
      </thead>
      <tbody></tbody>
    `;

    const tbody = table.querySelector("tbody");
    grouped[tier].forEach((row) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${row.ticker}</td>
        <td>${row.expiry}</td>
        <td>${row.dte}</td>
        <td>${row.strike.toFixed(2)}</td>
        <td>${row.underlying_now.toFixed(2)}</td>
        <td>${row.delta.toFixed(3)}</td>
        <td>${row["after_tax_est_%"].toFixed(1)}</td>
        <td>${row.credit_est_usd.toFixed(2)}</td>
        <td>${row.mid.toFixed(2)}</td>
        <td>${row.mark.toFixed(2)}</td>
        <td>${row.oi}</td>
      `;
      tbody.appendChild(tr);
    });

    block.appendChild(table);
    tierTable.appendChild(block);
  });
}

async function runScan() {
  const tickers = tickersInput.value.split(",").map((t) => t.trim()).filter(Boolean);

  runButton.disabled = true;
  statusEl.textContent = "Running scan...";

  try {
    const response = await fetch("/api/csp/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tickers }),
    });

    if (!response.ok) {
      throw new Error(`Request failed (${response.status})`);
    }

    const data = await response.json();
    statusEl.textContent = `Completed at ${new Date().toLocaleTimeString()}`;
    renderSummary(data.summary || { total_candidates: 0, by_tier: {} });
    renderScans(data.scans || []);
    renderTable(data.candidates || []);
  } catch (err) {
    statusEl.textContent = `Scan failed: ${err.message}`;
  } finally {
    runButton.disabled = false;
  }
}

runButton.addEventListener("click", runScan);

window.addEventListener("load", () => {
  runScan();
});
