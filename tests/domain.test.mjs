import assert from "node:assert/strict";
import { test } from "node:test";
import { loadAppModule } from "./loadAppModule.mjs";

const dates = await loadAppModule("/src/lib/date.ts");
const money = await loadAppModule("/src/lib/money.ts");
const plannedExpenseEstimate = await loadAppModule("/src/lib/plannedExpenseEstimate.ts");
const salary = await loadAppModule("/src/lib/salary.ts");
const savingsPlan = await loadAppModule("/src/lib/savingsPlan.ts");
const currencyBalance = await loadAppModule("/src/lib/currencyBalance.ts");

test("currency budget rates use recorded exchanges and connected purchase rates", () => {
  const transactions = [
    { type: "currency_exchange", date: "2026-01-01", currency: "USD", amount: 10000, foreign_amount: 100 },
    { type: "expense", date: "2026-01-02", currency: "USD", amount: 100, purchase_currency: "ILS", purchase_amount: 300 },
    { type: "currency_exchange", date: "2026-01-04", currency: "EUR", amount: 10000, foreign_amount: 100 },
  ];
  const rates = currencyBalance.rubCurrencyRates(transactions, "2026-01-03");
  assert.deepEqual(rates.map(({ target }) => target), ["ILS", "USD"]);
  assert.equal(rates.find(({ target }) => target === "USD").rate, 0.01);
  assert.equal(rates.find(({ target }) => target === "ILS").rate, 0.03);
  assert.equal(rates.find(({ target }) => target === "ILS").date, "2026-01-01");
});

test("foreign exchanges debit the source currency and credit the received currency", async () => {
  const monthlySummary = await loadAppModule("/src/lib/monthlySummary.ts");
  const marketRates = await loadAppModule("/src/lib/marketRates.ts");
  const date = "2026-01-03";
  const transactions = [
    { id: "legacy", type: "currency_exchange", date, category: "Currency exchange", currency: "USD", amount: 900_000, foreign_amount: 10_000 },
    { id: "cross", type: "currency_exchange", date, category: "Currency exchange", source_currency: "USD", currency: "EUR", amount: 4_000, foreign_amount: 3_600 },
    { id: "into-rubles", type: "currency_exchange", date, category: "Currency exchange", source_currency: "EUR", currency: "RUB", amount: 1_000, foreign_amount: 100_000 },
  ];
  assert.deepEqual(currencyBalance.currencyBalances(transactions, date), { USD: 6_000, EUR: 2_600 });
  assert.equal(currencyBalance.currencyConversionRate(transactions, date, "USD", "EUR").rate, 0.9);
  assert.equal(currencyBalance.currencyConversionRate(transactions, date, "EUR", "RUB").rate, 100);
  assert.equal(currencyBalance.exchangeRateHistory(transactions, date)["EUR:USD"][0].id, "cross");
  assert.equal(currencyBalance.exchangeRateHistory(transactions, date).USD[0].id, "legacy");
  assert.equal(currencyBalance.exchangeRate(transactions[2]), "1 RUB = 0.01 EUR");
  assert.deepEqual(marketRates.pendingMarketPairs(transactions, date, []).map(({ key }) => key), ["exchange:USD", "exchange:EUR:USD", "exchange:RUB:EUR"]);
  const categories = monthlySummary.buildMonthlyCategories(transactions, [], "2026-01", date);
  assert.equal(categories.length, 1);
  assert.equal(categories[0].amount, 900_000);
});

test("savings card limit follows income and stays between 1,000 and 5,000 rubles", () => {
  const base = {
    settings: { salaryConfigs: [{ effectiveFrom: "2026-01-01", amount: 9_000_000 }] },
    transactions: [],
  };
  assert.equal(savingsPlan.buildSavingsPlan(base, [], "2026-09-23").maxCardAmount, 270_000);
  assert.equal(savingsPlan.buildSavingsPlan({ ...base, settings: { salaryConfigs: [] } }, [], "2026-09-23").maxCardAmount, 100_000);
  assert.equal(savingsPlan.buildSavingsPlan({ ...base, settings: { salaryConfigs: [{ effectiveFrom: "2026-01-01", amount: 30_000_000 }] } }, [], "2026-09-23").maxCardAmount, 500_000);
});

test("savings forecast uses recent closures on different days", () => {
  const goal = {
    createdAt: "2026-09-01", targetAmount: 120_000_00,
    cards: [
      { amount: 100_000, completed: true, completedAt: "2026-09-02" },
      { amount: 100_000, completed: true, completedAt: "2026-09-03" },
    ],
  };
  assert.equal(savingsPlan.estimateSavingsDays(goal, 200_000, "2026-09-03"), 177);
  assert.equal(savingsPlan.estimateSavingsDays(goal, 200_000, "2026-09-02"), null);
});

