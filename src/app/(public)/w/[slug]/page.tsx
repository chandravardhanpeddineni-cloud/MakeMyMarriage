type WeddingWebsitePageProps = { params: Promise<{ slug: string }> };

export default async function WeddingWebsitePage({ params }: WeddingWebsitePageProps) {
  const { slug } = await params;
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
      <p className="mb-4 text-xs tracking-[0.2em] text-[var(--color-bronze)] uppercase">A celebration awaits</p>
      <h1 className="editorial text-6xl">Wedding website</h1>
      <p className="mt-5 leading-7 text-[var(--color-muted)]">Public wedding pages will load published content here.</p>
      <p className="mt-8 text-xs text-[var(--color-muted)]">Requested page: {slug}</p>
    </main>
  );
}
