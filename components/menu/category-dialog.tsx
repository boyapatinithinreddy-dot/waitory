"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { AlertCircleIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { createCategory, updateCategory } from "@/lib/menu/actions";
import { cn } from "@/lib/utils";
import { categorySchema, type CategoryInput } from "@/lib/validation/menu";
import type { MenuCategoryRow } from "@/lib/menu/types";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function CategoryDialog({
  locationId,
  category,
  open,
  onOpenChange,
}: {
  locationId: string;
  category: MenuCategoryRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && (
          <CategoryForm
            key={category?.id ?? "new"}
            locationId={locationId}
            category={category}
            onOpenChange={onOpenChange}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CategoryForm({
  locationId,
  category,
  onOpenChange,
}: {
  locationId: string;
  category: MenuCategoryRow | null;
  onOpenChange: (open: boolean) => void;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<CategoryInput>({
    resolver: standardSchemaResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? "",
      description: category?.description ?? "",
      isActive: category?.is_active ?? true,
      availableDays: category?.available_days ?? [0, 1, 2, 3, 4, 5, 6],
      availableStartTime: category?.available_start_time?.slice(0, 5) ?? "",
      availableEndTime: category?.available_end_time?.slice(0, 5) ?? "",
    },
  });

  const onSubmit = (values: CategoryInput) => {
    setServerError(null);
    startTransition(async () => {
      const result = category
        ? await updateCategory(category.id, locationId, values)
        : await createCategory(locationId, values);
      if (result?.error) {
        setServerError(result.error);
        return;
      }
      onOpenChange(false);
    });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-display">
          {category ? "Edit category" : "Add a category"}
        </DialogTitle>
        <DialogDescription>
          Categories group menu items, like &ldquo;Breakfast&rdquo; or &ldquo;Sides.&rdquo;
        </DialogDescription>
      </DialogHeader>
      <form className="space-y-4" method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" {...register("name")} />
          {errors.name && <p className="text-destructive text-sm">{errors.name.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Description (optional)</Label>
          <Textarea id="description" {...register("description")} />
        </div>
        <div className="space-y-2">
          <Label>Available days</Label>
          <Controller
            control={control}
            name="availableDays"
            render={({ field }) => (
              <div className="flex flex-wrap gap-2">
                {DAY_LABELS.map((label, index) => {
                  const selected = field.value.includes(index);
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() =>
                        field.onChange(
                          selected
                            ? field.value.filter((day) => day !== index)
                            : [...field.value, index].sort(),
                        )
                      }
                    >
                      <Badge
                        variant="outline"
                        className={cn(
                          "cursor-pointer select-none",
                          selected && "border-primary/30 bg-primary/10 text-primary",
                        )}
                      >
                        {label}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            )}
          />
          {errors.availableDays && (
            <p className="text-destructive text-sm">{errors.availableDays.message}</p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="availableStartTime">Start time (optional)</Label>
            <Input id="availableStartTime" type="time" {...register("availableStartTime")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="availableEndTime">End time (optional)</Label>
            <Input id="availableEndTime" type="time" {...register("availableEndTime")} />
          </div>
        </div>
        {errors.availableEndTime && (
          <p className="text-destructive text-sm">{errors.availableEndTime.message}</p>
        )}
        <Controller
          control={control}
          name="isActive"
          render={({ field }) => (
            <div className="flex items-center gap-2">
              <Switch checked={field.value} onCheckedChange={field.onChange} id="isActive" />
              <Label htmlFor="isActive" className="font-normal">
                Visible to guests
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
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving..." : "Save category"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
