import { useMemo } from "react";
import { AppData } from "../lib/api";
import { formatDateForDisplay, ymFromYmd } from "../lib/date";
import type { DateFormat } from "../lib/date";
import { rub } from "../lib/money";
import { isRubleExchangeOutflow } from "../lib/currencyExchange";
import { monthlyForeignExpenseTotals, monthlyForeignIncomeTotals } from "../lib/monthlySummary";
import type { MonthlyCategory } from "../lib/monthlySummary";
import { getLatestPaidVacationAverageReference } from "../lib/russianVacation";
import { ForeignCurrencyPopover } from "./ForeignCurrencyPopover";
import type { RussianProductionCalendarDay } from "../lib/russianProductionCalendar";

type GeneralStatsSurfaceProps = {
  data: AppData | null;
  categories: MonthlyCategory[];
  monthKey: string;
  year: number;
  today: string;
  vacationAverageDailyPay: number;
  dateFormat: DateFormat;
  productionCalendarDays?: ReadonlyMap<string, RussianProductionCalendarDay> | null;
};

export function GeneralStatsSurface(props: GeneralStatsSurfaceProps) {
  const { data, categories, monthKey, year, today, vacationAverageDailyPay, dateFormat, productionCalendarDays } = props;
  const foreignIncome = useMemo(() => monthlyForeignIncomeTotals(data?.transactions ?? [], monthKey, today), [data?.transactions, monthKey, today]);
  const foreignExpenses = useMemo(() => monthlyForeignExpenseTotals(categories), [categories]);
  const monthTotals = useMemo(() => {
    let inc = 0;
    let exp = 0;
    if (!data) return { inc, exp };

    for (const t of data.transactions) {
      if (t.exclude_from_statistics) continue;
      if (ymFromYmd(t.date) !== monthKey) continue;
      if (t.date > today) continue;
      if (t.type === "income" && !t.currency) inc += t.amount;
      if ((t.type === "expense" && !t.currency) || isRubleExchangeOutflow(t)) exp += t.amount;
    }

    for (const s of data.salaryEvents ?? []) {
      if (ymFromYmd(s.date) === monthKey && s.date <= today) inc += s.amount;
    }

    return { inc, exp };
  }, [data, monthKey, today]);

  const yearTotals = useMemo(() => {
    let incomeTotal = 0;
    let salaryAndVacationIncome = 0;
    if (!data) return { incomeTotal, salaryAndVacationIncome };

    const yearStart = `${year}-01-01`;
    const yearEnd = `${year}-12-31`;
    const salaryVacationPattern = /(salary|advance|vacation|зарп|аванс|отпуск)/i;

    for (const t of data.transactions) {
      if (t.exclude_from_statistics || t.currency) continue;
      if (t.date < yearStart || t.date > yearEnd || t.date > today) continue;
      if (t.type !== "income") continue;
      incomeTotal += t.amount;

      const salaryHint = `${t.category ?? ""} ${t.note ?? ""}`;
      if (salaryVacationPattern.test(salaryHint)) {
        salaryAndVacationIncome += t.amount;
      }
    }

    for (const s of data.salaryEvents ?? []) {
      if (s.date < yearStart || s.date > yearEnd || s.date > today) continue;
      incomeTotal += s.amount;
      salaryAndVacationIncome += s.amount;
    }

    return { incomeTotal, salaryAndVacationIncome };
  }, [data, today, year]);

  const latestPaidVacationAverageReference = useMemo(() => {
    if (!data) return null;
    return getLatestPaidVacationAverageReference({
      salaryEvents: data.salaryEvents ?? [],
      vacations: data.vacations ?? [],
      today,
      productionCalendarDays,
    });
  }, [data, productionCalendarDays, today]);

  const net = monthTotals.inc - monthTotals.exp;

  return (
    <section className="month-summary" aria-label="Month overview">
      <header className="month-summary-heading">
        <h2>Month overview</h2>
        {monthKey === ymFromYmd(today) ? (
          <span>Through <time dateTime={today}>{formatDateForDisplay(today, dateFormat)}</time></span>
        ) : null}
      </header>
      <dl className="month-summary-metrics">
        <div className="month-metric">
          <dt>Received</dt>
          <dd>{rub(monthTotals.inc)}<ForeignCurrencyPopover amounts={foreignIncome} type="income" /></dd>
        </div>
        <div className="month-metric">
          <dt>Spent</dt>
          <dd>{rub(monthTotals.exp)}<ForeignCurrencyPopover amounts={foreignExpenses} type="expense" /></dd>
        </div>
        <div className="month-metric month-metric-net" data-negative={net < 0}>
          <dt>Net in RUB</dt>
          <dd>{rub(net)}</dd>
        </div>
      </dl>
      <dl className="month-summary-reference">
        <div><dt>Year income</dt><dd>{rub(yearTotals.incomeTotal)}</dd></div>
        <div><dt>Year salary and vacation</dt><dd>{rub(yearTotals.salaryAndVacationIncome)}</dd></div>
        <div>
          <dt title="Vacation average per day">Vacation average / day</dt>
          <dd>{rub(vacationAverageDailyPay)}</dd>
          {latestPaidVacationAverageReference ? (
            <dd className="month-summary-reference-note">
              Last paid average {rub(Math.round(latestPaidVacationAverageReference.averageDailyPay))}
            </dd>
          ) : null}
        </div>
      </dl>
    </section>
  );
}
