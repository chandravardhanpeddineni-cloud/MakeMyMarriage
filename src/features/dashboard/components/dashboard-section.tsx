import { Card } from "@/components/ui/card";

type DashboardSectionProps = {
  title: string;
  description: string;
};

export function DashboardSection({ title, description }: DashboardSectionProps) {
  return (
    <section>
      <p className="mb-3 text-xs tracking-[0.2em] text-[var(--color-bronze)] uppercase">Wedding workspace</p>
      <h1 className="editorial text-5xl">{title}</h1>
      <p className="mt-4 max-w-2xl leading-7 text-[var(--color-muted)]">{description}</p>
      <Card className="mt-9 max-w-3xl p-6 md:p-8">
        <p className="eyebrow">A thoughtful start</p>
        <h2 className="editorial mt-3 text-3xl">Your {title.toLowerCase()} plan begins here.</h2>
        <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--color-muted)]">This shared space will help you and your family keep the details in one place.</p>
      </Card>
    </section>
  );
}
