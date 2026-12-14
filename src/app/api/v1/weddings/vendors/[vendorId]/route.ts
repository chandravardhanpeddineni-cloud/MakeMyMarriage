import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { VendorAccessError, VendorDuplicatePlaceError, VendorNotFoundError, deleteWeddingVendor, updateWeddingVendor } from "@/features/vendors/services/vendor-service";
import { weddingVendorSchema } from "@/features/vendors/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ vendorId: string }> }) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to update a vendor.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = weddingVendorSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const { vendorId } = await context.params;
    const vendor = await updateWeddingVendor(userId, vendorId, parsed.data);
    return NextResponse.json({ data: { vendor } });
  } catch (error) {
    if (error instanceof VendorAccessError) return apiError("Only wedding admins and managers can update vendors.", 403);
    if (error instanceof VendorNotFoundError) return apiError("This vendor could not be found in your wedding workspace.", 404);
    if (error instanceof VendorDuplicatePlaceError) return apiError("This Google Maps place is already saved.", 409);
    return apiError("We could not update this vendor right now.", 503);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ vendorId: string }> }) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to delete a vendor.", 401);
  try {
    const { vendorId } = await context.params;
    await deleteWeddingVendor(userId, vendorId);
    return NextResponse.json({ data: { deleted: true } });
  } catch (error) {
    if (error instanceof VendorAccessError) return apiError("Only wedding admins and managers can delete vendors.", 403);
    if (error instanceof VendorNotFoundError) return apiError("This vendor could not be found in your wedding workspace.", 404);
    return apiError("We could not delete this vendor right now.", 503);
  }
}
