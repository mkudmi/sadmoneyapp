import { useId, useState } from "react";
import { useDialogFocus } from "../hooks/useDialogFocus";
import { formatForeignAmount, rub } from "../lib/money";
import type { MonthlyCategory } from "../lib/monthlySummary";
import { AppIcon } from "./AppIcon";

function CategoryAmounts({ item }: { item: MonthlyCategory }) {
  const foreignAmounts = Object.entries(item.foreignAmounts ?? {}).sort(([a], [b]) => a.localeCompare(b));
  const amounts = [
    ...((item.amount !== 0 || foreignAmounts.length === 0) ? [rub(item.amount)] : []),
    ...foreignAmounts.map(([currency, amount]) => formatForeignAmount(amount, currency)),
  ];
  return (
    <div className="category-ledger-amounts">
      {amounts.map((amount, index) => <span key={index}>{amount}</span>)}
    </div>
  );
}

function CategoryList({ items, type }: { items: MonthlyCategory[]; type: MonthlyCategory["type"] }) {
  if (items.length === 0) {
    return <p className="category-ledger-empty">{type === "expense" ? "No expenses this month." : "No income this month."}</p>;
  }

  return (
    <ul className="category-ledger" role="list" tabIndex={items.length > 2 ? 0 : undefined}
      aria-label={type === "expense" ? "Expense categories" : "Income categories"}>
      {items.map((item) => (
        <li key={item.category}>
          <span className="category-ledger-name" title={item.category}>{item.category}</span>
          <CategoryAmounts item={item} />
        </li>
      ))}
    </ul>
  );
}

export function TopCategoriesPanel({ categories }: { categories: MonthlyCategory[] }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<MonthlyCategory["type"] | null>(null);
  const titleId = useId();
  const modalTitleId = useId();
  const dialogRef = useDialogFocus(modalOpen);
  const income = categories.filter(({ type }) => type === "income");
  const expenses = categories.filter(({ type }) => type === "expense");
  const type = selected ?? (expenses.length === 0 && income.length > 0 ? "income" : "expense");

  return (
    <>
      <section className="month-categories" aria-labelledby={titleId}>
        <header className="month-categories-heading">
          <h3 id={titleId}>Month categories</h3>
          <button type="button" className="icon-button" onClick={() => setModalOpen(true)} aria-label="View all categories" title="View all categories">
            <AppIcon name="expand" size={15} />
          </button>
        </header>
        <div className="month-category-filter" role="group" aria-label="Category type">
          <button type="button" aria-pressed={type === "expense"} onClick={() => setSelected("expense")}>Expenses</button>
          <button type="button" aria-pressed={type === "income"} onClick={() => setSelected("income")}>Income</button>
        </div>
        <CategoryList key={type} type={type} items={type === "expense" ? expenses : income} />
      </section>

      {modalOpen ? (
        <div className="modal-backdrop month-categories-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setModalOpen(false);
        }}>
          <div ref={dialogRef} className="modal-panel month-categories-dialog" tabIndex={-1}
            role="dialog" aria-modal="true" aria-labelledby={modalTitleId} onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation();
                setModalOpen(false);
              }
            }}>
            <header className="month-categories-heading">
              <h2 id={modalTitleId}>Month categories</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close" className="icon-button">
                <AppIcon name="close" size={16} />
              </button>
            </header>
            <div className="month-categories-columns">
              <section>
                <h3>Expenses</h3>
                <CategoryList type="expense" items={expenses} />
              </section>
              <section>
                <h3>Income</h3>
                <CategoryList type="income" items={income} />
              </section>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
