import { getPublicWeddingWebsite } from "@/features/website/services/website-service";
import { PublicWeddingPage, UnpublishedWeddingPage } from "@/features/website/components/public-wedding-page";
import { connection } from "next/server";

type WeddingWebsitePageProps = { params: Promise<{ slug: string }> };

export const runtime = "nodejs";

export default async function WeddingWebsitePage({ params }: WeddingWebsitePageProps) {
  await connection();
  const { slug } = await params;
  const website = await getPublicWeddingWebsite(slug);
  if (!website.published) return <UnpublishedWeddingPage />;
  return <PublicWeddingPage data={website} />;
}
