import type { Metadata } from "next";
import { PublicInvitation } from "@/features/guests/components/public-invitation";
import { getPublicGuestInvitation } from "@/features/guests/services/public-invitation-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Wedding Invitation | Make My Marriage",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function PublicInvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let invitation = null;
  try { invitation = await getPublicGuestInvitation(token); } catch { /* Show the privacy-safe unavailable state. */ }
  return <PublicInvitation invitation={invitation} token={token}/>;
}
