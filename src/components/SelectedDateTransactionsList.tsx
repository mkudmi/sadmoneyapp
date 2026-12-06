import { SalaryEvent, Transaction } from "../lib/api";
import { rub } from "../lib/money";
import { exchangeRate } from "../lib/currencyBalance";
import { formatExchangeAmounts } from "../lib/currencyExchange";
import { AppIcon } from "./AppIcon";

type SelectedDateTransactionsListProps = {
  salaryEventsForSelectedDate: SalaryEvent[];
  plannedAfterExpensesForSelectedDate: number | null;
  transactionsForSelectedDate: Transaction[];
  recurringIds: ReadonlySet<string>;
  onMarkPlannedAsPaid: (tx: Transaction) => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
};

export function SelectedDateTransactionsList(props: SelectedDateTransactionsListProps) {
  const {
    salaryEventsForSelectedDate,
    plannedAfterExpensesForSelectedDate,
    transactionsForSelectedDate,
    recurringIds,
    onMarkPlannedAsPaid,
    onEditTransaction,
    onDeleteTransaction,
  } = props;

  return (
    <section className="selected-date-transactions" aria-label="Day activity">
      <h3>Day activity</h3>

      <div className="day-activity-list" tabIndex={transactionsForSelectedDate.length + salaryEventsForSelectedDate.length > 2 ? 0 : undefined}>
        {!transactionsForSelectedDate.length && !salaryEventsForSelectedDate.length && plannedAfterExpensesForSelectedDate === null ? (
          <p className="day-activity-empty">No transactions for this day.</p>
        ) : null}
        {salaryEventsForSelectedDate.map((salaryEvent) => (
          <div key={salaryEvent.id} className="day-activity-row">
            <div className="transaction-row-content">
              <b>{salaryEvent.title}</b>
              {salaryEvent.generated ? <div className="transaction-row-note">Scheduled salary</div> : null}
            </div>
            <div className="day-activity-value">
              <b className="day-activity-amount" data-kind="income">+ {rub(salaryEvent.amount)}</b>
            </div>
          </div>
        ))}

        {plannedAfterExpensesForSelectedDate !== null ? (
          <div className="day-activity-row">
            <b>After planned expenses</b>
            <div className="day-activity-value">
              <b className="day-activity-amount">{rub(plannedAfterExpensesForSelectedDate)}</b>
            </div>
          </div>
        ) : null}

        {transactionsForSelectedDate.map((t) => (
          <div key={t.id} className="day-activity-row">
            <div className="transaction-row-content">
              <div>
                <b>{t.category || "Uncategorized"}</b>
                {t.debt_person ? <span className="transaction-row-note"> · {t.debt_person}</span> : null}
              </div>
              {t.type === "currency_exchange" ? <div className="transaction-row-note">{exchangeRate(t)}</div> : null}
              {t.purchase_currency && t.purchase_amount ? <div className="transaction-row-note">Purchase: {(t.purchase_amount / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })} {t.purchase_currency}</div> : null}
              {t.type === "expense" && t.was_planned ? (
                <div className="transaction-row-status">
                  <span className="transaction-status-badge transaction-status-paid">Paid · planned expense</span>
                </div>
              ) : null}
              {t.type === "planned_expense" ? (
                <div className="transaction-row-status">
                  <span className="transaction-status-badge">{recurringIds.has(t.id) ? "Recurring payment" : "Planned expense"}</span>
                </div>
              ) : null}
              {t.exclude_from_statistics ? (
                <div className="transaction-row-status">
                  <span className="transaction-status-badge">Excluded from statistics</span>
                </div>
              ) : null}
              {t.note ? <div className="transaction-row-note">{t.note}</div> : null}
            </div>

            <div className="day-activity-value">
              <b className="day-activity-amount" data-kind={t.type}>
                {t.type === "currency_exchange" ? formatExchangeAmounts(t) : (
                  <>{t.type === "income" ? "+" : "−"} {t.currency ? `${(t.amount / 100).toLocaleString("ru-RU")} ${t.currency}` : rub(t.amount)}</>
                )}
              </b>
              <div className="day-activity-actions">
                {t.type === "planned_expense" ? (
                  <button type="button" title="Paid" aria-label="Paid" className="icon-button" data-action="paid" onClick={() => onMarkPlannedAsPaid(t)}>
                    <AppIcon name="check" size={14} />
                  </button>
                ) : null}
                {!recurringIds.has(t.id) && <button type="button" className="edit-pencil-btn" title="Edit" aria-label="Edit" onClick={() => onEditTransaction(t)}>
                  <AppIcon name="edit" size={14} />
                </button>}
                {!recurringIds.has(t.id) && <button type="button" title="Delete" aria-label="Delete" className="icon-button" data-action="delete" onClick={() => onDeleteTransaction(t.id)}>
                  <AppIcon name="delete" size={14} />
                </button>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
