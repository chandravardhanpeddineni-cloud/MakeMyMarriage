"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, CircleDollarSign, Eye, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { expenseCategories, expensePaymentStatuses } from "@/features/expenses/schemas";
import { formatExpenseMoney as formatMoney, formatMoneyTotals as groupedLabel, sumExpenseMoney as groupedMoney } from "@/features/expenses/money";

type PaymentStatus = typeof expensePaymentStatuses[number];
export type ExpenseView = { id: string; title: string; amount: number; amountPaid: number; currency: string; category: string; vendorId: string; vendorName: string; paymentStatus: PaymentStatus; expenseDate: string; notes: string };
type Draft = Omit<ExpenseView, "id" | "vendorName">;
type Dialog = "add" | "edit" | "view" | "delete" | null;
const currencies = ["INR", "USD", "GBP", "EUR", "AED", "CAD", "AUD", "SGD", "NZD", "JPY"];
const statusLabels: Record<PaymentStatus, string> = { UNPAID: "Unpaid", PARTIALLY_PAID: "Partially paid", PAID: "Paid" };
const todayLocal = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; };
const blankDraft = (): Draft => ({ title: "", amount: 0, amountPaid: 0, currency: "INR", category: "Venue", vendorId: "", paymentStatus: "UNPAID", expenseDate: todayLocal(), notes: "" });
const currencyDigits = (currency: string) => { try { return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2; } catch { return 2; } };
const currencySymbol = (currency: string) => { try { return new Intl.NumberFormat("en", { style: "currency", currency }).formatToParts(0).find((part) => part.type === "currency")?.value ?? currency; } catch { return currency; } };
const dateLabel = (value: string) => new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
const roleCanManage = (role: string) => ["OWNER", "ADMIN", "MANAGER"].includes(role);

