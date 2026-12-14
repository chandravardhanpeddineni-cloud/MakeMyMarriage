import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { ExpenseAccessError, ExpenseNotFoundError, ExpenseVendorNotFoundError, deleteWeddingExpense, updateWeddingExpense } from "@/features/expenses/services/expense-service";
import { weddingExpenseSchema } from "@/features/expenses/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ expenseId: string }> }) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to update an expense.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = weddingExpenseSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const { expenseId } = await context.params;
    const expense = await updateWeddingExpense(userId, expenseId, parsed.data);
    return NextResponse.json({ data: { expense } });
  } catch (error) {
    if (error instanceof ExpenseAccessError) return apiError("Only wedding admins and managers can update expenses.", 403);
    if (error instanceof ExpenseNotFoundError) return apiError("This expense could not be found in your wedding workspace.", 404);
    if (error instanceof ExpenseVendorNotFoundError) return apiError("Choose a vendor from your wedding workspace.", 400);
    return apiError("We could not update this expense right now.", 503);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ expenseId: string }> }) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to delete an expense.", 401);
  try {
    const { expenseId } = await context.params;
    await deleteWeddingExpense(userId, expenseId);
    return NextResponse.json({ data: { deleted: true } });
  } catch (error) {
    if (error instanceof ExpenseAccessError) return apiError("Only wedding admins and managers can delete expenses.", 403);
    if (error instanceof ExpenseNotFoundError) return apiError("This expense could not be found in your wedding workspace.", 404);
    return apiError("We could not delete this expense right now.", 503);
  }
}
