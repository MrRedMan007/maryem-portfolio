import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-11 w-full rounded-lg border border-border-soft bg-surface px-3.5 py-2 text-sm text-charbon shadow-subtle transition-colors placeholder:text-charbon-muted/70 focus-visible:border-rose-antique focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-antique/30 disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';

export { Input };
