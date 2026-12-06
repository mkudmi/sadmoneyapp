import { useId, useMemo, useRef, useState } from "react";
import { useDialogFocus } from "../hooks/useDialogFocus";
import { groupCurrencies } from "../lib/currencyCatalog";
import { AppIcon } from "./AppIcon";

type Props = { options: string[]; selected: string[]; onSave: (currencies: string[]) => Promise<void>; onClose: () => void };

export function BalanceCurrencySettings({ options, selected, onSave, onClose }: Props) {
  const [draft, setDraft] = useState(selected);
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const titleId = useId();
  const ref = useDialogFocus(true, 'input[type="search"]');
  const listRef = useRef<HTMLDivElement>(null);
  const groups = useMemo(() => groupCurrencies(options), [options]);
  const search = query.trim().toLowerCase();
  const visibleGroups = groups
    .filter(({ name }) => region === null || name === region)
    .map(({ name, currencies }) => ({ name, currencies: currencies.filter(({ searchText }) => searchText.includes(search)) }))
    .filter(({ currencies }) => currencies.length > 0);

  function selectRegion(name: string | null) {
    setRegion(name);
    listRef.current?.scrollTo(0, 0);
  }

  async function save() {
    setSaving(true);
    setError(false);
    try {
      await onSave(draft);
      onClose();
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop currency-settings-backdrop" onMouseDown={(event) => {
      if (!saving && event.target === event.currentTarget) onClose();
    }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="modal-panel currency-settings"
        onKeyDown={(event) => {
          if (!saving && event.key === "Escape") {
            event.stopPropagation();
            onClose();
          }
        }}>
        <header className="currency-settings-header">
          <div>
            <h2 id={titleId}>Balance currencies</h2>
            <p>Enable currencies for your balances and transactions.</p>
          </div>
          <button type="button" className="icon-button" aria-label="Close" disabled={saving} onClick={onClose}>
            <AppIcon name="close" />
          </button>
        </header>

        <label className="currency-settings-search">
          Search currencies
          <input type="search" value={query} placeholder="Name or code, e.g. KGS" disabled={saving} onChange={(event) => {
            setQuery(event.target.value);
            listRef.current?.scrollTo(0, 0);
          }} />
        </label>

        <div className="currency-settings-browser">
          <div role="group" aria-label="Filter by region" className="currency-settings-regions">
            <button type="button" aria-pressed={region === null} disabled={saving} onClick={() => selectRegion(null)}>All currencies</button>
            {groups.map(({ name }) => (
              <button key={name} type="button" aria-pressed={region === name} disabled={saving} onClick={() => selectRegion(name)}>{name}</button>
            ))}
          </div>
          <div ref={listRef} className="currency-settings-list">
            {visibleGroups.length === 0 ? <p role="status" className="currency-settings-empty">No currencies match this search.</p> : null}
            {visibleGroups.map(({ name, currencies }) => (
              <section key={name}>
                <h3>{name}</h3>
                <ul>
                  {currencies.map(({ code, name: currencyName }) => (
                    <li key={code}>
                      <label className="currency-settings-option" data-checked={draft.includes(code)}>
                        <input type="checkbox" checked={draft.includes(code)} disabled={saving} onChange={(event) => {
                          const checked = event.target.checked;
                          setDraft((current) => checked ? [...current, code] : current.filter((currency) => currency !== code));
                        }} />
                        <b>{code}</b>
                        <span className="currency-settings-name">{currencyName ?? "Name unavailable"}</span>
                        <span className="currency-settings-check" aria-hidden="true"><AppIcon name="check" size={14} stroke={2.4} /></span>
                      </label>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>

        {error ? <p role="alert" className="currency-settings-error">Unable to save balance settings. Please try again.</p> : null}
        <footer className="currency-settings-footer">
          <span aria-live="polite">{draft.length} enabled</span>
          <div>
            <button type="button" disabled={saving} onClick={onClose}>Cancel</button>
            <button type="button" className="currency-settings-save" disabled={saving} onClick={() => { void save(); }}>Save</button>
          </div>
        </footer>
      </div>
    </div>
  );
}
