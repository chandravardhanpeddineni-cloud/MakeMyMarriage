import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { VendorAccessError, VendorDuplicatePlaceError, createWeddingVendor, listWeddingVendors } from "@/features/vendors/services/vendor-service";
import { weddingVendorSchema } from "@/features/vendors/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to view wedding vendors.", 401);
  try {
    const vendors = await listWeddingVendors(userId);
    return NextResponse.json({ data: { vendors } });
  } catch (error) {
    if (error instanceof VendorAccessError) return apiError("Your wedding workspace could not be found.", 404);
    return apiError("We could not load vendors right now.", 503);
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to add a vendor.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = weddingVendorSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const vendor = await createWeddingVendor(userId, parsed.data);
    return NextResponse.json({ data: { vendor } }, { status: 201 });
  } catch (error) {
    if (error instanceof VendorAccessError) return apiError("Only wedding admins and managers can add vendors.", 403);
    if (error instanceof VendorDuplicatePlaceError) return apiError("This Google Maps place is already saved.", 409);
    return apiError("We could not add this vendor right now.", 503);
  }
}
