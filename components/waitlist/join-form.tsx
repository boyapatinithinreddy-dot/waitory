"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { AlertCircleIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SMS_CONSENT_TEXT } from "@/lib/constants/consent";
import { joinWaitlist } from "@/lib/waitlist/actions";
import { joinWaitlistSchema, type JoinWaitlistInput } from "@/lib/validation/waitlist";
import type { z } from "zod";

export function JoinForm({
  locationSlug,
  locationName,
}: {
  locationSlug: string;
  locationName: string;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<z.input<typeof joinWaitlistSchema>, unknown, JoinWaitlistInput>({
    resolver: standardSchemaResolver(joinWaitlistSchema),
    defaultValues: { partySize: 2, smsConsent: false },
  });

  const onSubmit = (values: JoinWaitlistInput) => {
    setServerError(null);
    startTransition(async () => {
      const result = await joinWaitlist(locationSlug, values);
      if (result?.error) {
        setServerError(result.error);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1 text-center">
        <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          {locationName}
        </p>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Join the waitlist</h1>
        <p className="text-muted-foreground text-sm">We&apos;ll text you when your table is ready.</p>
      </div>
      <Card>
        <CardContent className="pt-6">
          <form className="space-y-4" method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="space-y-2">
              <Label htmlFor="guestName">Your name</Label>
              <Input id="guestName" autoComplete="name" {...register("guestName")} />
              {errors.guestName && (
                <p className="text-destructive text-sm">{errors.guestName.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="guestPhone">Phone number</Label>
              <Input
                id="guestPhone"
                type="tel"
                autoComplete="tel"
                placeholder="(555) 555-5555"
                {...register("guestPhone")}
              />
              {errors.guestPhone && (
                <p className="text-destructive text-sm">{errors.guestPhone.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="partySize">Party size</Label>
              <Input id="partySize" type="number" min={1} max={50} {...register("partySize")} />
              {errors.partySize && (
                <p className="text-destructive text-sm">{errors.partySize.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Textarea
                id="notes"
                placeholder="High chair, outdoor seating, etc."
                {...register("notes")}
              />
            </div>
            <Controller
              control={control}
              name="smsConsent"
              render={({ field }) => (
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="smsConsent"
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                  />
                  <Label htmlFor="smsConsent" className="text-muted-foreground font-normal">
                    {SMS_CONSENT_TEXT}
                  </Label>
                </div>
              )}
            />
            {serverError && (
              <Alert variant="destructive">
                <AlertCircleIcon />
                <AlertDescription>{serverError}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Joining..." : "Join waitlist"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
