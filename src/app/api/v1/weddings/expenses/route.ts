import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { ExpenseAccessError, createWeddingExpense, listWeddingExpenses, ExpenseVendorNotFoundError } from "@/features/expenses/services/expense-service";
import { weddingExpenseSchema } from "@/features/expenses/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to view wedding expenses.", 401);
  try {
    const expenses = await listWeddingExpenses(userId);
    return NextResponse.json({ data: { expenses } });
  } catch (error) {
    if (error instanceof ExpenseAccessError) return apiError("Your wedding workspace could not be found.", 404);
    return apiError("We could not load expenses right now.", 503);
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to add an expense.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = weddingExpenseSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const expense = await createWeddingExpense(userId, parsed.data);
    return NextResponse.json({ data: { expense } }, { status: 201 });
  } catch (error) {
    if (error instanceof ExpenseAccessError) return apiError("Only wedding admins and managers can add expenses.", 403);
    if (error instanceof ExpenseVendorNotFoundError) return apiError("Choose a vendor from your wedding workspace.", 400);
    return apiError("We could not add this expense right now.", 503);
  }
}
