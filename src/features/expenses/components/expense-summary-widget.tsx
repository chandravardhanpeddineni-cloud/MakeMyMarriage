import Link from "next/link";
import { formatExpenseMoney, formatMoneyTotals, sumExpenseMoney } from "@/features/expenses/money";

type SummaryExpense = { id: string; title: string; amount: number; amountPaid: number; currency: string; category: string; paymentStatus: string; expenseDate: string };

export function ExpenseSummaryWidget({ expenses }: { expenses: SummaryExpense[] }) {
  const total = sumExpenseMoney(expenses, (expense) => expense.amount);
  const paid = sumExpenseMoney(expenses, (expense) => expense.amountPaid);
  const outstanding = sumExpenseMoney(expenses, (expense) => Math.max(0, expense.amount - expense.amountPaid));
  return <section className="overview-data-panel expense-overview-widget">
    <div className="overview-panel-heading"><div><h2 className="editorial">Expense overview</h2><p>Saved wedding expenses and current balances</p></div><Link href="/dashboard/expenses">View all</Link></div>
    {expenses.length ? <>
      <div className="expense-overview-totals"><div><span>Total</span><strong>{formatMoneyTotals(total)}</strong></div><div><span>Paid</span><strong className="is-paid">{formatMoneyTotals(paid)}</strong></div><div><span>Outstanding</span><strong className="is-outstanding">{formatMoneyTotals(outstanding)}</strong></div></div>
      <div className="expense-overview-recent">{expenses.slice(0, 3).map((expense) => <article key={expense.id}><div><strong>{expense.title}</strong><span>{expense.category} · {expense.paymentStatus === "PAID" ? "Paid" : expense.paymentStatus === "PARTIALLY_PAID" ? "Partially paid" : "Unpaid"}</span></div><strong>{formatExpenseMoney(expense.amount, expense.currency)}</strong></article>)}</div>
    </> : <div className="expense-overview-empty"><p>No expenses recorded yet.</p><span>Saved expenses and paid balances will appear here.</span><Link href="/dashboard/expenses">Open expenses</Link></div>}
  </section>;
}
