import Link from "next/link";
import { CalendarDays, CheckSquare, Users } from "lucide-react";
import { Card } from "@/components/ui/card";

const areas = [
  { title: "Events", detail: "Plan the moments that make up your celebration.", icon: CalendarDays },
  { title: "Tasks", detail: "Keep the next steps visible to your team.", icon: CheckSquare },
  { title: "Guests", detail: "Gather guest details in one shared place.", icon: Users },
];

export default function DashboardOverviewPage() {
  return (
    <section>
      <p className="mb-3 text-xs tracking-[0.2em] text-[var(--color-bronze)] uppercase">Your workspace</p>
      <h1 className="editorial text-5xl">A little more organized.</h1>
      <p className="mt-4 max-w-2xl leading-7 text-[var(--color-muted)]">Your workspace is ready. Start adding plans, then invite the people you want beside you.</p>
      <div className="surface-card mt-8 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-medium">Your planning space is ready</h2>
          <p className="mt-1 text-sm leading-6 text-[var(--color-muted)]">Events, tasks, and guest planning will live together here.</p>
        </div>
        <Link className="button button-primary w-fit" href="/dashboard/events">Start with your events</Link>
      </div>
      <div className="mt-9 grid gap-4 md:grid-cols-3">
        {areas.map(({ title, detail, icon: Icon }) => (
          <Card className="p-6" key={title}>
            <Icon aria-hidden="true" className="mb-7 text-[var(--color-sage)]" size={21} strokeWidth={1.6} />
            <h2 className="font-medium">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">{detail}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}
