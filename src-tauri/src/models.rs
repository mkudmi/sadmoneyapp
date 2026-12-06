use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct AppData {
    pub version: i32,
    pub settings: Settings,
    #[serde(rename = "piggyBankAmount")]
    #[serde(default)]
    pub piggy_bank_amount: i64,
    #[serde(rename = "savingsGoal")]
    pub savings_goal: Option<SavingsGoal>,
    #[serde(rename = "salaryEvents")]
    pub salary_events: Vec<SalaryEvent>,
    pub vacations: Vec<Vacation>,
    #[serde(rename = "offDays")]
    pub off_days: Vec<OffDay>,
    #[serde(default)]
    pub debts: Vec<Debt>,
    pub transactions: Vec<Transaction>,
    #[serde(rename = "recurringPayments", default)]
    pub recurring_payments: Vec<RecurringPayment>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecurringPayment {
    pub id: String,
    pub title: String,
    pub amount: i64,
    pub start_date: String,
    pub frequency: RecurringFrequency,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RecurringFrequency { Weekly, Monthly, Yearly }

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SavingsGoal {
    pub title: String,
    #[serde(default)]
    pub note: String,
    #[serde(rename = "targetAmount")]
    pub target_amount: i64,
    #[serde(rename = "startingAmount")]
    pub starting_amount: i64,
    #[serde(rename = "maxCardAmount", default)]
    pub max_card_amount: i64,
    #[serde(rename = "createdAt", default)]
    pub created_at: String,
    #[serde(rename = "cardSchemeVersion", default)]
    pub card_scheme_version: u8,
    pub cards: Vec<SavingsCard>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SavingsCard {
    pub amount: i64,
    #[serde(default)]
    pub completed: bool,
    #[serde(rename = "completedAt", default)]
    pub completed_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OffDay {
    pub id: String,
    pub date: String, // YYYY-MM-DD
    pub note: String,
    #[serde(default)]
    pub is_working: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Vacation {
    pub id: String,
    pub start_date: String, // YYYY-MM-DD
    pub end_date: String,   // YYYY-MM-DD
    pub title: String,
    #[serde(default = "default_vacation_type")]
    pub vacation_type: VacationType,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum VacationType {
    #[default]
    Paid,
    Unpaid,
}

fn default_vacation_type() -> VacationType {
    VacationType::Paid
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    pub currency: String,
    /// "подушка", копейки
    #[serde(rename = "minBalance")]
    pub min_balance: i64,
    /// exclude_payday | include_payday
    #[serde(rename = "dailyCalcMode")]
    #[serde(default)]
    pub daily_calc_mode: DailyCalcMode,
    #[serde(rename = "txCategories")]
    #[serde(default = "default_tx_categories")]
    pub tx_categories: Vec<String>,
    #[serde(rename = "incomeCategories")]
    #[serde(default = "default_income_categories")]
    pub income_categories: Vec<String>,
    #[serde(rename = "workSchedule")]
    #[serde(default)]
    pub work_schedule: WorkSchedule,
    #[serde(rename = "saveRemainingDailyLimitToPiggyBank")]
    #[serde(default)]
    pub save_remaining_daily_limit_to_piggy_bank: bool,
    #[serde(rename = "lastDailyLimitCarryoverDate")]
    #[serde(default)]
    pub last_daily_limit_carryover_date: String,
    #[serde(default = "default_language")]
    pub language: String,
    #[serde(rename = "dateFormat")]
    #[serde(default = "default_date_format")]
    pub date_format: String,
    #[serde(rename = "salaryConfigs")]
    #[serde(default)]
    pub salary_configs: Vec<SalaryConfig>,
    #[serde(rename = "visibleBalanceCurrencies", default, skip_serializing_if = "Option::is_none")]
    pub visible_balance_currencies: Option<Vec<String>>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum DailyCalcMode {
    #[default]
    ExcludePayday,
    IncludePayday,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub enum WorkSchedule {
    #[default]
    #[serde(rename = "5/2")]
    FiveTwo,
    #[serde(rename = "custom")]
    Custom,
}

fn default_tx_categories() -> Vec<String> {
    vec![
        "Groceries".to_string(),
        "Fuel".to_string(),
        "Debt".to_string(),
    ]
}

fn default_language() -> String {
    "en".to_string()
}

fn default_date_format() -> String {
    "dd-mm-yyyy".to_string()
}

fn default_income_categories() -> Vec<String> {
    vec![
        "Salary".to_string(),
        "Advance".to_string(),
        "Side Job".to_string(),
        "Cashback".to_string(),
    ]
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            currency: "RUB".to_string(),
            min_balance: 0,
            daily_calc_mode: DailyCalcMode::default(),
            tx_categories: default_tx_categories(),
            income_categories: default_income_categories(),
            work_schedule: WorkSchedule::default(),
            save_remaining_daily_limit_to_piggy_bank: false,
            last_daily_limit_carryover_date: String::new(),
            language: default_language(),
            date_format: default_date_format(),
            salary_configs: vec![],
            visible_balance_currencies: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SalaryEvent {
    pub id: String,
    pub date: String, // YYYY-MM-DD
    pub amount: i64,  // копейки
    pub title: String,
    #[serde(rename = "accrualMonth")]
    #[serde(default)]
    pub accrual_month: Option<String>,
    #[serde(default = "default_salary_event_kind")]
    pub kind: SalaryEventKind,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SalaryConfig {
    pub id: String,
    #[serde(rename = "effectiveFrom")]
    pub effective_from: String,
    pub amount: i64,
    #[serde(rename = "autoGenerate", default)]
    pub auto_generate: bool,
    #[serde(rename = "advancePercent")]
    pub advance_percent: i32,
    #[serde(rename = "advanceDay")]
    pub advance_day: u32,
    #[serde(rename = "salaryDay")]
    pub salary_day: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SalaryEventKind {
    #[default]
    Regular,
    VacationPay,
    Excluded,
}

fn default_salary_event_kind() -> SalaryEventKind {
    SalaryEventKind::Regular
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum TxType {
    Income,
    Expense,
    PlannedExpense,
    CurrencyExchange,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Transaction {
    pub id: String,
    pub date: String, // YYYY-MM-DD
    pub r#type: TxType,
    pub amount: i64, // копейки
    pub category: String,
    pub note: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub currency: Option<String>,
    /// Currency paid for an exchange. Older records implicitly paid in RUB.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub source_currency: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub foreign_amount: Option<i64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub purchase_currency: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub purchase_amount: Option<i64>,
    #[serde(default)]
    pub debt_person: Option<String>,
    /// Actual debt reduction, which can be smaller than the expense amount.
    /// Missing in older backups, where repayments used the full amount.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub debt_repaid_amount: Option<i64>,
    /// Paid planned expenses affect the balance, but not discretionary daily spending.
    #[serde(default)]
    pub was_planned: bool,
    /// Balance adjustments can be excluded from analytical reports.
    #[serde(default)]
    pub exclude_from_statistics: bool,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DebtDirection {
    #[default]
    Payable,
    Receivable,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Debt {
    #[serde(default)]
    pub direction: DebtDirection,
    pub id: String,
    pub person: String,
    pub amount: i64,
}

impl Default for AppData {
    fn default() -> Self {
        Self {
            version: 1,
            settings: Settings::default(),
            piggy_bank_amount: 0,
            savings_goal: None,
            salary_events: vec![],
            vacations: vec![],
            off_days: vec![],
            debts: vec![],
            transactions: vec![],
            recurring_payments: vec![],
        }
    }
}
