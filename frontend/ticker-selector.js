import React, { useEffect, useMemo, useRef, useState } from "https://esm.sh/react@18";
import { createRoot } from "https://esm.sh/react-dom@18/client";
import htm from "https://esm.sh/htm@3";

const html = htm.bind(React.createElement);

const TICKER_REGEX = /^[A-Z.]{1,6}$/;
const POPULAR_TICKERS = ["AAPL", "NVDA", "MSFT", "AMZN", "SPY"];
const DEFAULT_TICKERS = ["NVDA", "AAPL"];
const MAX_SELECTED = 10;
const MAX_SUGGESTIONS = 8;
const TICKER_UNIVERSE = [
  "AAPL",
  "NVDA",
  "MSFT",
  "AMZN",
  "GOOGL",
  "META",
  "TSLA",
  "SPY",
  "QQQ",
  "ADBE",
  "AMAT",
  "AMD",
  "AVGO",
  "BA",
  "BABA",
  "BAC",
  "BRK.B",
  "C",
  "CAT",
  "COIN",
  "COST",
  "CRM",
  "CSCO",
  "CVX",
  "DIS",
  "GE",
  "GM",
  "GS",
  "HD",
  "IBM",
  "INTC",
  "JNJ",
  "JPM",
  "KO",
  "LIN",
  "LLY",
  "LOW",
  "MA",
  "MCD",
  "MDT",
  "MMM",
  "MRK",
  "MS",
  "NFLX",
  "NKE",
  "NOW",
  "ORCL",
  "PFE",
  "PG",
  "PYPL",
  "QCOM",
  "RTX",
  "SBUX",
  "SHOP",
  "SNOW",
  "SOFI",
  "SONY",
  "T",
  "TGT",
  "TM",
  "TSM",
  "TXN",
  "UBER",
  "UNH",
  "V",
  "VZ",
  "WMT",
  "XOM",
  "ZM",
  "ABNB",
  "ABT",
  "ACN",
  "ADSK",
  "AFRM",
  "AIG",
  "AKAM",
  "ALGN",
  "APD",
  "AZN",
  "BIDU",
  "BKNG",
  "BLK",
  "BMY",
  "CE",
  "CHTR",
  "CMCSA",
  "CME",
  "COP",
  "CRWD",
  "DE",
  "DOCU",
  "DUK",
  "EL",
  "ETSY",
  "F",
  "FDX",
  "GILD",
  "ICE",
  "ILMN",
  "ISRG",
  "KHC",
  "LULU",
  "MAR",
  "MRNA",
  "NEM",
  "NEE",
  "NOC",
  "PANW",
  "PLTR",
  "PTON",
  "REGN",
  "ROKU",
  "SAP",
  "SQ",
  "TJX",
  "TSCO",
  "UAL",
  "UPS",
  "VRTX",
  "WDAY",
  "XLK",
  "XLF",
  "XLV",
  "XLY",
];

