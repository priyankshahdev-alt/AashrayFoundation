import { useEffect, useMemo, useRef, useState } from "react";
import {
  STATION_SEARCH_ALIASES,
  WESTERN_LINE_STATIONS,
} from "../../data/mumbaiWesternStations";

function normalize(value = "") {
  return String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STATION_INDEX = WESTERN_LINE_STATIONS.map((station, index) => ({
  ...station,
  index,
  searchName: normalize(station.name),
  searchZone: normalize(station.zone),
  alias: normalize(STATION_SEARCH_ALIASES[station.name] || ""),
}));

function filterStations(rawQuery) {
  const query = normalize(rawQuery);
  if (!query) return STATION_INDEX;

  const tokens = query.split(" ");
  const matches = [];

  STATION_INDEX.forEach((station) => {
    const nameHaystack = `${station.searchName} ${station.alias}`.trim();
    if (!tokens.every((token) => nameHaystack.includes(token))) return;

    const aliasWords = station.alias ? station.alias.split(" ") : [];
    let rank = 3;
    if (
      station.searchName.startsWith(query) ||
      aliasWords.some((word) => word.startsWith(query))
    ) {
      rank = 0;
    } else if (nameHaystack.split(" ").some((word) => word.startsWith(query))) {
      rank = 1;
    } else if (tokens.every((token) => nameHaystack.includes(token))) {
      rank = 2;
    }

    matches.push({ station, rank });
  });

  // Rank name matches first, then keep Western Line route order.
  matches.sort((a, b) => a.rank - b.rank || a.station.index - b.station.index);
  return matches.map((match) => match.station);
}

export default function CityCombobox({
  id = "vol-city",
  value = "",
  onChange,
  onBlur,
  invalid = false,
  describedBy,
  required = false,
  placeholder = "Find station",
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const listboxId = `${id}-listbox`;

  // Keep the visible text in sync when the parent resets or sets the value.
  useEffect(() => {
    if (!open) setQuery(value);
  }, [value, open]);

  const selectedView =
    Boolean(value) && query.trim().toLowerCase() === value.trim().toLowerCase();
  const searchTerm = selectedView ? "" : query;

  const { options, totalMatches } = useMemo(() => {
    const matches = filterStations(searchTerm).map((station) => ({
      value: station.name,
      name: station.name,
      zone: station.zone,
      key: station.name,
    }));
    return { options: matches, totalMatches: matches.length };
  }, [searchTerm]);

  // Close on outside click and return to the last valid selection.
  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
        setQuery(value);
        setActiveIndex(-1);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [open, value]);

  // Keep the keyboard-active option in view inside the scrollable list.
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const active = listRef.current?.querySelector(`[data-option-index="${activeIndex}"]`);
    active?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  const openList = (selectText = false) => {
    setOpen(true);
    setQuery(value);
    setActiveIndex(-1);
    if (selectText) {
      window.requestAnimationFrame(() => inputRef.current?.select());
    }
  };

  const closeList = (restore = true) => {
    setOpen(false);
    setActiveIndex(-1);
    if (restore) setQuery(value);
  };

  const selectOption = (option) => {
    if (!option) return;
    onChange(option.value);
    setQuery(option.value);
    setOpen(false);
    setActiveIndex(-1);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleInputChange = (event) => {
    const next = event.target.value;
    setQuery(next);
    if (!next.trim()) onChange("");
    setOpen(true);
    setActiveIndex(next.trim() ? 0 : -1);
  };

  const handleKeyDown = (event) => {
    const { key } = event;

    if (key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setQuery(value);
        setActiveIndex(options.length ? 0 : -1);
        return;
      }
      if (!options.length) return;
      setActiveIndex((current) => (current + 1) % options.length);
      return;
    }

    if (key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openList();
        return;
      }
      if (!options.length) return;
      setActiveIndex((current) => (current <= 0 ? options.length - 1 : current - 1));
      return;
    }

    if (key === "Enter") {
      if (!open) return;
      event.preventDefault();
      if (activeIndex >= 0 && options[activeIndex]) {
        selectOption(options[activeIndex]);
      } else {
        closeList();
      }
      return;
    }

    if (key === "Escape") {
      if (!open) return;
      event.preventDefault();
      closeList();
      return;
    }

    if (key === "Tab") {
      if (open) closeList();
      return;
    }

    if (key === "Home" && open && options.length) {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }

    if (key === "End" && open && options.length) {
      event.preventDefault();
      setActiveIndex(options.length - 1);
    }
  };

  const handleBlur = (event) => {
    if (!rootRef.current?.contains(event.relatedTarget)) {
      closeList();
      onBlur?.(event);
    }
  };

  const activeOption = activeIndex >= 0 ? options[activeIndex] : null;
  const activeDescendant = activeOption ? `${id}-opt-${activeIndex}` : undefined;

  let footerText = "";
  if (totalMatches === 0) {
    footerText = "No matching station. Try a shorter spelling.";
  } else if (searchTerm) {
    footerText = `${totalMatches} ${totalMatches === 1 ? "station" : "stations"} found.`;
  } else {
    footerText = `Type to search ${WESTERN_LINE_STATIONS.length} Western Line stations.`;
  }

  return (
    <div className="vp-city" ref={rootRef}>
      <div className="vp-city-control">
        <input
          ref={inputRef}
          id={id}
          name="city"
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck="false"
          maxLength={80}
          placeholder={placeholder}
          value={open ? query : value}
          onChange={handleInputChange}
          onFocus={() => openList(true)}
          onClick={() => {
            if (!open) openList();
          }}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          required={required}
          aria-required={required ? "true" : undefined}
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeDescendant}
          aria-invalid={invalid ? "true" : undefined}
          aria-describedby={describedBy}
        />
        <span
          className={`vp-city-chevron material-symbol${open ? " is-open" : ""}`}
          aria-hidden="true"
        >
          expand_more
        </span>
      </div>

      {open ? (
        <div className="vp-city-panel">
          <ul
            id={listboxId}
            ref={listRef}
            role="listbox"
            aria-label="Western Line stations"
            className="vp-city-list"
            hidden={options.length === 0}
          >
            {options.map((option, index) => {
              const selected = option.value === value;
              const active = index === activeIndex;
              return (
                <li
                  key={option.key}
                  id={`${id}-opt-${index}`}
                  data-option-index={index}
                  role="option"
                  aria-selected={selected ? "true" : "false"}
                  className={`vp-city-option${active ? " is-active" : ""}${
                    selected ? " is-selected" : ""
                  }`}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectOption(option)}
                >
                  <span className="vp-city-option-name">{option.name}</span>
                  <span className="vp-city-option-zone">{option.zone}</span>
                </li>
              );
            })}
          </ul>
          {options.length === 0 ? (
            <p className="vp-city-empty" role="status">
              No station matches “{query.trim()}”.
            </p>
          ) : null}
          <p className="vp-city-foot" aria-live="polite">
            {footerText}
          </p>
        </div>
      ) : null}
    </div>
  );
}
