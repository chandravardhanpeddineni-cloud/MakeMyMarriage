import { z } from "zod";

export const expenseCategories = ["Venue", "Catering", "Photography", "Floral & Decor", "Attire & Beauty", "Entertainment", "Transportation", "Accommodation", "Invitations & Stationery", "Other"] as const;
export const expensePaymentStatuses = ["UNPAID", "PARTIALLY_PAID", "PAID"] as const;

export const weddingExpenseSchema = z.object({
  title: z.string().trim().min(2, "Enter an expense title.").max(160),
  amount: z.coerce.number().finite().positive("Enter an amount greater than zero.").max(999_999_999_999),
  amountPaid: z.coerce.number().finite().min(0).max(999_999_999_999).default(0),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Choose a valid three-letter currency code."),
  category: z.enum(expenseCategories),
  vendorId: z.string().trim().optional().transform((value) => value || undefined),
  paymentStatus: z.enum(expensePaymentStatuses),
  expenseDate: z.iso.date(),
  notes: z.string().trim().max(1200).optional().default(""),
}).superRefine((expense, context) => {
  let currencyDigits: number;
  try {
    currencyDigits = new Intl.NumberFormat("en", { style: "currency", currency: expense.currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    context.addIssue({ code: "custom", path: ["currency"], message: "Choose a supported currency." });
    return;
  }
  const scale = 10 ** currencyDigits;
  const validPrecision = (value: number) => Math.abs(value * scale - Math.round(value * scale)) < 1e-7;
  if (!validPrecision(expense.amount)) context.addIssue({ code: "custom", path: ["amount"], message: `Enter no more than ${currencyDigits} decimal places for ${expense.currency}.` });
  if (!validPrecision(expense.amountPaid)) context.addIssue({ code: "custom", path: ["amountPaid"], message: `Enter no more than ${currencyDigits} decimal places for ${expense.currency}.` });
  if (expense.amountPaid > expense.amount) context.addIssue({ code: "custom", path: ["amountPaid"], message: "Amount paid cannot exceed the total expense." });
  if (expense.paymentStatus === "UNPAID" && expense.amountPaid !== 0) context.addIssue({ code: "custom", path: ["amountPaid"], message: "Unpaid expenses must have zero paid so far." });
  if (expense.paymentStatus === "PARTIALLY_PAID" && (expense.amountPaid <= 0 || expense.amountPaid >= expense.amount)) context.addIssue({ code: "custom", path: ["amountPaid"], message: "Enter an amount paid greater than zero and less than the total." });
  if (expense.paymentStatus === "PAID" && expense.amountPaid !== expense.amount) context.addIssue({ code: "custom", path: ["amountPaid"], message: "Paid expenses must have the full amount paid." });
});

export type WeddingExpenseInput = z.infer<typeof weddingExpenseSchema>;
