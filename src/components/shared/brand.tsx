import Link from "next/link";

type BrandProps = {
  className?: string;
};

export function Brand({ className = "" }: BrandProps) {
  return (
    <Link aria-label="Make My Marriage home" className={`brand-link ${className}`} href="/">
      <span aria-hidden="true" className="brand-monogram">M</span>
      <span>Make My Marriage</span>
    </Link>
  );
}