function config(overrides = {}) {
  return {
    id: "scheduled",
    effectiveFrom: "2026-01-01",
    amount: 10_000_000,
    autoGenerate: true,
    advancePercent: 50,
    advanceDay: 20,
    salaryDay: 5,
    ...overrides,
  };
}

test("decimal amounts round to kopecks without binary floating point errors", () => {
  for (const [input, expected] of [
    ["1.005", 101],
    ["10.075", 1008],
    ["-1.005", -101],
    ["1 234,56", 123456],
    ["1\u00a0234,56", 123456],
    ["1\u202f234,56", 123456],
    ["0,01", 1],
    [".50", 50],
    ["42", 4200],
    ["0", 0],
  ]) {
    assert.equal(money.toKop(input), expected, input);
  }
});

test("invalid and unsafe amounts cannot enter integer money calculations", () => {
  for (const input of ["", "Infinity", "NaN", "0x10", "1,2,3", "100 rubles", "90071992547409.92"]) {
    assert.equal(money.toKop(input), 0, input);
  }
  assert.equal(money.toKop("90071992547409.91"), Number.MAX_SAFE_INTEGER);
});

test("planned expense estimate follows weekday and week of month, then falls back", () => {
  const transactions = [
    { type: "expense", date: "2026-07-02", category: " Badminton ", amount: 1188000 },
    { type: "expense", date: "2026-08-06", category: "badminton", amount: 1188000 },
    { type: "expense", date: "2026-09-03", category: "Badminton", amount: 1188000 },
    { type: "expense", date: "2026-07-05", category: "Badminton", amount: 600000 },
    { type: "expense", date: "2026-08-02", category: "Badminton", amount: 600000 },
    { type: "expense", date: "2026-09-06", category: "Badminton", amount: 600000 },
    { type: "expense", date: "2026-07-09", category: "Badminton", amount: 2000000 },
    { type: "planned_expense", date: "2026-09-10", category: "Badminton", amount: 9000000 },
    { type: "expense", date: "2026-09-11", category: "Badminton", amount: 8000000, exclude_from_statistics: true },
    { type: "expense", date: "2026-09-12", category: "Transport", amount: 500000 },
    { type: "expense", date: "2026-09-03", category: "Badminton", amount: 123400, currency: "KGS" },
    { type: "expense", date: "2026-11-05", category: "Badminton", amount: 9000000 },
  ];
  assert.equal(plannedExpenseEstimate.averageExpenseAmount(transactions, "BADMINTON", "2026-10-01"), 1188000);
  assert.equal(plannedExpenseEstimate.averageExpenseAmount(transactions, "BADMINTON", "2026-10-01", "KGS"), 123400);
  assert.equal(plannedExpenseEstimate.averageExpenseAmount(transactions, "BADMINTON", "2026-10-01", "USD"), null);
  assert.equal(plannedExpenseEstimate.averageExpenseAmount(transactions, "Badminton", "2026-10-04"), 600000);
  assert.equal(plannedExpenseEstimate.averageExpenseAmount(transactions, "Badminton", "2026-10-08"), 2000000);
  assert.equal(plannedExpenseEstimate.averageExpenseAmount(transactions, "Badminton", "2026-10-15"), 1391000);
  assert.equal(plannedExpenseEstimate.averageExpenseAmount(transactions, "Badminton", "2026-10-06"), 1052000);
  assert.equal(plannedExpenseEstimate.averageExpenseAmount(transactions, "Unknown", "2026-10-01"), null);
  assert.equal(plannedExpenseEstimate.averageExpenseAmount(transactions, "  ", "2026-10-01"), null);
  assert.equal(plannedExpenseEstimate.averageExpenseAmount(transactions, "Badminton", "invalid"), null);
});

test("date parsing validates ISO dates and dates in the selected display format", () => {
  for (const format of ["dd-mm-yyyy", "mm-dd-yyyy", "yyyy-mm-dd"]) {
    assert.equal(dates.parseDisplayDate("2026-02-31", format), null);
    assert.equal(dates.parseDisplayDate("2026-13-01", format), null);
    assert.equal(dates.parseDisplayDate("2026-02-29", format), null);
    assert.equal(dates.parseDisplayDate("2024-02-29", format), "2024-02-29");
  }
  assert.equal(dates.parseDisplayDate("31-02-2026", "dd-mm-yyyy"), null);
  assert.equal(dates.parseDisplayDate("02-29-2024", "mm-dd-yyyy"), "2024-02-29");
  assert.equal(dates.parseDisplayDate(" 05-09-2026 ", "dd-mm-yyyy"), "2026-09-05");
});

