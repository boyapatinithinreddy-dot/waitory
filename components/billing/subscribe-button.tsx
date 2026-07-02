"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { createCheckoutSession } from "@/lib/billing/actions";

export function SubscribeButton({
  planId,
  isCurrentPlan,
}: {
  planId: string;
  isCurrentPlan: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const onClick = () => {
    setError(null);
    startTransition(async () => {
      const result = await createCheckoutSession(planId);
      if (result?.error) {
        setError(result.error);
      }
    });
  };

  return (
    <div className="w-full space-y-2">
      <Button className="w-full" disabled={isCurrentPlan || isPending} onClick={onClick}>
        {isCurrentPlan ? "Current plan" : isPending ? "Redirecting..." : "Choose plan"}
      </Button>
      {error && <p className="text-destructive text-sm">{error}</p>}
    </div>
  );
}
