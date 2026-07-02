import { BellRingIcon, CircleXIcon, ClockIcon, UtensilsCrossedIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import type { WaitlistStatus } from "@/types/database.types";

const BUZZER_CONFIG: Record<
  WaitlistStatus,
  { icon: React.ComponentType<{ className?: string }>; className: string }
> = {
  waiting: {
    icon: ClockIcon,
    className: "bg-primary/15 text-primary animate-brass-pulse",
  },
  notified: {
    icon: BellRingIcon,
    className: "bg-buzzer text-buzzer-foreground animate-buzzer-pulse",
  },
  seated: {
    icon: UtensilsCrossedIcon,
    className: "bg-sage/15 text-sage",
  },
  cancelled: {
    icon: CircleXIcon,
    className: "bg-muted text-muted-foreground",
  },
  no_show: {
    icon: CircleXIcon,
    className: "bg-muted text-muted-foreground",
  },
};

export function BuzzerIndicator({ status }: { status: WaitlistStatus }) {
  const { icon: Icon, className } = BUZZER_CONFIG[status];

  return (
    <div className="flex justify-center">
      <div
        className={cn(
          "flex size-28 items-center justify-center rounded-full transition-colors duration-500",
          className,
        )}
      >
        <Icon className="size-10" />
      </div>
    </div>
  );
}
