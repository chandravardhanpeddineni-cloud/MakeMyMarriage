import { redirect } from "next/navigation";
import { getCurrentWorkspace } from "@/features/auth/session";
import { VendorWorkspace, type VendorView } from "@/features/vendors/components/vendor-workspace";
import { listWeddingVendors } from "@/features/vendors/services/vendor-service";
import { readServerEnv } from "@/lib/env/server";

export const runtime = "nodejs";

export default async function VendorsPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (!workspace.wedding || !workspace.membership) redirect("/wedding/new");
  const records = await listWeddingVendors(String(workspace.user._id));
  const initialVendors: VendorView[] = records.map((vendor) => ({
    id: String(vendor._id), name: vendor.name, category: vendor.category ?? "", phone: vendor.phone ?? "",
    email: vendor.email ?? "", website: vendor.website ?? "", location: vendor.location ?? "",
    googlePlaceId: vendor.googlePlaceId ?? "", notes: vendor.notes ?? "",
  }));
  return <VendorWorkspace initialVendors={initialVendors} canManage={["OWNER", "ADMIN", "MANAGER"].includes(workspace.membership.role)} placesConfigured={Boolean(readServerEnv().GOOGLE_PLACES_API_KEY)} />;
}
