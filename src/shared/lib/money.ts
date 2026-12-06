import { maxRubles } from '../../../contracts/expense.ts';
export { formatRubles } from '../../../contracts/expense.ts';

export function parseRubles(value: string) {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;

  const amount = Number(trimmed);
  return Number.isInteger(amount) && amount > 0 && amount <= maxRubles ? amount : null;
}
