import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { readServerEnv } from "@/lib/env/server";
import { WeddingMember } from "@/features/weddings/models/wedding-member";
import { WeddingVendor } from "@/features/vendors/models/wedding-vendor";
import type { WeddingVendorInput } from "@/features/vendors/schemas";

export class VendorAccessError extends Error {}
export class VendorNotFoundError extends Error {}
export class VendorDuplicatePlaceError extends Error {}
export class VendorPlacesConfigurationError extends Error {}
export class VendorPlacesRequestError extends Error {}

async function workspaceFor(userId: string, write = false) {
  await connectToDatabase();
  const member = await WeddingMember.findOne({ userId: new Types.ObjectId(userId) }).lean();
  if (!member || (write && !["OWNER", "ADMIN", "MANAGER"].includes(member.role))) throw new VendorAccessError();
  return member.weddingId;
}

export async function listWeddingVendors(userId: string) {
  const weddingId = await workspaceFor(userId);
  return WeddingVendor.find({ weddingId }).sort({ category: 1, name: 1 }).lean();
}

export async function createWeddingVendor(userId: string, input: WeddingVendorInput) {
  const weddingId = await workspaceFor(userId, true);
  const { googlePlaceId, ...vendorInput } = input;
  try {
    return await WeddingVendor.create({ ...vendorInput, ...(googlePlaceId ? { googlePlaceId } : {}), weddingId, createdByUserId: new Types.ObjectId(userId) });
  } catch (error) {
    if (isDuplicateKey(error)) throw new VendorDuplicatePlaceError();
    throw error;
  }
}

export async function updateWeddingVendor(userId: string, vendorId: string, input: WeddingVendorInput) {
  const weddingId = await workspaceFor(userId, true);
  if (!Types.ObjectId.isValid(vendorId)) throw new VendorNotFoundError();
  const { googlePlaceId, ...vendorInput } = input;
  const update: Record<string, unknown> = { $set: vendorInput };
  if (googlePlaceId) update.$set = { ...vendorInput, googlePlaceId };
  else update.$unset = { googlePlaceId: 1 };
  try {
    const vendor = await WeddingVendor.findOneAndUpdate({ _id: vendorId, weddingId }, update, { new: true, runValidators: true });
    if (!vendor) throw new VendorNotFoundError();
    return vendor;
  } catch (error) {
    if (isDuplicateKey(error)) throw new VendorDuplicatePlaceError();
    throw error;
  }
}

export async function deleteWeddingVendor(userId: string, vendorId: string) {
  const weddingId = await workspaceFor(userId, true);
  if (!Types.ObjectId.isValid(vendorId)) throw new VendorNotFoundError();
  const result = await WeddingVendor.deleteOne({ _id: vendorId, weddingId });
  if (!result.deletedCount) throw new VendorNotFoundError();
}

function isDuplicateKey(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

export type VendorPlaceResult = {
  id: string;
  displayName: string;
  address: string;
  category: string;
  mapsUrl: string;
};

export async function searchGooglePlaces(userId: string, query: string): Promise<VendorPlaceResult[]> {
  await workspaceFor(userId);
  const apiKey = readServerEnv().GOOGLE_PLACES_API_KEY;
  if (!apiKey) throw new VendorPlacesConfigurationError();
  let response: Response;
  try {
    response = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.primaryTypeDisplayName",
      },
      body: JSON.stringify({ textQuery: query, pageSize: 8 }),
    });
  } catch {
    throw new VendorPlacesRequestError();
  }
  if (!response.ok) throw new VendorPlacesRequestError();
  const payload = await response.json() as { places?: Array<{ id?: string; displayName?: { text?: string }; formattedAddress?: string; primaryTypeDisplayName?: { text?: string } }> };
  return (payload.places ?? []).flatMap((place) => {
    if (!place.id) return [];
    return [{
      id: place.id,
      displayName: place.displayName?.text ?? "Vendor",
      address: place.formattedAddress ?? "",
      category: place.primaryTypeDisplayName?.text ?? "",
      mapsUrl: `https://www.google.com/maps/search/?api=1&query_place_id=${encodeURIComponent(place.id)}`,
    }];
  });
}