function readCookie(key) {
  const match = document.cookie.match(new RegExp(`(?:^|; )${key}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : "";
}

function writeCookie(key, value) {
  const encoded = encodeURIComponent(value);
  document.cookie = `${key}=${encoded}; path=/; max-age=31536000; samesite=lax`;
}

function normalizeTickers(input) {
  return input
    .split(/[,\s;\n\r]+/)
    .map((chunk) => chunk.trim().toUpperCase())
    .filter(Boolean);
}

function parseTickers(input) {
  return normalizeTickers(input).filter((ticker) => TICKER_REGEX.test(ticker));
}

function TickerPicker({
  onChange,
  onRunScan,
  maxSelected = MAX_SELECTED,
  universe = TICKER_UNIVERSE,
  initialSelected = [],
}) {
  const listboxId = React.useId();
  const inputRef = useRef(null);
  const blurTimeoutRef = useRef(null);

  const [selectedTickers, setSelectedTickers] = useState(() => (
    Array.isArray(initialSelected)
      ? initialSelected.map((ticker) => ticker.toUpperCase())
      : []
  ));
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const universeUpper = useMemo(() => universe.map((ticker) => ticker.toUpperCase()), [universe]);
  const universeSet = useMemo(() => new Set(universeUpper), [universeUpper]);
  const selectedSet = useMemo(() => new Set(selectedTickers), [selectedTickers]);

  const suggestions = useMemo(() => {
    const trimmed = query.trim().toUpperCase();
    if (!trimmed) {
      return POPULAR_TICKERS.filter((ticker) => !selectedSet.has(ticker));
    }
    return universeUpper
      .filter((ticker) => !selectedSet.has(ticker))
      .filter((ticker) => ticker.startsWith(trimmed))
      .slice(0, MAX_SUGGESTIONS);
  }, [query, selectedSet, universeUpper]);

  const showDropdown = isOpen && query.trim().length > 0;
  const activeOptionId = showDropdown && suggestions[activeIndex]
    ? `${listboxId}-option-${activeIndex}`
    : undefined;

  useEffect(() => {
    if (onChange) onChange(selectedTickers);
  }, [onChange, selectedTickers]);

  useEffect(() => {
    if (activeIndex >= suggestions.length) {
      setActiveIndex(suggestions.length ? 0 : -1);
    } else if (suggestions.length && activeIndex === -1) {
      setActiveIndex(0);
    }
  }, [activeIndex, suggestions.length]);

  function focusInput() {
    if (inputRef.current) inputRef.current.focus();
  }

  function clearBlurTimeout() {
    if (blurTimeoutRef.current) {
      window.clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
  }

  function handleFocus() {
    clearBlurTimeout();
    setIsFocused(true);
    setIsOpen(true);
  }

  function handleBlur() {
    clearBlurTimeout();
    blurTimeoutRef.current = window.setTimeout(() => {
      setIsOpen(false);
      setIsFocused(false);
    }, 150);
  }

  function addTickers(nextTickers) {
    if (!nextTickers.length) return;
    setSelectedTickers((prev) => {
      const updated = [...prev];
      for (const ticker of nextTickers) {
        if (updated.length >= maxSelected) break;
        if (!updated.includes(ticker)) updated.push(ticker);
      }
      return updated;
    });
    setQuery("");
    setActiveIndex(0);
    focusInput();
  }

  function handleInputChange(event) {
    setQuery(event.target.value.toUpperCase());
    if (!isOpen) setIsOpen(true);
    setActiveIndex(0);
  }

  function handlePaste(event) {
    const text = event.clipboardData.getData("text");
    const tokens = parseTickers(text);
    if (!tokens.length) return;
    event.preventDefault();
    const unique = tokens.filter((ticker) => !selectedSet.has(ticker) && universeSet.has(ticker));
    addTickers(unique);
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!isOpen) setIsOpen(true);
      if (!suggestions.length) return;
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) setIsOpen(true);
      if (!suggestions.length) return;
      setActiveIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
      return;
    }

    if (event.key === "Escape") {
      setIsOpen(false);
      return;
    }

    if (event.key === "Backspace" && !query) {
      if (selectedTickers.length) {
        setSelectedTickers((prev) => prev.slice(0, -1));
      }
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      if (!query.trim()) {
        if (onRunScan) {
          onRunScan({
            tickers: selectedTickers,
            mode: selectedTickers.length ? "custom" : "lastScan",
          });
        }
        return;
      }
      if (suggestions.length && activeIndex >= 0) {
        addTickers([suggestions[activeIndex]]);
        return;
      }
      const parsed = parseTickers(query);
      const unique = parsed.filter((ticker) => !selectedSet.has(ticker) && universeSet.has(ticker));
      addTickers(unique);
    }
  }

  function handleOptionSelect(ticker) {
    addTickers([ticker]);
  }

  function handleClearAll() {
    setSelectedTickers([]);
    setQuery("");
    focusInput();
  }

  return html`
    <div className="ticker-picker">
      <div className="ticker-picker-header">
        <label className="ticker-picker-label" htmlFor="ticker-picker-input">Tickers</label>
        ${selectedTickers.length
          ? html`<button type="button" className="ticker-picker-clear" onClick=${handleClearAll}>
              Clear all
            </button>`
          : null}
      </div>

      <div className="ticker-picker-input-wrap">
        <div className=${`ticker-picker-input ${isOpen ? "is-open" : ""}`} onClick=${focusInput}>
          ${selectedTickers.map((ticker) => html`
            <span className="ticker-picker-chip" key=${ticker}>
              ${ticker}
              <button
                type="button"
                className="ticker-picker-chip-remove"
                aria-label=${`Remove ${ticker}`}
                onClick=${(event) => {
                  event.stopPropagation();
                  setSelectedTickers((prev) => prev.filter((item) => item !== ticker));
                }}
              >
                x
              </button>
            </span>
          `)}
          <input
            id="ticker-picker-input"
            ref=${inputRef}
            value=${query}
            onChange=${handleInputChange}
            onKeyDown=${handleKeyDown}
            onFocus=${handleFocus}
            onBlur=${handleBlur}
            onPaste=${handlePaste}
            aria-autocomplete="list"
            aria-expanded=${showDropdown}
            aria-controls=${listboxId}
            aria-activedescendant=${activeOptionId}
            role="combobox"
            className="ticker-picker-text-input"
          />
        </div>

        <div className="ticker-picker-helper">Start typing to add tickers (e.g., AAPL, NVDA)</div>

        ${showDropdown ? html`
          <div className="ticker-picker-dropdown" role="listbox" id=${listboxId}>
            ${suggestions.length
              ? suggestions.map((ticker, index) => html`
                  <div
                    key=${ticker}
                    id=${`${listboxId}-option-${index}`}
                    role="option"
                    aria-selected=${index === activeIndex}
                    className=${`ticker-picker-option ${index === activeIndex ? "is-active" : ""}`}
                    onMouseDown=${(event) => {
                      event.preventDefault();
                      handleOptionSelect(ticker);
                    }}
                    onMouseEnter=${() => setActiveIndex(index)}
                  >
                    <span className="ticker-picker-option-symbol">${ticker}</span>
                  </div>
                `)
              : html`<div className="ticker-picker-empty">No matches in the supported ticker universe.</div>`}
          </div>
        ` : null}
      </div>
    </div>
  `;
}

function App() {
  const [tickers, setTickers] = useState(() => {
    const cookieValue = readCookie("selectedTickers");
    const storedValue = cookieValue || localStorage.getItem("selectedTickers") || localStorage.getItem("cspTickers") || "";
    if (storedValue) {
      const parsed = normalizeTickers(storedValue).filter((ticker) => TICKER_REGEX.test(ticker));
      if (parsed.length) return parsed;
    }
    return DEFAULT_TICKERS;
  });

  useEffect(() => {
    const serialized = tickers.join(",");
    localStorage.setItem("selectedTickers", serialized);
    writeCookie("selectedTickers", serialized);
  }, [tickers]);

  return html`
    <div className="ticker-picker-example">
      <${TickerPicker}
        onChange=${setTickers}
        onRunScan=${(payload) => {
          if (window.runCspScan) window.runCspScan(payload);
        }}
        initialSelected=${tickers}
      />
      <div className="ticker-picker-controls">
        <button
          type="button"
          id="filtersToggleBtn"
          className="ticker-picker-filters"
          aria-haspopup="dialog"
          aria-expanded="false"
          onClick=${() => {
            if (window.openFiltersDrawer) {
              window.openFiltersDrawer();
            }
          }}
        >
          <span className="ticker-picker-filters-label">Filters</span>
          <span className="ticker-picker-filters-count" id="filterCount"></span>
        </button>
        <button
          type="button"
          className="ticker-picker-run"
          disabled=${tickers.length === 0}
          onClick=${() => {
            if (window.runCspScan) {
              window.runCspScan({
                tickers,
                mode: tickers.length ? "custom" : "lastScan",
              });
            }
          }}
        >
          Run Scan
        </button>
      </div>
      <p className="ticker-picker-note">
        ${tickers.length
          ? "Ready to scan using cached chains."
          : "Select at least one ticker to enable the scan."}
      </p>
    </div>
  `;
}

const mount = document.getElementById("tickerSelector");
if (mount) {
  createRoot(mount).render(html`<${App} />`);
}
