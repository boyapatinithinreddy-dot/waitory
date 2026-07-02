import { BellRingIcon, CheckCircleIcon, ChefHatIcon, CircleXIcon, ClockIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import type { TakeoutOrderStatus } from "@/types/database.types";

// Mirrors components/waitlist/buzzer-indicator.tsx's visual language --
// "your order is ready" is the same signature moment as "your table is
// ready", just for a different status enum.
const STATUS_CONFIG: Record<
  TakeoutOrderStatus,
  { icon: React.ComponentType<{ className?: string }>; className: string }
> = {
  pending: {
    icon: ClockIcon,
    className: "bg-primary/15 text-primary animate-brass-pulse",
  },
  preparing: {
    icon: ChefHatIcon,
    className: "bg-primary/15 text-primary animate-brass-pulse",
  },
  ready: {
    icon: BellRingIcon,
    className: "bg-buzzer text-buzzer-foreground animate-buzzer-pulse",
  },
  completed: {
    icon: CheckCircleIcon,
    className: "bg-sage/15 text-sage",
  },
  cancelled: {
    icon: CircleXIcon,
    className: "bg-muted text-muted-foreground",
  },
};

export function OrderStatusIndicator({ status }: { status: TakeoutOrderStatus }) {
  const { icon: Icon, className } = STATUS_CONFIG[status];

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
