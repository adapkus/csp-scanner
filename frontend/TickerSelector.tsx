import React, { useEffect, useId, useMemo, useRef, useState } from "react";

type RunScanPayload = {
  tickers: string[];
  mode: "custom" | "lastScan";
};

type TickerSelectorProps = {
  onRunScan: (payload: RunScanPayload) => void;
  // Pass TICKER_UNIVERSE here (array of supported tickers).
  universe: string[];
  // Optional company name mapping (TICKER_TO_NAME).
  tickerToName?: Record<string, string>;
};

const QUICK_ADD = ["AAPL", "NVDA", "MSFT", "AMZN", "GOOGL", "META", "TSLA", "SPY", "QQQ"] as const;
const STORAGE_KEY = "selectedTickers";
const MAX_RESULTS = 8;

export function TickerSelector({ onRunScan, universe, tickerToName = {} }: TickerSelectorProps) {
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [selectedTickers, setSelectedTickers] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [invalidMessage, setInvalidMessage] = useState("");

  const universeSet = useMemo(() => new Set(universe.map((ticker) => ticker.toUpperCase())), [universe]);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = stored
        .split(",")
        .map((ticker) => ticker.trim().toUpperCase())
        .filter((ticker) => universeSet.has(ticker));
      if (parsed.length) {
        setSelectedTickers(Array.from(new Set(parsed)));
      }
    }
  }, [universeSet]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, selectedTickers.join(","));
  }, [selectedTickers]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (!rootRef.current || !event.target) return;
      if (!rootRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const options = useMemo(() => {
    const normalizedQuery = query.trim().toUpperCase();
    const lowerQuery = query.trim().toLowerCase();
    if (!universe.length) return [];

    const matches = universe
      .filter((ticker) => !selectedTickers.includes(ticker.toUpperCase()))
      .map((ticker) => {
        const name = tickerToName[ticker.toUpperCase()] || "";
        const isPrefix = normalizedQuery ? ticker.startsWith(normalizedQuery) : false;
        const isNameMatch = lowerQuery ? name.toLowerCase().includes(lowerQuery) : false;
        return { ticker, name, isPrefix, isNameMatch };
      })
      .filter((entry) => (normalizedQuery ? entry.isPrefix || entry.isNameMatch : true));

    matches.sort((a, b) => {
      if (a.isPrefix !== b.isPrefix) return a.isPrefix ? -1 : 1;
      if (a.isNameMatch !== b.isNameMatch) return a.isNameMatch ? -1 : 1;
      return a.ticker.localeCompare(b.ticker);
    });

    return matches.slice(0, MAX_RESULTS);
  }, [query, selectedTickers, tickerToName, universe]);

  const hasResults = options.length > 0;
  const isLoading = universe.length === 0;
  const showEmptyHint = !query.trim() && !isLoading;

  function openDropdown() {
    setIsOpen(true);
  }

  function closeDropdown() {
    setIsOpen(false);
  }

  function resetInvalid() {
    if (invalidMessage) setInvalidMessage("");
  }

  function addTicker(ticker: string) {
    const normalized = ticker.toUpperCase();
    if (!universeSet.has(normalized)) {
      setInvalidMessage("Not in our universe yet");
      return;
    }
    if (selectedTickers.includes(normalized)) {
      setQuery("");
      resetInvalid();
      return;
    }
    setSelectedTickers((prev) => [...prev, normalized]);
    setQuery("");
    setActiveIndex(0);
    resetInvalid();
  }

  function removeTicker(ticker: string) {
    setSelectedTickers((prev) => prev.filter((item) => item !== ticker));
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    setQuery(event.target.value.toUpperCase());
    setActiveIndex(0);
    resetInvalid();
    if (!isOpen) setIsOpen(true);
  }

  function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!isOpen) setIsOpen(true);
      setActiveIndex((prev) => (hasResults ? (prev + 1) % options.length : 0));
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) setIsOpen(true);
      setActiveIndex((prev) => (hasResults ? (prev - 1 + options.length) % options.length : 0));
    }

    if (event.key === "Escape") {
      closeDropdown();
      return;
    }

    if (event.key === "Backspace" && !query) {
      removeTicker(selectedTickers[selectedTickers.length - 1]);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      if (!query.trim()) {
        closeDropdown();
        handleRunScan();
        return;
      }
    }

    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      if (hasResults) {
        addTicker(options[activeIndex]?.ticker || options[0].ticker);
      } else if (query.trim()) {
        addTicker(query.trim());
      }
    }
  }

  function handleRunScan() {
    onRunScan({
      tickers: selectedTickers,
      mode: selectedTickers.length ? "custom" : "lastScan",
    });
  }

  const activeOptionId = isOpen && options[activeIndex] ? `${listboxId}-option-${activeIndex}` : undefined;

  return (
    <div className="ticker-selector" ref={rootRef}>
      <label htmlFor="ticker-selector-input">Tickers</label>
      <div className="ticker-input-wrap">
        <div
          className={`ticker-input ${isOpen ? "is-open" : ""} ${invalidMessage ? "is-invalid" : ""}`}
          onClick={() => inputRef.current?.focus()}
        >
          {selectedTickers.map((ticker) => (
            <span className="ticker-chip" key={ticker}>
              {ticker}
              <button
                type="button"
                className="ticker-chip-remove"
                aria-label={`Remove ${ticker}`}
                onClick={(event) => {
                  event.stopPropagation();
                  removeTicker(ticker);
                }}
              >
                x
              </button>
            </span>
          ))}
          <input
            id="ticker-selector-input"
            ref={inputRef}
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleInputKeyDown}
            onFocus={openDropdown}
            placeholder="AAPL, NVDA, MSFT"
            aria-autocomplete="list"
            aria-expanded={isOpen}
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            role="combobox"
            className="ticker-text-input"
          />
        </div>
        {invalidMessage ? <div className="ticker-inline-error">{invalidMessage}</div> : null}
        {!selectedTickers.length ? (
          <div className="ticker-inline-note">No tickers selected, will use last scan</div>
        ) : null}
        {isOpen ? (
          <div className="ticker-dropdown" role="listbox" id={listboxId}>
            {isLoading ? (
              <div className="ticker-dropdown-empty">Loading tickers...</div>
            ) : hasResults ? (
              options.map((option, index) => (
                <div
                  key={option.ticker}
                  id={`${listboxId}-option-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  className={`ticker-option ${index === activeIndex ? "is-active" : ""}`}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    addTicker(option.ticker);
                  }}
                  onMouseEnter={() => setActiveIndex(index)}
                >
                  <span className="ticker-option-symbol">{option.ticker}</span>
                  {option.name ? (
                    <span className="ticker-option-name">{` \u00b7 ${option.name}`}</span>
                  ) : null}
                </div>
              ))
            ) : showEmptyHint ? (
              <div className="ticker-dropdown-empty">Start typing to search tickers.</div>
            ) : (
              <div className="ticker-dropdown-empty">No results found.</div>
            )}
          </div>
        ) : null}
      </div>

      <div className="ticker-quick-add" aria-label="Quick add tickers">
        {QUICK_ADD.map((ticker) => (
          <button
            key={ticker}
            type="button"
            className="ticker-quick-pill"
            onClick={() => addTicker(ticker)}
            disabled={selectedTickers.includes(ticker)}
          >
            {ticker}
          </button>
        ))}
      </div>

      <div className="cta-stack">
        <button type="button" onClick={handleRunScan} disabled={Boolean(invalidMessage)}>
          Run Scan
        </button>
        <p className="cta-note">Uses your most recent scan.</p>
      </div>
    </div>
  );
}
