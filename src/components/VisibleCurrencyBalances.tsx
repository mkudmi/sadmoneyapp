import { useId } from "react";
import type { Transaction } from "../lib/api";
import { currencyBalances, recentCrossRates } from "../lib/currencyBalance";
import { currencyDisplayName } from "../lib/currencyCatalog";
import { formatDateForDisplay, type DateFormat } from "../lib/date";

type Props = { transactions: Transaction[]; today: string; currencies: string[]; dateFormat: DateFormat };

const formatBalance = new Intl.NumberFormat("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function VisibleCurrencyBalances({ transactions, today, currencies, dateFormat }: Props) {
  const titleId = useId();
  if (currencies.length === 0) return null;

  const balances = currencyBalances(transactions, today);
  const enabled = new Set(currencies);
  const rates = recentCrossRates(transactions, today).filter(({ target }) => enabled.has(target));

  return (
    <section className="currency-balances" aria-labelledby={titleId}>
      <h3 id={titleId}>Currency balances</h3>
      <ul className="currency-balances-list" role="list" tabIndex={0} aria-labelledby={titleId}>
        {currencies.map((currency) => {
          const balance = balances[currency];
          const name = currencyDisplayName(currency);
          const estimates = balance === undefined ? [] : rates.filter(({ source }) => source === currency);
          return (
            <li key={currency} className="currency-account">
              <div className="currency-account-main">
                <span className="currency-account-code">{currency}</span>
                <span className="currency-account-name" title={name}>{name}</span>
                {balance === undefined ? <span className="currency-account-empty">No balance yet</span> : (
                  <strong className="currency-account-amount">
                    {formatBalance.format(balance / 100)}
                  </strong>
                )}
              </div>
              {balance !== undefined && estimates.length > 0 ? (
                <ul className="currency-account-estimates">
                  {estimates.map(({ target, rate, date }) => (
                    <li key={target} title={`Based on purchase on ${formatDateForDisplay(date, dateFormat)}. 1 ${currency} ≈ ${rate.toLocaleString("en-US", { maximumFractionDigits: 6 })} ${target}`}>
                      <span>Estimated in {target}</span>
                      <span>≈ {formatBalance.format(balance / 100 * rate)} {target}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
