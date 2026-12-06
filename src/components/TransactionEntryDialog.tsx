import { useId, useState } from "react";
import { useDialogFocus } from "../hooks/useDialogFocus";
import type { Transaction, TxType } from "../lib/api";
import { normalizeCategoryInput, isDebtCategory } from "../lib/category";
import { exchangeRate } from "../lib/currencyBalance";
import { formatDateForDisplay, type DateFormat } from "../lib/date";
import { AppIcon, type AppIconName } from "./AppIcon";
import { AutocompleteInput } from "./AutocompleteInput";
import { PurchaseCurrencyFields } from "./PurchaseCurrencyFields";
import { SelectInput } from "./SelectInput";

const presentation: Record<TxType, { title: string; icon: AppIconName }> = {
  income: { title: "Add income", icon: "add" },
  expense: { title: "Add expense", icon: "remove" },
  currency_exchange: { title: "Currency exchange", icon: "currency" },
  planned_expense: { title: "Add planned expense", icon: "yearSummary" },
};

type Props = {
  type: TxType;
  date: string;
  dateFormat: DateFormat;
  amount: string;
  currency: string;
  sourceCurrency: string;
  foreignAmount: string;
  category: string;
  categoryOptions: string[];
  enabledCurrencies: string[];
  lastExchange?: Transaction;
  estimateMessage: string;
  debtPerson: string;
  debtPeople: string[];
  purchaseCurrency: string;
  purchaseAmount: string;
  onAmountChange: (value: string) => void;
  onCurrencyChange: (value: string) => void;
  onSourceCurrencyChange: (value: string) => void;
  onForeignAmountChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onDebtPersonChange: (value: string) => void;
  onPurchaseCurrencyChange: (value: string) => void;
  onPurchaseAmountChange: (value: string) => void;
  onEstimate: () => void;
  onClose: () => void;
  onSubmit: () => Promise<string | undefined>;
};

