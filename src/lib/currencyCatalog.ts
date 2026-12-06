import isoCurrencyNames from "./currencyNames.json";

// ISO 4217 List One (SIX, 2026-09-17), excluding RUB, test code XTS, and no-currency code XXX.
const codesByRegion = {
  Europe: "ALL BAM BYN CHE CHF CHW CZK DKK EUR GBP GIP HUF ISK MDL MKD NOK PLN RON RSD SEK UAH",
  "Central Asia & Caucasus": "AMD AZN GEL KGS KZT TJS TMT UZS",
  "Middle East": "AED BHD ILS IQD IRR JOD KWD LBP OMR QAR SAR SYP TRY YER",
  "Asia & Pacific": "AFN AUD BDT BND BTN CNY FJD HKD IDR INR JPY KHR KPW KRW LAK LKR MMK MNT MOP MVR MYR NPR NZD PGK PHP PKR SBD SGD THB TOP TWD VND VUV WST XPF",
  Americas: "ARS AWG BBD BMD BOB BOV BRL BSD BZD CAD CLF CLP COP COU CRC CUP DOP FKP GTQ GYD HNL HTG JMD KYD MXN MXV NIO PAB PEN PYG SRD SVC TTD USD USN UYI UYU UYW VED VES XCD XCG XSU",
  Africa: "AOA BIF BWP CDF CVE DJF DZD EGP ERN ETB GHS GMD GNF KES KMF LRD LSL LYD MAD MGA MRU MUR MWK MZN NAD NGN RWF SCR SDG SHP SLE SOS SSP STN SZL TND TZS UGX XAF XOF ZAR ZMW ZWG",
  "International units": "XAD XAG XAU XBA XBB XBC XBD XDR XPD XPT XUA",
};

const regions = Object.entries(codesByRegion).map(([name, codes]) => ({ name, codes: codes.split(" ") }));
export const foreignCurrencyCodes = regions.flatMap(({ codes }) => codes);
const knownCodes = new Set(foreignCurrencyCodes);

const englishNames = new Intl.DisplayNames("en", { type: "currency", fallback: "none" });
const russianNames = new Intl.DisplayNames("ru", { type: "currency", fallback: "none" });
const officialNames: Partial<Record<string, string>> = isoCurrencyNames;
const nameOverrides: Partial<Record<string, { en: string; ru: string }>> = {
  KGS: { en: "Kyrgyzstani Som", ru: "кыргызский сом" },
  VED: { en: "Venezuelan Bolívar (redenomination code)", ru: "венесуэльский боливар, код деноминации" },
  XAD: { en: "Arab Accounting Dinar", ru: "арабский расчётный динар" },
  XCG: { en: "Caribbean Guilder", ru: "карибский гульден" },
  ZWG: { en: "Zimbabwe Gold", ru: "зимбабвийский золотой" },
};

export function currencyDisplayName(code: string): string | undefined {
  const englishName = englishNames.of(code);
  return nameOverrides[code]?.en ?? (englishName === code ? undefined : englishName) ?? officialNames[code];
}

function describeCurrency(code: string) {
  const name = currencyDisplayName(code);
  const localName = nameOverrides[code]?.ru ?? russianNames.of(code) ?? "";
  return { code, name, searchText: [code, name, officialNames[code], localName].join(" ").toLowerCase() };
}

export function groupCurrencies(options: string[]) {
  const available = new Set(options);
  const groups = regions.map(({ name, codes }) => ({
    name,
    currencies: codes.filter((code) => available.has(code)).map(describeCurrency),
  }));
  const otherCurrencies = [...available].filter((code) => !knownCodes.has(code)).sort();
  groups.push({ name: "Other currencies", currencies: otherCurrencies.map(describeCurrency) });
  return groups.filter(({ currencies }) => currencies.length > 0);
}
