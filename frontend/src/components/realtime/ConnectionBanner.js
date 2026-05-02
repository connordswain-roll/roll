import { Wifi, WifiOff, Loader2 } from 'lucide-react';

export default function ConnectionBanner({ state }) {
  if (state === 'connected') {
    return (
      <div
        className="inline-flex items-center gap-2 text-xs text-[hsl(var(--sync-ok))]"
        data-testid="connection-state-status"
      >
        <span className="relative inline-flex w-2 h-2">
          <span className="absolute inset-0 rounded-full bg-[hsl(var(--sync-ok))] opacity-60 animate-ping" />
          <span className="relative inline-block w-2 h-2 rounded-full bg-[hsl(var(--sync-ok))]" />
        </span>
        Live
      </div>
    );
  }
  if (state === 'connecting') {
    return (
      <div
        className="sticky top-0 z-50 border-b bg-card text-card-foreground flex items-center justify-between px-4 py-2"
        data-testid="connection-state-banner"
      >
        <div className="flex items-center gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
          <span data-testid="connection-state-status">Connecting…</span>
        </div>
      </div>
    );
  }
  return (
    <div
      className="sticky top-0 z-50 border-b border-[hsl(var(--sync-warn)/0.4)] bg-[hsl(var(--sync-warn)/0.12)] text-foreground flex items-center justify-between px-4 py-2"
      data-testid="connection-state-banner"
    >
      <div className="flex items-center gap-2 text-sm">
        <WifiOff className="w-4 h-4 text-[hsl(var(--sync-warn))]" />
        <span data-testid="connection-state-status">
          Reconnecting… changes will sync when you're back online.
        </span>
      </div>
    </div>
  );
}
