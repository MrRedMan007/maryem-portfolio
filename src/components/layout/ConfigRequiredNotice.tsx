import { AlertTriangle } from 'lucide-react';
import { env } from '@/config/env';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function ConfigRequiredNotice() {
  return (
    <Card className="border-border-rose bg-rose-poudre/40" role="alert">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2.5 text-rose-deep">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <CardTitle className="text-lg text-charbon">
            Configuration Supabase requise
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-2.5 text-sm leading-relaxed text-charbon-soft">
        {env.configError ? (
          <p className="font-medium text-charbon">{env.configError}</p>
        ) : null}
        <p>
          Vérifiez{' '}
          <code className="rounded bg-surface px-1.5 py-0.5 text-xs font-medium text-charbon">
            VITE_SUPABASE_URL
          </code>{' '}
          et{' '}
          <code className="rounded bg-surface px-1.5 py-0.5 text-xs font-medium text-charbon">
            VITE_SUPABASE_PUBLISHABLE_KEY
          </code>{' '}
          dans{' '}
          <code className="rounded bg-surface px-1.5 py-0.5 text-xs font-medium text-charbon">
            .env.local
          </code>
          , puis redémarrez le serveur.
        </p>
      </CardContent>
    </Card>
  );
}
