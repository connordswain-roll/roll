import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export default function PresenceStack({ users = [] }) {
  const initialsOf = (name) =>
    (name || '?').split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase();
  return (
    <TooltipProvider delayDuration={250}>
      <div className="flex items-center -space-x-2" data-testid="presence-stack">
        {users.slice(0, 6).map((u) => (
          <Tooltip key={u.user_id}>
            <TooltipTrigger asChild>
              <span
                className="relative inline-block"
                data-testid="presence-user"
              >
                <Avatar className="w-7 h-7 border-2 border-card">
                  <AvatarFallback className="text-[10px] font-semibold">
                    {initialsOf(u.name)}
                  </AvatarFallback>
                </Avatar>
                <span
                  className="absolute -bottom-0 -right-0 block w-2.5 h-2.5 rounded-full bg-[hsl(var(--presence-online))] border-2 border-card"
                />
              </span>
            </TooltipTrigger>
            <TooltipContent>{u.name || u.email}</TooltipContent>
          </Tooltip>
        ))}
        {users.length === 0 && (
          <span className="text-xs text-muted-foreground">No one else online</span>
        )}
        {users.length > 6 && (
          <span className="ml-3 text-xs text-muted-foreground">+{users.length - 6}</span>
        )}
      </div>
    </TooltipProvider>
  );
}
