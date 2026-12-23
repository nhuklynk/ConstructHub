import en from "../../../public/locales/en.json";
import vi from "../../../public/locales/vi.json";

export type Locale = "vi" | "en";
/** "<group>.<name>", such as "project.create". Every text on a page has a key in both locale files. */
export type MessageKey = keyof typeof en;
type Params = Record<string, string | number>;

/** A text, or [singular, plural] chosen by n. Typecheck fails when vi.json lacks a key of en.json. */
const messages: Record<Locale, Record<MessageKey, string | string[]>> = { vi, en };

// The API answers in Vietnamese, without codes: its messages ("api.*") and default role names are looked up by that text.
const apiText = new Map(
  (Object.keys(vi) as MessageKey[]).filter((key) => /^(api|role\.default)\./.test(key)).map((key) => [String(vi[key]), key]),
);

export const toLocale = (value: string | undefined): Locale => (value === "en" ? "en" : "vi");

/** t("dashboard.contractCount", { n: 3 }) */
export function translator(locale: Locale) {
  const t = (key: MessageKey, params: Params = {}) => {
    const found = messages[locale][key] ?? key; // typecheck catches a missing key; the page must not crash
    const text = typeof found === "string" ? found : found[params.n === 1 ? 0 : 1];
    return text.replace(/\{(\w+)\}/g, (whole, name: string) => String(params[name] ?? whole));
  };
  /** For text from the API: translated when the dictionary has it, unchanged otherwise. */
  const known = (text: string) => {
    const key = apiText.get(text);
    return key ? t(key) : text;
  };
  return Object.assign(t, { locale, known });
}
export type T = ReturnType<typeof translator>;
