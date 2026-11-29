import * as React from 'react';
import { cn } from '@/lib/utils';

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<'textarea'>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        'flex min-h-[120px] w-full rounded-lg border border-border-soft bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-charbon shadow-subtle transition-colors placeholder:text-charbon-muted/70 focus-visible:border-rose-antique focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-antique/30 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = 'Textarea';

export { Textarea };
