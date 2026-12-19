let dailySpendUsd = 0;
let dailyKey = "";

const DAILY_CAP_USD = 5;
/** gpt-4o-mini rough upper bound per intake call */
export const ESTIMATED_INTAKE_COST_USD = 0.002;

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function canSpendOnLlm(estimate = ESTIMATED_INTAKE_COST_USD): boolean {
  const key = todayKey();
  if (key !== dailyKey) {
    dailyKey = key;
    dailySpendUsd = 0;
  }
  return dailySpendUsd + estimate <= DAILY_CAP_USD;
}

export function recordLlmSpend(amount: number): void {
  const key = todayKey();
  if (key !== dailyKey) {
    dailyKey = key;
    dailySpendUsd = 0;
  }
  dailySpendUsd += amount;
}

export function dailySpendRemaining(): number {
  const key = todayKey();
  if (key !== dailyKey) return DAILY_CAP_USD;
  return Math.max(0, DAILY_CAP_USD - dailySpendUsd);
}