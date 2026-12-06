import { SalaryEvent } from "../lib/api";
import { formatDateForDisplay } from "../lib/date";
import type { DateFormat } from "../lib/date";
import { rub } from "../lib/money";
import { AppIcon } from "./AppIcon";

type SalariesPanelProps = {
  salaries: SalaryEvent[];
  dateFormat: DateFormat;
  isPickingSalaryDate: boolean;
  onCancelPickingSalary: () => void;
  onBeginAddSalary: () => void;
  onEditSalary: (salary: SalaryEvent) => void;
  onDeleteSalary: (id: string) => void;
};

export function SalariesPanel(props: SalariesPanelProps) {
  const {
    salaries,
    dateFormat,
    isPickingSalaryDate,
    onCancelPickingSalary,
    onBeginAddSalary,
    onEditSalary,
    onDeleteSalary,
  } = props;
  const actionLabel = isPickingSalaryDate ? "Cancel picking salary date" : "Add salary";

  return (
    <section className="salaries-panel" aria-label="Salaries this month" data-picking={isPickingSalaryDate}>
      <header className="salaries-panel-heading">
        <h2>{isPickingSalaryDate ? "Pick a salary date" : "Salaries this month"}</h2>
        <button type="button" onClick={isPickingSalaryDate ? onCancelPickingSalary : onBeginAddSalary}
          title={actionLabel} aria-label={actionLabel} className="icon-button">
          <AppIcon name={isPickingSalaryDate ? "close" : "add"} />
        </button>
      </header>

      {salaries.length > 0 ? (
        <ul className="salaries-panel-list" role="list" tabIndex={0} aria-label="Salary payments">
          {salaries.map((salary) => (
            <li key={salary.id} className="salary-payment">
              <div className="salary-payment-copy">
                <b title={salary.title}>{salary.title}</b>
                <span>
                  <time dateTime={salary.date}>{formatDateForDisplay(salary.date, dateFormat)}</time>
                  {salary.generated ? " · Auto" : ""}
                </span>
              </div>
              <strong className="salary-payment-amount">{rub(salary.amount)}</strong>
              {!salary.generated ? (
                <div className="salary-payment-actions">
                  <button type="button" className="edit-pencil-btn" title="Edit salary" aria-label="Edit salary"
                    onClick={() => onEditSalary(salary)}>
                    <AppIcon name="edit" size={14} />
                  </button>
                  <button type="button" className="icon-button" title="Delete salary" aria-label="Delete salary"
                    onClick={() => onDeleteSalary(salary.id)}>
                    <AppIcon name="delete" size={14} />
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : <p className="salaries-panel-empty">No salaries scheduled this month.</p>}
    </section>
  );
}
