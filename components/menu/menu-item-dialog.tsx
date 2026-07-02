"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { AlertCircleIcon, PlusIcon, XIcon } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";

import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { createMenuItem, setItemImage, updateMenuItem, uploadMenuImage } from "@/lib/menu/actions";
import { menuItemSchema, type MenuItemInput } from "@/lib/validation/menu";
import type { MenuItemRow } from "@/lib/menu/types";
import type { z } from "zod";

export function MenuItemDialog({
  locationId,
  categoryId,
  item,
  open,
  onOpenChange,
}: {
  locationId: string;
  categoryId: string;
  item: MenuItemRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        {open && (
          <MenuItemForm
            key={item?.id ?? "new"}
            locationId={locationId}
            categoryId={categoryId}
            item={item}
            onOpenChange={onOpenChange}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function MenuItemForm({
  locationId,
  categoryId,
  item,
  onOpenChange,
}: {
  locationId: string;
  categoryId: string;
  item: MenuItemRow | null;
  onOpenChange: (open: boolean) => void;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isUploading, setIsUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(item?.image_url ?? null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<z.input<typeof menuItemSchema>, unknown, MenuItemInput>({
    resolver: standardSchemaResolver(menuItemSchema),
    defaultValues: {
      name: item?.name ?? "",
      description: item?.description ?? "",
      priceDollars: item ? item.price_cents / 100 : 0,
      calorieMin: item?.calorie_min ?? "",
      calorieMax: item?.calorie_max ?? "",
      isVegetarian: item?.is_vegetarian ?? false,
      isGlutenFriendly: item?.is_gluten_friendly ?? false,
      isActive: item?.is_active ?? true,
      ingredientLabels: item?.ingredients.map((ingredient) => ingredient.label) ?? [],
    },
  });

  const onSubmit = (values: MenuItemInput) => {
    setServerError(null);
    startTransition(async () => {
      const result = item
        ? await updateMenuItem(item.id, locationId, values)
        : await createMenuItem(categoryId, locationId, values);
      if (result?.error) {
        setServerError(result.error);
        return;
      }
      onOpenChange(false);
    });
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !item) return;

    setIsUploading(true);
    setServerError(null);
    const formData = new FormData();
    formData.set("file", file);

    const result = await uploadMenuImage(locationId, formData);
    if ("error" in result) {
      setServerError(result.error);
      setIsUploading(false);
      return;
    }

    const saveResult = await setItemImage(item.id, locationId, result.url);
    if (saveResult?.error) {
      setServerError(saveResult.error);
    } else {
      setImageUrl(result.url);
    }
    setIsUploading(false);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-display">{item ? "Edit item" : "Add an item"}</DialogTitle>
        <DialogDescription>Menu items belong to one category.</DialogDescription>
      </DialogHeader>
      <form className="space-y-4" method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
        {item && (
          <div className="space-y-2">
            <Label>Photo</Label>
            <div className="flex items-center gap-4">
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- staff-uploaded photo, not eligible for next/image optimization
                <img
                  src={imageUrl}
                  alt={item.name}
                  className="size-16 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <div className="bg-muted text-muted-foreground flex size-16 shrink-0 items-center justify-center rounded-lg text-xs">
                  No photo
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {isUploading ? "Uploading..." : "Upload photo"}
              </Button>
            </div>
          </div>
        )}
        {!item && (
          <p className="text-muted-foreground text-xs">
            Save the item first, then reopen it to add a photo.
          </p>
        )}

        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" {...register("name")} />
          {errors.name && <p className="text-destructive text-sm">{errors.name.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Description (optional)</Label>
          <Textarea id="description" {...register("description")} />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="priceDollars">Price ($)</Label>
            <Input id="priceDollars" type="number" min={0} step="0.01" {...register("priceDollars")} />
            {errors.priceDollars && (
              <p className="text-destructive text-sm">{errors.priceDollars.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="calorieMin">Cals (min)</Label>
            <Input id="calorieMin" type="number" min={0} {...register("calorieMin")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="calorieMax">Cals (max)</Label>
            <Input id="calorieMax" type="number" min={0} {...register("calorieMax")} />
          </div>
        </div>
        <div className="flex flex-wrap gap-6">
          <Controller
            control={control}
            name="isVegetarian"
            render={({ field }) => (
              <div className="flex items-center gap-2">
                <Switch checked={field.value} onCheckedChange={field.onChange} id="isVegetarian" />
                <Label htmlFor="isVegetarian" className="font-normal">
                  Vegetarian
                </Label>
              </div>
            )}
          />
          <Controller
            control={control}
            name="isGlutenFriendly"
            render={({ field }) => (
              <div className="flex items-center gap-2">
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  id="isGlutenFriendly"
                />
                <Label htmlFor="isGlutenFriendly" className="font-normal">
                  Gluten-friendly
                </Label>
              </div>
            )}
          />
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
        </div>

        <div className="space-y-2">
          <Label>Removable ingredients (optional)</Label>
          <Controller
            control={control}
            name="ingredientLabels"
            render={({ field }) => (
              <div className="space-y-2">
                {field.value.map((label, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input
                      value={label}
                      onChange={(event) => {
                        const next = [...field.value];
                        next[index] = event.target.value;
                        field.onChange(next);
                      }}
                      placeholder="e.g. Homefries"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => field.onChange(field.value.filter((_, i) => i !== index))}
                      aria-label="Remove ingredient"
                    >
                      <XIcon />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => field.onChange([...field.value, ""])}
                >
                  <PlusIcon />
                  Add ingredient
                </Button>
              </div>
            )}
          />
        </div>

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
            {isPending ? "Saving..." : "Save item"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
