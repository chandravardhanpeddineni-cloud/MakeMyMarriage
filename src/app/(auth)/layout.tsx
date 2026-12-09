import { Brand } from "@/components/shared/brand";

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[0.85fr_1.15fr]">
      <aside className="hidden flex-col justify-between bg-[var(--color-sand)] p-10 lg:flex">
        <Brand />
        <p className="editorial max-w-lg text-5xl leading-tight">The best plans begin with the people you love.</p>
        <p className="text-sm text-[var(--color-muted)]">Plan together, at your own pace.</p>
      </aside>
      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">{children}</div>
      </section>
    </main>
  );
}
