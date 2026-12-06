import { SelectInput } from "./SelectInput";

type Props = { currency: string; amount: string; sourceCurrency: string; enabledCurrencies: string[]; onCurrencyChange: (value: string) => void; onAmountChange: (value: string) => void };

export function PurchaseCurrencyFields({ currency, amount, sourceCurrency, enabledCurrencies, onCurrencyChange, onAmountChange }: Props) {
  const options = [...new Set(["RUB", ...enabledCurrencies, ...(currency ? [currency] : [])])].filter((c) => c !== sourceCurrency);
  if (options.length === 0) return null;
  return <div className="purchase-currency-fields" style={{ display: "grid", gap: 8 }}>
    <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <input type="checkbox" style={{ width: 16, height: 16, minHeight: 0, padding: 0, margin: 0 }} checked={Boolean(currency)} onChange={(e) => { onCurrencyChange(e.target.checked ? options[0] : ""); if (!e.target.checked) onAmountChange(""); }} />
      <span>Record purchase in another currency</span>
    </label>
    {currency ? <>
      <SelectInput label="Purchase currency" value={currency} options={options} onChange={onCurrencyChange} />
      <label className="purchase-currency-amount">Purchase amount ({currency})
        <input value={amount} onChange={(e) => onAmountChange(e.target.value)} inputMode="decimal" style={{ width: "100%", boxSizing: "border-box" }} />
      </label>
    </> : null}
  </div>;
}
