import type { HTMLAttributes } from "react";

type CardProps = HTMLAttributes<HTMLDivElement>;

export function Card({ className, ...props }: CardProps) {
  return <div className={["surface-card", className].filter(Boolean).join(" ")} {...props} />;
}
