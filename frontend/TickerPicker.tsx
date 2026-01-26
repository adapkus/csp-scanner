import React, { useEffect, useId, useMemo, useRef, useState } from "react";

const TICKER_REGEX = /^[A-Z.]{1,6}$/;
const POPULAR_TICKERS = ["AAPL", "NVDA", "MSFT", "AMZN", "SPY"];
const DEFAULT_MAX_SELECTED = 10;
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

type TickerPickerProps = {
  onChange?: (tickers: string[]) => void;
  onRunScan?: (payload: { tickers: string[]; mode: "custom" | "lastScan" }) => void;
  maxSelected?: number;
  universe?: string[];
  initialSelected?: string[];
};

function normalizeTickers(input: string) {
  return input
    .split(/[,\s;\n\r]+/)
    .map((chunk) => chunk.trim().toUpperCase())
    .filter(Boolean);
}

function parseTickers(input: string) {
  return normalizeTickers(input).filter((ticker) => TICKER_REGEX.test(ticker));
}

export function TickerPicker({
  onChange,
  onRunScan,
  maxSelected = DEFAULT_MAX_SELECTED,
  universe = TICKER_UNIVERSE,
  initialSelected = [],
}: TickerPickerProps) {
  const listboxId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const blurTimeoutRef = useRef<number | null>(null);

  const [selectedTickers, setSelectedTickers] = useState<string[]>(() => {
    const unique = Array.from(new Set(initialSelected.map((ticker) => ticker.toUpperCase())));
    return unique.filter((ticker) => TICKER_REGEX.test(ticker));
  });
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
  const activeOptionId =
    showDropdown && suggestions[activeIndex] ? `${listboxId}-option-${activeIndex}` : undefined;

  useEffect(() => {
    onChange?.(selectedTickers);
  }, [onChange, selectedTickers]);

  useEffect(() => {
    if (activeIndex >= suggestions.length) {
      setActiveIndex(suggestions.length ? 0 : -1);
    } else if (suggestions.length && activeIndex === -1) {
      setActiveIndex(0);
    }
  }, [activeIndex, suggestions.length]);

  function focusInput() {
    inputRef.current?.focus();
  }

  function clearBlurTimeout() {
    if (blurTimeoutRef.current !== null) {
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

  function addTickers(nextTickers: string[]) {
    if (!nextTickers.length) return;
    setSelectedTickers((prev) => {
      const updated = [...prev];
      for (const ticker of nextTickers) {
        if (updated.length >= maxSelected) break;
        if (!updated.includes(ticker)) {
          updated.push(ticker);
        }
      }
      return updated;
    });
    setQuery("");
    setActiveIndex(0);
    focusInput();
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    setQuery(event.target.value.toUpperCase());
    if (!isOpen) setIsOpen(true);
    setActiveIndex(0);
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData("text");
    const tokens = parseTickers(text);
    if (!tokens.length) return;
    event.preventDefault();
    const unique = tokens.filter((ticker) => !selectedSet.has(ticker) && universeSet.has(ticker));
    addTickers(unique);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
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

  function handleOptionSelect(ticker: string) {
    addTickers([ticker]);
  }

  function handleClearAll() {
    setSelectedTickers([]);
    setQuery("");
    focusInput();
  }

  return (
    <div className="ticker-picker">
      <div className="ticker-picker-header">
        <label className="ticker-picker-label" htmlFor="ticker-picker-input">
          Tickers
        </label>
        <button
          type="button"
          className={`ticker-picker-clear ${selectedTickers.length ? "" : "is-hidden"}`}
          onClick={handleClearAll}
          disabled={!selectedTickers.length}
          aria-hidden={!selectedTickers.length}
        >
          Clear all
        </button>
      </div>

      <div className="ticker-picker-input-wrap">
        <div className={`ticker-picker-input ${isOpen ? "is-open" : ""}`} onClick={focusInput}>
          {selectedTickers.map((ticker) => (
            <span className="ticker-picker-chip" key={ticker}>
              {ticker}
              <button
                type="button"
                className="ticker-picker-chip-remove"
                aria-label={`Remove ${ticker}`}
                onClick={(event) => {
                  event.stopPropagation();
                  setSelectedTickers((prev) => prev.filter((item) => item !== ticker));
                }}
              >
                x
              </button>
            </span>
          ))}
          <input
            id="ticker-picker-input"
            ref={inputRef}
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onPaste={handlePaste}
            placeholder=""
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            role="combobox"
            className="ticker-picker-text-input"
          />
        </div>

        <div className="ticker-picker-helper">Start typing to add tickers (e.g., AAPL, NVDA)</div>

        {showDropdown ? (
          <div className="ticker-picker-dropdown" role="listbox" id={listboxId}>
            {suggestions.length ? (
              suggestions.map((ticker, index) => (
                <div
                  key={ticker}
                  id={`${listboxId}-option-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  className={`ticker-picker-option ${index === activeIndex ? "is-active" : ""}`}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    handleOptionSelect(ticker);
                  }}
                  onMouseEnter={() => setActiveIndex(index)}
                >
                  <span className="ticker-picker-option-symbol">{ticker}</span>
                </div>
              ))
            ) : (
              <div className="ticker-picker-empty">No matches in the supported ticker universe.</div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function TickerPickerExample() {
  const [tickers, setTickers] = useState<string[]>([]);

  return (
    <div className="ticker-picker-example">
      <TickerPicker onChange={setTickers} />
      <div className="ticker-picker-controls">
        <button
          type="button"
          id="filtersToggleBtn"
          className="ticker-picker-filters"
          aria-haspopup="dialog"
          aria-expanded="false"
          onClick={() => {
            if (window.openFiltersDrawer) {
              window.openFiltersDrawer();
            }
          }}
        >
          <span className="ticker-picker-filters-label">Filters</span>
          <span className="ticker-picker-filters-count" id="filterCount"></span>
        </button>
        <button type="button" className="ticker-picker-run" disabled={tickers.length === 0}>
          Run Scan
        </button>
      </div>
      <p className="ticker-picker-note">
        {tickers.length ? "Ready to scan using cached chains." : "Select at least one ticker to enable the scan."}
      </p>
    </div>
  );
}
