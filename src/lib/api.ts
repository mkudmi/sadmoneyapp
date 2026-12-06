import { invoke } from "@tauri-apps/api/core";
import type { DateFormat } from "./date";
import type { SalaryEventKind } from "./salaryEvent";
import type { RussianProductionCalendarYear } from "./russianProductionCalendar";

export type TxType = "income" | "expense" | "planned_expense" | "currency_exchange";

export type Transaction = {
  id: string;
  date: string; // YYYY-MM-DD
  type: TxType;
  amount: number; // kopecks
  category: string;
  note: string;
  currency?: string | null;
  source_currency?: string | null;
  foreign_amount?: number | null;
  purchase_currency?: string | null;
  purchase_amount?: number | null;
  debt_person?: string | null;
  debt_repaid_amount?: number | null;
  was_planned?: boolean;
  exclude_from_statistics?: boolean;
};

export type SalaryEvent = {
  id: string;
  date: string;
  amount: number; // kopecks
  title: string;
  kind?: SalaryEventKind;
  accrualMonth?: string | null;
  generated?: boolean;
  sourceConfigId?: string | null;
  payoutType?: "advance" | "salary" | null;
};

export type SalaryConfig = {
  id: string;
  effectiveFrom: string;
  amount: number;
  autoGenerate?: boolean;
  advancePercent: number;
  advanceDay: number;
  salaryDay: number;
};

export type Vacation = {
  id: string;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  title: string;
  vacation_type?: "paid" | "unpaid";
};

export type OffDay = {
  id: string;
  date: string; // YYYY-MM-DD
  note: string;
  is_working?: boolean;
};

export type DebtDirection = "payable" | "receivable";

export type Debt = {
  direction?: DebtDirection;
  id: string;
  person: string;
  amount: number; // kopecks
};

export type RecurringPayment = { id: string; title: string; amount: number; startDate: string; frequency: "weekly" | "monthly" | "yearly" };

export type AppData = {
  version: number;
  settings: {
    currency: string;
    visibleBalanceCurrencies?: string[] | null;
    minBalance: number;
    dailyCalcMode: "exclude_payday" | "include_payday";
    txCategories: string[];
    incomeCategories?: string[];
    workSchedule?: "5/2" | "custom";
    saveRemainingDailyLimitToPiggyBank?: boolean;
    lastDailyLimitCarryoverDate?: string;
    language?: "ru" | "en";
    dateFormat?: DateFormat;
    salaryConfigs?: SalaryConfig[];
  };
  piggyBankAmount?: number;
  savingsGoal?: SavingsGoal | null;
  salaryEvents: SalaryEvent[];
  vacations: Vacation[];
  offDays: OffDay[];
  debts?: Debt[];
  transactions: Transaction[];
  recurringPayments?: RecurringPayment[];
};

export type SavingsGoal = {
  title: string;
  note: string;
  targetAmount: number;
  startingAmount: number;
  maxCardAmount: number;
  createdAt: string;
  cardSchemeVersion: number;
  cards: { amount: number; completed: boolean; completedAt?: string | null }[];
};

export type DailyBudgetResult = {
  next_salary_date: string | null;
  days: number;
  available: number;
  per_day: number;
};

export const api = {
  getData: () => invoke<AppData>("get_data"),
  getRecurringOccurrences: (start: string, end: string) => invoke<Transaction[]>("get_recurring_occurrences", { start, end }),
  saveRecurringPayment: (payment: RecurringPayment) => invoke<AppData>("save_recurring_payment", { payment }),
  deleteRecurringPayment: (id: string) => invoke<AppData>("delete_recurring_payment", { id }),
  payRecurringPayment: (id: string, date: string, amount: number) => invoke<AppData>("pay_recurring_payment", { id, date, amount }),
  addTransaction: (tx: Transaction) => invoke<AppData>("add_transaction", { tx }),
  updateTransaction: (tx: Transaction) => invoke<AppData>("update_transaction", { tx }),
  deleteTransaction: (id: string) => invoke<AppData>("delete_transaction", { id }),
  upsertSalaryEvent: (ev: SalaryEvent) => invoke<AppData>("upsert_salary_event", { ev }),
  deleteSalaryEvent: (id: string) => invoke<AppData>("delete_salary_event", { id }),
  setPiggyBankAmount: (amount: number) => invoke<AppData>("set_piggy_bank_amount", { amount }),
  setSavingsGoal: (title: string, note: string, targetAmount: number, maxCardAmount: number) => invoke<AppData>("set_savings_goal", { title, note, targetAmount, maxCardAmount }),
  clearSavingsGoal: () => invoke<AppData>("clear_savings_goal"),
  toggleSavingsCard: (index: number) => invoke<AppData>("toggle_savings_card", { index }),
  upsertVacation: (vac: Vacation) => invoke<AppData>("upsert_vacation", { ev: vac }),
  deleteVacation: (id: string) => invoke<AppData>("delete_vacation", { id }),
  upsertOffDay: (od: OffDay) => invoke<AppData>("upsert_off_day", { ev: od }),
  deleteOffDay: (id: string) => invoke<AppData>("delete_off_day", { id }),
  upsertDebt: (debt: Debt) => invoke<AppData>("upsert_debt", { debt }),
  deleteDebt: (id: string) => invoke<AppData>("delete_debt", { id }),
  exportBackup: () => invoke<string>("export_backup"),
  saveBackupToPath: (path: string) => invoke<void>("save_backup_to_path", { path }),
  saveBackupToDir: (dirPath: string, fileName: string) =>
    invoke<string>("save_backup_to_dir", { dirPath, fileName }),
  importBackup: (backupJson: string) => invoke<AppData>("import_backup", { backupJson }),
  importBackupFromPath: (path: string) => invoke<AppData>("import_backup_from_path", { path }),
  setLanguage: (language: "ru" | "en") => invoke<AppData>("set_language", { language }),
  setVisibleBalanceCurrencies: (currencies: string[]) => invoke<AppData>("set_visible_balance_currencies", { currencies }),
  setDateFormat: (dateFormat: DateFormat) => invoke<AppData>("set_date_format", { dateFormat }),
  setTxCategories: (expenseCategories: string[], incomeCategories: string[]) =>
    invoke<AppData>("set_tx_categories", { expenseCategories, incomeCategories }),
  setUserPreferences: (
    workSchedule: "5/2" | "custom",
    saveRemainingDailyLimitToPiggyBank: boolean,
    lastDailyLimitCarryoverDate: string,
  ) =>
    invoke<AppData>("set_user_preferences", {
      workSchedule,
      saveRemainingDailyLimitToPiggyBank,
      lastDailyLimitCarryoverDate,
    }),
  setSalaryConfigs: (salaryConfigs: SalaryConfig[]) =>
    invoke<AppData>("set_salary_configs", { salaryConfigs }),
  applyDailyLimitCarryover: (amount: number, processedDate: string) =>
    invoke<AppData>("apply_daily_limit_carryover", { amount, processedDate }),
  calcDailyBudget: (fromDate: string) => invoke<DailyBudgetResult>("calc_daily_budget", { fromDate }),
  forecastDailyBudget: (asOfDate: string, targetDate: string) => invoke<DailyBudgetResult>("forecast_daily_budget", { asOfDate, targetDate }),
  loadConsultantProductionCalendar: (year: number) =>
    invoke<RussianProductionCalendarYear>("load_consultant_production_calendar", { year }),
};
