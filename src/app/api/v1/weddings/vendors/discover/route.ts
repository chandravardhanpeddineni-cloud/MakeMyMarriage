import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { VendorAccessError, VendorPlacesConfigurationError, VendorPlacesRequestError, searchGooglePlaces } from "@/features/vendors/services/vendor-service";
import { vendorSearchSchema } from "@/features/vendors/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to discover vendors.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = vendorSearchSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const places = await searchGooglePlaces(userId, parsed.data.query);
    return NextResponse.json({ data: { places } });
  } catch (error) {
    if (error instanceof VendorAccessError) return apiError("Your wedding workspace could not be found.", 404);
    if (error instanceof VendorPlacesConfigurationError) return apiError("Google Places search is not configured on this server. Add GOOGLE_PLACES_API_KEY to the environment.", 503);
    if (error instanceof VendorPlacesRequestError) return apiError("We could not search Google Maps right now. Try again shortly.", 502);
    return apiError("We could not search for vendors right now.", 503);
  }
}