export function ExpenseWorkspace({ initialExpenses, initialVendors, role }: { initialExpenses: ExpenseView[]; initialVendors: Array<{ id: string; name: string }>; role: string }) {
  const [expenses, setExpenses] = useState(initialExpenses);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [vendorFilter, setVendorFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [selected, setSelected] = useState<ExpenseView | null>(null);
  const [draft, setDraft] = useState<Draft>(blankDraft());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const canManage = roleCanManage(role);
  const vendorOptions = useMemo(() => {
    const options = new Map(initialVendors.map((vendor) => [vendor.id, vendor.name]));
    expenses.forEach((expense) => {
      if (expense.vendorId && !options.has(expense.vendorId)) options.set(expense.vendorId, expense.vendorName || "Vendor no longer listed");
    });
    return Array.from(options.entries());
  }, [initialVendors, expenses]);
  const visible = useMemo(() => expenses.filter((expense) => {
    const matchText = !query.trim() || `${expense.title} ${expense.notes} ${expense.vendorName} ${expense.category}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchText && (categoryFilter === "ALL" || expense.category === categoryFilter) && (vendorFilter === "ALL" || expense.vendorId === vendorFilter) && (statusFilter === "ALL" || expense.paymentStatus === statusFilter);
  }), [expenses, query, categoryFilter, vendorFilter, statusFilter]);
  const total = groupedMoney(expenses, (expense) => expense.amount);
  const paid = groupedMoney(expenses, (expense) => expense.amountPaid);
  const outstanding = groupedMoney(expenses, (expense) => Math.max(0, expense.amount - expense.amountPaid));

  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(""), 4000); return () => window.clearTimeout(timer); }, [notice]);

  async function reloadExpenses() {
    const response = await fetch("/api/v1/weddings/expenses", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error?.message ?? "Could not reload expenses.");
    setExpenses((result.data.expenses as Array<Record<string, unknown>>).map((expense) => {
      const vendor = expense.vendorId && typeof expense.vendorId === "object" ? expense.vendorId as Record<string, unknown> : null;
      return { id: String(expense._id), title: String(expense.title ?? ""), amount: Number(expense.amount ?? 0), amountPaid: Number(expense.amountPaid ?? 0), currency: String(expense.currency ?? "INR"), category: String(expense.category ?? "Other"), vendorId: vendor ? String(vendor._id) : expense.vendorId ? String(expense.vendorId) : "", vendorName: vendor ? String(vendor.name ?? "Vendor no longer listed") : "", paymentStatus: String(expense.paymentStatus ?? "UNPAID") as PaymentStatus, expenseDate: String(expense.expenseDate ?? ""), notes: String(expense.notes ?? "") };
    }));
  }

  function startAdd() { setSelected(null); setDraft(blankDraft()); setError(""); setDialog("add"); }
  function startEdit(expense: ExpenseView) { setSelected(expense); setDraft({ title: expense.title, amount: expense.amount, amountPaid: expense.amountPaid, currency: expense.currency, category: expense.category, vendorId: expense.vendorId, paymentStatus: expense.paymentStatus, expenseDate: expense.expenseDate, notes: expense.notes }); setError(""); setDialog("edit"); }
  function setStatus(paymentStatus: PaymentStatus) {
    setDraft((current) => ({ ...current, paymentStatus, amountPaid: paymentStatus === "PAID" ? current.amount : paymentStatus === "UNPAID" ? 0 : current.amountPaid > 0 && current.amountPaid < current.amount ? current.amountPaid : 0 }));
  }
  function setAmount(amount: number) {
    setDraft((current) => ({ ...current, amount, amountPaid: current.paymentStatus === "PAID" ? amount : Math.min(current.amountPaid, amount) }));
  }

  async function saveExpense(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const amountPaid = draft.paymentStatus === "PAID" ? draft.amount : draft.paymentStatus === "UNPAID" ? 0 : draft.amountPaid;
    try {
      const response = await fetch(dialog === "edit" && selected ? `/api/v1/weddings/expenses/${selected.id}` : "/api/v1/weddings/expenses", { method: dialog === "edit" ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...draft, amountPaid }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.details?.[0]?.message ?? result.error?.message ?? "Could not save expense.");
      await reloadExpenses(); setDialog(null); setNotice(dialog === "edit" ? "Expense updated." : "Expense saved successfully.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save expense."); }
    finally { setBusy(false); }
  }

  async function deleteExpense() {
    if (!selected) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/v1/weddings/expenses/${selected.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not delete expense.");
      setExpenses((items) => items.filter((item) => item.id !== selected.id)); setDialog(null); setSelected(null); setNotice("Expense deleted.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete expense."); }
    finally { setBusy(false); }
  }

  function clearFilters() { setQuery(""); setCategoryFilter("ALL"); setVendorFilter("ALL"); setStatusFilter("ALL"); }

  return <section className="expense-workspace">
    <div className="dashboard-page-heading"><div><p className="eyebrow">Wedding planning</p><h1 className="editorial">Expenses</h1><p>Record and review your wedding expenses in one place.</p></div>{canManage && <button className="events-primary-button" onClick={startAdd}><Plus size={18}/>Add expense</button>}</div>
    {expenses.length > 0 && <div className="expense-summary-grid"><article><span>Total recorded</span><strong>{groupedLabel(total)}</strong><small>Calculated from {expenses.length} saved {expenses.length === 1 ? "expense" : "expenses"}</small></article><article><span>Paid</span><strong className="is-paid">{groupedLabel(paid)}</strong><small>Includes recorded partial payments</small></article><article><span>Outstanding</span><strong className="is-outstanding">{groupedLabel(outstanding)}</strong><small>Remaining balance on saved records</small></article></div>}
    <div className="expense-filters"><label className="expense-search"><Search size={18}/><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by expense title or notes..." aria-label="Search expenses"/></label><select aria-label="Filter by category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="ALL">Category: All</option>{expenseCategories.map((item) => <option key={item} value={item}>{item}</option>)}</select><select aria-label="Filter by vendor" value={vendorFilter} onChange={(event) => setVendorFilter(event.target.value)}><option value="ALL">Vendor: All</option>{vendorOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select><select aria-label="Filter by payment status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="ALL">Payment status: All</option>{expensePaymentStatuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select><button className="expense-clear-filters" onClick={clearFilters}>Clear filters</button></div>
    {notice && <p className="expense-notice" role="status">{notice}</p>}{error && !dialog && <p className="expense-error" role="alert">{error}</p>}
    {!expenses.length ? <div className="expense-empty"><span className="expense-empty-icon"><CircleDollarSign size={25}/></span><h2>No expenses recorded yet</h2><p>Begin tracking vendor deposits, venue balances, and wedding purchases in one place.</p>{canManage && <button className="events-primary-button" onClick={startAdd}><Plus size={17}/>Add your first expense</button>}</div> : !visible.length ? <div className="expense-empty expense-no-results"><h2>No expenses match your current filters</h2><p>No saved records match the selected category, vendor, payment status, or search term.</p><button className="events-secondary-button" onClick={clearFilters}>Clear filters</button></div> : <>
      <div className="expense-table-wrap"><table className="expense-table"><thead><tr><th>Expense</th><th>Category</th><th>Vendor</th><th>Date</th><th>Payment status</th><th>Amount</th><th>Actions</th></tr></thead><tbody>{visible.map((expense) => <tr key={expense.id}><td className="expense-title-cell">{expense.title}</td><td>{expense.category}</td><td>{expense.vendorName || "—"}</td><td>{dateLabel(expense.expenseDate)}</td><td><span className={`expense-status status-${expense.paymentStatus.toLowerCase()}`}>{statusLabels[expense.paymentStatus]}</span></td><td className="expense-amount-cell">{formatMoney(expense.amount, expense.currency)}</td><td><div className="expense-row-actions"><button aria-label={`View ${expense.title}`} onClick={() => { setSelected(expense); setDialog("view"); }}><Eye size={17}/></button>{canManage && <><button aria-label={`Edit ${expense.title}`} onClick={() => startEdit(expense)}><Pencil size={17}/></button><button aria-label={`Delete ${expense.title}`} onClick={() => { setSelected(expense); setError(""); setDialog("delete"); }}><Trash2 size={17}/></button></>}</div></td></tr>)}</tbody></table></div>
      <div className="expense-card-list">{visible.map((expense) => <article className="expense-card" key={expense.id}><div className="expense-card-heading"><h2>{expense.title}</h2><strong>{formatMoney(expense.amount, expense.currency)}</strong></div><span className={`expense-status status-${expense.paymentStatus.toLowerCase()}`}>{statusLabels[expense.paymentStatus]}</span><div className="expense-card-meta"><span><small>Category</small>{expense.category}</span><span><small>Vendor</small>{expense.vendorName || "No vendor"}</span><span><small>Date</small>{dateLabel(expense.expenseDate)}</span></div><div className="expense-row-actions"><button onClick={() => { setSelected(expense); setDialog("view"); }}>View</button>{canManage && <><button onClick={() => startEdit(expense)}>Edit</button><button className="is-danger" onClick={() => { setSelected(expense); setError(""); setDialog("delete"); }}>Delete</button></>}</div></article>)}</div>
    </>}
    {dialog && <div className="expense-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(null); }}>
      {dialog === "add" || dialog === "edit" ? <section className="expense-editor" role="dialog" aria-modal="true" aria-labelledby="expense-editor-title"><button className="expense-modal-close" aria-label="Close" onClick={() => setDialog(null)}><X size={20}/></button><div className="expense-editor-main"><div className="expense-breadcrumb"><button onClick={() => setDialog(null)}>Expenses</button><span>›</span><span>Add &amp; Manage Expense</span></div><p className="eyebrow">Expense details &amp; entry</p><h2 id="expense-editor-title">{dialog === "edit" ? "Edit expense" : "Add expense"}</h2><p className="expense-editor-intro">Record a new wedding expense or update an existing entry.</p><form className="expense-form" onSubmit={saveExpense}>
        <label className="expense-form-field span-two">Expense title *<input required minLength={2} maxLength={160} value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} placeholder="e.g., Mandap floral installation" autoFocus/></label>
        <label className="expense-form-field">Amount *<input required type="number" min="0.01" step={1 / (10 ** currencyDigits(draft.currency))} value={draft.amount || ""} onChange={(event) => setAmount(Number(event.target.value))} placeholder="0.00"/><small>Enter the total expense amount.</small></label>
        <label className="expense-form-field">Currency<select value={draft.currency} onChange={(event) => setDraft((current) => ({ ...current, currency: event.target.value }))}>{currencies.map((currency) => <option key={currency} value={currency}>{currency} ({currencySymbol(currency)})</option>)}</select><small>Choose the currency for this expense.</small></label>
        <label className="expense-form-field">Category<select value={draft.category} onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))}>{expenseCategories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label className="expense-form-field">Date *<span className="expense-input-with-icon"><input required type="date" value={draft.expenseDate} onChange={(event) => setDraft((current) => ({ ...current, expenseDate: event.target.value }))}/><CalendarDays size={17}/></span><small>Choose the invoice or payment date.</small></label>
        <label className="expense-form-field span-two">Vendor (optional)<select value={draft.vendorId} onChange={(event) => setDraft((current) => ({ ...current, vendorId: event.target.value }))}><option value="">No vendor</option>{vendorOptions.map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></label>
        <fieldset className="expense-status-field span-two"><legend>Payment status</legend><div>{expensePaymentStatuses.map((status) => <button type="button" className={draft.paymentStatus === status ? `selected status-${status.toLowerCase()}` : ""} key={status} onClick={() => setStatus(status)}>{statusLabels[status]}</button>)}</div></fieldset>
        {draft.paymentStatus === "PARTIALLY_PAID" && <label className="expense-form-field span-two">Amount paid so far *<input required type="number" min={1 / (10 ** currencyDigits(draft.currency))} max={Math.max(0, draft.amount - 1 / (10 ** currencyDigits(draft.currency)))} step={1 / (10 ** currencyDigits(draft.currency))} value={draft.amountPaid || ""} onChange={(event) => setDraft((current) => ({ ...current, amountPaid: Number(event.target.value) }))} placeholder="Enter amount paid"/><small>Must be greater than zero and less than the total expense.</small></label>}
        <label className="expense-form-field span-two">Notes (optional)<textarea rows={4} maxLength={1200} value={draft.notes} onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))} placeholder="Add payment terms, milestones, or invoice reference..."/></label>
        {error && <p className="expense-error span-two" role="alert">{error}</p>}
        <div className="expense-form-actions span-two"><button type="button" className="events-secondary-button" onClick={() => setDialog(null)}>Cancel</button><button className="events-primary-button" disabled={busy}>{busy ? "Saving…" : "Save expense"}</button></div>
      </form></div><aside className="expense-live-preview"><p className="eyebrow">Expense details preview</p><span className={`expense-status status-${draft.paymentStatus.toLowerCase()}`}>{statusLabels[draft.paymentStatus]}</span><h3>{draft.title || "Expense title"}</h3><div><span>Total amount</span><strong>{formatMoney(draft.amount || 0, draft.currency)}</strong></div><div><span>Amount paid</span><strong>{formatMoney(draft.paymentStatus === "PAID" ? draft.amount : draft.paymentStatus === "UNPAID" ? 0 : draft.amountPaid || 0, draft.currency)}</strong></div><div><span>Outstanding</span><strong>{formatMoney(Math.max(0, draft.amount - (draft.paymentStatus === "PAID" ? draft.amount : draft.paymentStatus === "UNPAID" ? 0 : draft.amountPaid || 0)), draft.currency)}</strong></div><p>{draft.category} · {draft.expenseDate ? dateLabel(draft.expenseDate) : "No date"}</p>{draft.vendorId && <p>{vendorOptions.find(([id]) => id === draft.vendorId)?.[1] ?? "Selected vendor"}</p>}{draft.notes && <blockquote>{draft.notes}</blockquote>}</aside></section>
      : dialog === "delete" && selected ? <section className="expense-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="expense-delete-title"><span className="expense-warning-icon"><Trash2 size={22}/></span><p className="eyebrow">Delete confirmation</p><h2 id="expense-delete-title">Delete “{selected.title}”?</h2><p>This expense will be permanently removed from your wedding workspace.</p>{error && <p className="expense-error" role="alert">{error}</p>}<div className="expense-confirm-actions"><button className="events-secondary-button" onClick={() => setDialog(null)}>Cancel</button><button className="expense-delete-button" disabled={busy} onClick={deleteExpense}>{busy ? "Deleting…" : "Delete"}</button></div></section>
      : selected ? <section className="expense-detail-modal" role="dialog" aria-modal="true" aria-labelledby="expense-detail-title"><button className="expense-modal-close" aria-label="Close" onClick={() => setDialog(null)}><X size={20}/></button><p className="eyebrow">Expense details</p><span className={`expense-status status-${selected.paymentStatus.toLowerCase()}`}>{statusLabels[selected.paymentStatus]}</span><h2 id="expense-detail-title">{selected.title}</h2><div className="expense-detail-total"><span>Total amount</span><strong>{formatMoney(selected.amount, selected.currency)}</strong></div><div className="expense-detail-row"><span>Amount paid</span><strong>{formatMoney(selected.amountPaid, selected.currency)}</strong></div><div className="expense-detail-row"><span>Outstanding</span><strong>{formatMoney(selected.amount - selected.amountPaid, selected.currency)}</strong></div><div className="expense-detail-grid"><span>Category<strong>{selected.category}</strong></span><span>Date<strong>{dateLabel(selected.expenseDate)}</strong></span><span>Vendor<strong>{selected.vendorName || "No vendor"}</strong></span></div>{selected.notes && <div className="expense-detail-notes"><h3>Notes</h3><p>{selected.notes}</p></div>}{canManage && <div className="expense-confirm-actions"><button className="events-secondary-button" onClick={() => startEdit(selected)}><Pencil size={16}/>Edit</button><button className="expense-delete-button" onClick={() => setDialog("delete")}><Trash2 size={16}/>Delete</button></div>}</section> : null}
    </div>}
  </section>;
}
