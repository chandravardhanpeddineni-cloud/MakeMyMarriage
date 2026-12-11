import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CreateWeddingForm } from "@/features/weddings/components/create-wedding-form";
import { getCurrentWorkspace } from "@/features/auth/session";

export const metadata: Metadata = { title: "Wedding details" };

export default async function WeddingDetailsPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (!workspace.wedding) redirect("/wedding/new");
  if (!workspace.membership || !["OWNER", "ADMIN"].includes(workspace.membership.role)) redirect("/dashboard");

  const weddingDate = workspace.wedding.weddingDate?.toISOString().slice(0, 10);
  const location = workspace.wedding.location?.name ?? workspace.wedding.location?.formattedAddress ?? "";

  return (
    <section className="workspace-settings-page">
      <p className="eyebrow">Your shared space</p>
      <h1 className="editorial">Wedding details</h1>
      <p className="workspace-settings-description">Update the basics for your shared wedding workspace.</p>
      <div className="workspace-settings-card">
        <CreateWeddingForm mode="edit" initialValues={{ name: workspace.wedding.name, weddingDate, location }} />
      </div>
    </section>
  );
}