export function TransactionEntryDialog({
  type, date, dateFormat, amount, currency, sourceCurrency, foreignAmount, category, categoryOptions, enabledCurrencies,
  lastExchange, estimateMessage, debtPerson, debtPeople, purchaseCurrency, purchaseAmount,
  onAmountChange, onCurrencyChange, onSourceCurrencyChange, onForeignAmountChange, onCategoryChange, onDebtPersonChange,
  onPurchaseCurrencyChange, onPurchaseAmountChange, onEstimate, onClose, onSubmit,
}: Props) {
  const id = useId();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const { title, icon } = presentation[type];
  const isExchange = type === "currency_exchange";
  const isPlanned = type === "planned_expense";
  const exchangeUnavailable = isExchange && enabledCurrencies.length === 0;
  const availableCurrencies = ["RUB", ...enabledCurrencies];
  const dialogRef = useDialogFocus(true, isPlanned ? "[data-autocomplete] input" : "[data-entry-amount]");

  async function submit() {
    if (saving || exchangeUnavailable) return;
    setSaving(true);
    setError(undefined);
    try {
      setError(await onSubmit());
    } finally {
      setSaving(false);
    }
  }

  const categoryField = (
    <AutocompleteInput label="Category" value={category} options={categoryOptions} portalList manualOpen
      onChange={onCategoryChange} placeholder={type === "income" ? "e.g. Salary" : "e.g. Groceries"} />
  );

  return (
    <div className="modal-backdrop transaction-entry-backdrop" onMouseDown={(event) => {
      if (!saving && event.target === event.currentTarget) onClose();
    }}>
      <div ref={dialogRef} className="modal-panel transaction-entry" role="dialog" aria-modal="true"
        aria-labelledby={`${id}-title`} aria-describedby={`${id}-date`} tabIndex={-1} data-planned={isPlanned}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !saving && !event.nativeEvent.isComposing) {
            event.stopPropagation();
            onClose();
          }
        }}>
        <header className="transaction-entry-header">
          <span className="transaction-entry-icon"><AppIcon name={icon} size={22} /></span>
          <div>
            <h2 id={`${id}-title`}>{title}</h2>
            <time id={`${id}-date`} dateTime={date}>{formatDateForDisplay(date, dateFormat)}</time>
          </div>
          <button type="button" className="icon-button" onClick={onClose} disabled={saving} aria-label="Close">
            <AppIcon name="close" />
          </button>
        </header>

        <form className="transaction-entry-form" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <div className="transaction-entry-scroll">
            <fieldset className="transaction-entry-body" disabled={saving}>
              {isPlanned ? categoryField : null}
              {exchangeUnavailable ? (
                <p className="transaction-entry-message">Enable a currency in the selected date panel’s settings to record an exchange.</p>
              ) : (
                <div className="transaction-entry-money">
                  <div className="transaction-entry-money-grid">
                    <div className="transaction-entry-field">
                      <label htmlFor={`${id}-amount`}>{isExchange ? `Amount spent (${sourceCurrency})` : `Amount (${currency})`}</label>
                      <div className="transaction-entry-amount">
                        <input id={`${id}-amount`} data-entry-amount value={amount} onChange={(event) => onAmountChange(event.target.value)}
                          inputMode="decimal" placeholder="0.00" />
                        {isPlanned ? (
                          <button type="button" className="icon-button transaction-entry-estimate" onClick={onEstimate}
                            disabled={!normalizeCategoryInput(category)} aria-label="Estimate amount from previous expenses"
                            title="Estimate amount from previous expenses">
                            <AppIcon name="sparkles" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                    {isExchange ? <SelectInput label="Currency spent" value={sourceCurrency} options={availableCurrencies}
                      onChange={onSourceCurrencyChange} /> : null}
                    {isExchange ? (
                      <label className="transaction-entry-field">Amount received ({currency})
                        <input value={foreignAmount} onChange={(event) => onForeignAmountChange(event.target.value)}
                          inputMode="decimal" placeholder="0.00" />
                      </label>
                    ) : null}
                    <SelectInput label={isExchange ? "Currency received" : "Currency"} value={currency} onChange={onCurrencyChange}
                      options={isExchange ? availableCurrencies.filter((code) => code !== sourceCurrency) : availableCurrencies} />
                  </div>
                  {isExchange ? (
                    <p className="transaction-entry-note">
                      {lastExchange ? `Last rate on ${formatDateForDisplay(lastExchange.date, dateFormat)}: ${exchangeRate(lastExchange)}` : `No previous exchanges from ${sourceCurrency} to ${currency}.`}
                    </p>
                  ) : null}
                  {isPlanned && estimateMessage ? <p className="transaction-entry-note" role="status">{estimateMessage}</p> : null}
                </div>
              )}
              {!isPlanned && !isExchange ? categoryField : null}
              {type === "expense" && isDebtCategory(category) ? (
                debtPeople.length ? <SelectInput label="To whom" value={debtPerson} placeholder="Select person" options={debtPeople} onChange={onDebtPersonChange} />
                  : <p className="transaction-entry-message">Add a debt in the Debts card first.</p>
              ) : null}
              {type === "expense" ? (
                <PurchaseCurrencyFields currency={purchaseCurrency} amount={purchaseAmount} sourceCurrency={currency}
                  enabledCurrencies={enabledCurrencies} onCurrencyChange={onPurchaseCurrencyChange} onAmountChange={onPurchaseAmountChange} />
              ) : null}
            </fieldset>
          </div>

          <footer className="transaction-entry-footer">
            {error ? <p role="alert">{error}</p> : null}
            <div>
              <button type="button" onClick={onClose} disabled={saving}>Cancel</button>
              <button type="submit" className="transaction-entry-save" disabled={saving || exchangeUnavailable}>
                {saving ? "Saving…" : isExchange ? "Save exchange" : title}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
