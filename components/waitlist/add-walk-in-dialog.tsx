"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { AlertCircleIcon, PlusIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addWalkIn } from "@/lib/waitlist/actions";
import { addWalkInSchema, type AddWalkInInput } from "@/lib/validation/waitlist";
import type { z } from "zod";

export function AddWalkInDialog({ locationId }: { locationId: string }) {
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.input<typeof addWalkInSchema>, unknown, AddWalkInInput>({
    resolver: standardSchemaResolver(addWalkInSchema),
    defaultValues: { partySize: 2 },
  });

  const onSubmit = (values: AddWalkInInput) => {
    setServerError(null);
    startTransition(async () => {
      const result = await addWalkIn(locationId, values);
      if (result?.error) {
        setServerError(result.error);
        return;
      }
      reset({ guestName: "", guestPhone: "", partySize: 2, notes: "" });
      setOpen(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <PlusIcon />
        Add walk-in
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display">Add a walk-in guest</DialogTitle>
          <DialogDescription>For guests who checked in at the host stand.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="space-y-2">
            <Label htmlFor="wi-guestName">Name</Label>
            <Input id="wi-guestName" {...register("guestName")} />
            {errors.guestName && (
              <p className="text-destructive text-sm">{errors.guestName.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="wi-guestPhone">Phone number</Label>
            <Input
              id="wi-guestPhone"
              type="tel"
              placeholder="(555) 555-5555"
              {...register("guestPhone")}
            />
            {errors.guestPhone && (
              <p className="text-destructive text-sm">{errors.guestPhone.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="wi-partySize">Party size</Label>
            <Input id="wi-partySize" type="number" min={1} max={50} {...register("partySize")} />
            {errors.partySize && (
              <p className="text-destructive text-sm">{errors.partySize.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="wi-notes">Notes (optional)</Label>
            <Textarea id="wi-notes" {...register("notes")} />
          </div>
          {serverError && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Adding..." : "Add to queue"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
