export const expenseTitleLimit = 120;
export const maxRubles = 10_000_000_000;

const rubleFormatter = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
});

export type ExpenseDraft = { title: string; rubles: number; date: string };
export type Expense = ExpenseDraft & { id: string };

export function formatRubles(rubles: number) {
  return rubleFormatter.format(rubles);
}
