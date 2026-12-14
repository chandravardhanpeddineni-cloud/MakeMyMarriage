export type ExpenseAmount = { currency: string; amount: number; amountPaid: number };
export type MoneyTotal = { currency: string; amount: number };

export function sumExpenseMoney(expenses: ExpenseAmount[], select: (expense: ExpenseAmount) => number): MoneyTotal[] {
  const totals = new Map<string, number>();
  expenses.forEach((expense) => totals.set(expense.currency, (totals.get(expense.currency) ?? 0) + select(expense)));
  return Array.from(totals, ([currency, amount]) => ({ currency, amount })).sort((a, b) => a.currency.localeCompare(b.currency));
}

export function formatExpenseMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en-IN")}`;
  }
}

export function formatMoneyTotals(totals: MoneyTotal[]): string {
  return totals.length ? totals.map(({ currency, amount }) => `${formatExpenseMoney(amount, currency)} ${currency}`).join(" · ") : "—";
}
