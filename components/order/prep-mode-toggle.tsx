"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { updateLocationPrepMode } from "@/lib/orders/actions";
import { cn } from "@/lib/utils";
import type { PrepMode } from "@/types/database.types";

const PREP_MODE_OPTIONS: { value: PrepMode; label: string }[] = [
  { value: "normal", label: "Normal" },
  { value: "busy", label: "Busy" },
  { value: "very_busy", label: "Very busy" },
];

export function PrepModeToggle({
  locationId,
  initialPrepMode,
}: {
  locationId: string;
  initialPrepMode: PrepMode;
}) {
  const [prepMode, setPrepMode] = useState(initialPrepMode);
  const [isPending, startTransition] = useTransition();

  const handleSelect = (mode: PrepMode) => {
    if (mode === prepMode) return;
    setPrepMode(mode);
    startTransition(async () => {
      const result = await updateLocationPrepMode(locationId, mode);
      if (result?.error) {
        setPrepMode(prepMode);
      }
    });
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground text-sm">Kitchen pace</span>
      <div className="bg-muted flex gap-1 rounded-full p-1">
        {PREP_MODE_OPTIONS.map((option) => (
          <Button
            key={option.value}
            type="button"
            size="sm"
            variant="ghost"
            disabled={isPending}
            className={cn(
              "rounded-full",
              prepMode === option.value && "bg-primary text-primary-foreground hover:bg-primary",
            )}
            onClick={() => handleSelect(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
