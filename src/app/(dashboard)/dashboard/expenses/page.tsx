import { redirect } from "next/navigation";
import { getCurrentWorkspace } from "@/features/auth/session";
import { ExpenseWorkspace, type ExpenseView } from "@/features/expenses/components/expense-workspace";
import { listWeddingExpenses } from "@/features/expenses/services/expense-service";
import { listWeddingVendors } from "@/features/vendors/services/vendor-service";

export const runtime = "nodejs";

export default async function ExpensesPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (!workspace.wedding || !workspace.membership) redirect("/wedding/new");
  const [records, vendors] = await Promise.all([
    listWeddingExpenses(String(workspace.user._id)),
    listWeddingVendors(String(workspace.user._id)),
  ]);
  const initialExpenses: ExpenseView[] = records.map((record) => {
    const vendor = record.vendorId && typeof record.vendorId === "object" ? record.vendorId as unknown as { _id: unknown; name?: string } : null;
    return {
      id: String(record._id), title: record.title, amount: record.amount, amountPaid: record.amountPaid,
      currency: record.currency, category: record.category, vendorId: vendor ? String(vendor._id) : record.vendorId ? String(record.vendorId) : "",
      vendorName: vendor?.name ?? "", paymentStatus: record.paymentStatus as ExpenseView["paymentStatus"], expenseDate: record.expenseDate, notes: record.notes ?? "",
    };
  });
  const initialVendors = vendors.map((vendor) => ({ id: String(vendor._id), name: vendor.name }));
  return <ExpenseWorkspace initialExpenses={initialExpenses} initialVendors={initialVendors} role={workspace.membership.role} />;
}
