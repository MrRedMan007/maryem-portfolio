import { cn } from '@/lib/utils';

interface BrandMarkProps {
  compact?: boolean;
  className?: string;
}

export function BrandMark({ compact = false, className }: BrandMarkProps) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-rose bg-rose-poudre shadow-subtle">
        <span className="font-serif text-xl font-semibold text-charbon">M</span>
      </div>
      {!compact ? (
        <div className="min-w-0">
          <p className="font-serif text-lg font-semibold leading-tight text-charbon">
            Maryem Portfolio
          </p>
          <p className="truncate text-[11px] font-medium tracking-wide text-charbon-muted uppercase">
            Management &amp; Comptabilité
          </p>
        </div>
      ) : null}
    </div>
  );
}