test("inclusive calendar days do not change at daylight saving transitions", () => {
  const originalTimezone = process.env.TZ;
  try {
    for (const timezone of ["America/New_York", "Europe/Berlin", "Europe/Moscow"]) {
      process.env.TZ = timezone;
      assert.equal(dates.inclusiveDays("2026-03-07", "2026-03-09"), 3, timezone);
      assert.equal(dates.inclusiveDays("2026-03-28", "2026-03-30"), 3, timezone);
      assert.equal(dates.inclusiveDays("2026-10-31", "2026-11-02"), 3, timezone);
      assert.equal(dates.overlapInclusiveDays("2026-03-01", "2026-03-31", "2026-03-07", "2026-03-09"), 3, timezone);
    }
  } finally {
    if (originalTimezone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimezone;
  }
  assert.equal(dates.inclusiveDays("2026-09-05", "2026-09-05"), 1);
  assert.equal(dates.inclusiveDays("2026-09-06", "2026-09-05"), 0);
  assert.equal(dates.inclusiveDays("2026-02-31", "2026-03-05"), 0);
});

test("an advance moved out of the next month remains visible at the end of the range", () => {
  for (const [effectiveFrom, date] of [["2026-02-01", "2026-01-30"], ["2023-01-01", "2022-12-30"]]) {
    const events = salary.buildAutoSalaryEvents([config({ effectiveFrom, advanceDay: 1 })], date, date);
    assert.equal(events.length, 1);
    assert.equal(events[0].date, date);
    assert.equal(events[0].amount, 5_000_000);
    assert.equal(events[0].accrualMonth, effectiveFrom.slice(0, 7));
    assert.equal(events[0].payoutType, "advance");
  }
});

test("salary changes apply to the accrual month and preserve the previous month's final payout", () => {
  const events = salary.buildAutoSalaryEvents([
    config({ id: "old", amount: 16_008_000 }),
    config({ id: "raise", effectiveFrom: "2026-09-01", amount: 20_000_000 }),
  ], "2026-09-01", "2026-10-10");
  assert.deepEqual(events.map(({ date, amount, accrualMonth }) => [date, amount, accrualMonth]), [
    ["2026-09-04", 8_004_000, "2026-08"],
    ["2026-09-18", 10_000_000, "2026-09"],
    ["2026-10-05", 10_000_000, "2026-09"],
  ]);
});

test("invalid payroll dates are rejected before they roll into another month", () => {
  assert.deepEqual(salary.buildAutoSalaryEvents([config()], "2026-02-31", "2026-03-31"), []);
  assert.deepEqual(salary.normalizeSalaryConfigs([config({ effectiveFrom: "2026-02-31" })]), []);
  assert.equal(salary.findSalaryConfigForAccrualMonth([config()], "2026-13"), null);
  const estimate = {
    enteredAmount: 10_000_000,
    payoutDate: "2026-09-20",
    accrualMonth: "2026-09",
    title: "Salary",
    salaryConfigs: [config()],
    salaryEvents: [],
    vacations: [],
    workSchedule: "5/2",
    offDays: [],
  };
  assert.equal(salary.estimateManualSalaryForDate({ ...estimate, payoutDate: "2026-02-31" }), null);
  assert.equal(salary.estimateManualSalaryForDate({ ...estimate, accrualMonth: "2026-13" }), null);
});


test("foreign income does not affect ruble savings plan", () => {
  const data = { settings: { salaryConfigs: [] }, transactions: [{ type: "income", date: "2026-09-01", amount: 30000000, currency: "USD" }] };
  assert.equal(savingsPlan.buildSavingsPlan(data, [], "2026-09-23").maxCardAmount, 100000);
});


test("received vacation pay is shown before vacation starts and matches the nearest vacation", async () => {
  const { getLatestPaidVacationAverageReference } = await loadAppModule("/src/lib/russianVacation.ts");
  const vacations = [
    { id: "old", start_date: "2026-07-27", end_date: "2026-08-09", vacation_type: "paid" },
    { id: "next", start_date: "2026-11-03", end_date: "2026-11-03", vacation_type: "paid" },
    { id: "later", start_date: "2026-11-20", end_date: "2026-11-20", vacation_type: "paid" },
  ];
  const salaryEvents = [
    { id: "old-pay", date: "2026-07-14", amount: 7611956, kind: "vacation_pay" },
    { id: "next-pay", date: "2026-10-29", amount: 578098, kind: "vacation_pay" },
    { id: "future-pay", date: "2026-11-10", amount: 1000000, kind: "vacation_pay" },
  ];
  const result = getLatestPaidVacationAverageReference({ vacations, salaryEvents, today: "2026-11-01" });
  assert.equal(result.vacation.id, "next");
  assert.equal(result.vacationPayEvent.id, "next-pay");
  assert.equal(result.chargeableDays, 1);
  assert.equal(result.averageDailyPay, 578098);
  const beforePayment = getLatestPaidVacationAverageReference({ vacations, salaryEvents, today: "2026-10-28" });
  assert.equal(beforePayment.vacation.id, "old");
});
