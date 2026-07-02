"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { AlertCircleIcon, MinusIcon, PlusIcon, ShoppingCartIcon, XIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TAKEOUT_SMS_CONSENT_TEXT } from "@/lib/constants/consent";
import { placeTakeoutOrder } from "@/lib/orders/actions";
import { formatCents } from "@/lib/utils/currency";
import { cn } from "@/lib/utils";
import { guestDetailsSchema, type GuestDetailsInput } from "@/lib/validation/order";
import type { CartLine } from "@/lib/orders/types";

const TIP_PRESETS = [10, 15, 20] as const;

export function CartPanel({
  locationSlug,
  cart,
  taxRatePercent,
  prepMinutes,
  onAdjustQuantity,
  onRemoveLine,
}: {
  locationSlug: string;
  cart: CartLine[];
  taxRatePercent: number;
  prepMinutes: number;
  onAdjustQuantity: (key: string, delta: number) => void;
  onRemoveLine: (key: string) => void;
}) {
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [tipPreset, setTipPreset] = useState<(typeof TIP_PRESETS)[number] | "custom" | null>(null);
  const [customTip, setCustomTip] = useState("");

  const subtotalCents = cart.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
  const taxCents = Math.round((subtotalCents * taxRatePercent) / 100);
  const tipCents =
    tipPreset === "custom"
      ? Math.max(0, Math.round(Number(customTip || 0) * 100))
      : tipPreset
        ? Math.round((subtotalCents * tipPreset) / 100)
        : 0;
  const totalCents = subtotalCents + taxCents + tipCents;

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<GuestDetailsInput>({
    resolver: standardSchemaResolver(guestDetailsSchema),
    defaultValues: { smsConsent: false },
  });

  const onSubmit = (values: GuestDetailsInput) => {
    setServerError(null);
    startTransition(async () => {
      const result = await placeTakeoutOrder(locationSlug, {
        ...values,
        tipCents,
        items: cart.map((line) => ({
          menuItemId: line.menuItemId,
          quantity: line.quantity,
          removedIngredientLabels: line.removedIngredientLabels,
          specialNote: line.specialNote,
        })),
      });
      if (result?.error) {
        setServerError(result.error);
      }
    });
  };

  return (
    <Card className="sticky top-4">
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="font-display flex items-center gap-2">
          <ShoppingCartIcon className="size-4" />
          Your cart
        </CardTitle>
        <span className="text-muted-foreground text-sm">
          {cart.length} {cart.length === 1 ? "item" : "items"}
        </span>
      </CardHeader>
      <CardContent className="space-y-4">
        {cart.length === 0 ? (
          <p className="text-muted-foreground text-sm italic">
            Your cart is empty. Add menu items to begin!
          </p>
        ) : (
          <div className="space-y-3">
            {cart.map((line) => (
              <div key={line.key} className="border-b pb-3 last:border-b-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{line.name}</p>
                    {line.removedIngredientLabels.length > 0 && (
                      <p className="text-muted-foreground text-xs">
                        No {line.removedIngredientLabels.join(", ")}
                      </p>
                    )}
                    {line.specialNote && (
                      <p className="text-muted-foreground text-xs italic">
                        &ldquo;{line.specialNote}&rdquo;
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    type="button"
                    onClick={() => onRemoveLine(line.key)}
                    aria-label={`Remove ${line.name} from cart`}
                  >
                    <XIcon />
                  </Button>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon-xs"
                      type="button"
                      onClick={() => onAdjustQuantity(line.key, -1)}
                      aria-label="Decrease quantity"
                    >
                      <MinusIcon />
                    </Button>
                    <span className="w-5 text-center font-mono text-sm">{line.quantity}</span>
                    <Button
                      variant="outline"
                      size="icon-xs"
                      type="button"
                      onClick={() => onAdjustQuantity(line.key, 1)}
                      aria-label="Increase quantity"
                    >
                      <PlusIcon />
                    </Button>
                  </div>
                  <span className="font-mono text-sm">
                    {formatCents(line.unitPriceCents * line.quantity)}
                  </span>
                </div>
              </div>
            ))}

            {cart.length > 0 && !isCheckingOut && (
              <div className="space-y-2 pt-1">
                <Label className="text-xs tracking-wide uppercase">Add a tip</Label>
                <div className="flex flex-wrap gap-2">
                  {TIP_PRESETS.map((pct) => (
                    <button key={pct} type="button" onClick={() => setTipPreset(pct)}>
                      <Badge
                        variant="outline"
                        className={cn(
                          "cursor-pointer select-none",
                          tipPreset === pct && "border-primary/30 bg-primary/10 text-primary",
                        )}
                      >
                        {pct}%
                      </Badge>
                    </button>
                  ))}
                  <button type="button" onClick={() => setTipPreset("custom")}>
                    <Badge
                      variant="outline"
                      className={cn(
                        "cursor-pointer select-none",
                        tipPreset === "custom" && "border-primary/30 bg-primary/10 text-primary",
                      )}
                    >
                      Custom
                    </Badge>
                  </button>
                  <button type="button" onClick={() => setTipPreset(null)}>
                    <Badge
                      variant="outline"
                      className={cn(
                        "cursor-pointer select-none",
                        tipPreset === null && "border-primary/30 bg-primary/10 text-primary",
                      )}
                    >
                      No tip
                    </Badge>
                  </button>
                </div>
                {tipPreset === "custom" && (
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Tip amount"
                    value={customTip}
                    onChange={(event) => setCustomTip(event.target.value)}
                  />
                )}
              </div>
            )}

            <div className="space-y-1 pt-1 text-sm">
              <div className="text-muted-foreground flex items-center justify-between">
                <span>Subtotal</span>
                <span className="font-mono">{formatCents(subtotalCents)}</span>
              </div>
              <div className="text-muted-foreground flex items-center justify-between">
                <span>Tax</span>
                <span className="font-mono">{formatCents(taxCents)}</span>
              </div>
              <div className="text-muted-foreground flex items-center justify-between">
                <span>Tip</span>
                <span className="font-mono">{formatCents(tipCents)}</span>
              </div>
              <div className="flex items-center justify-between border-t pt-1 font-semibold">
                <span>Total</span>
                <span className="font-mono">{formatCents(totalCents)}</span>
              </div>
            </div>
            <p className="text-muted-foreground text-xs">Estimated ready in ~{prepMinutes} min</p>
          </div>
        )}

        {cart.length > 0 && !isCheckingOut && (
          <Button className="w-full" onClick={() => setIsCheckingOut(true)}>
            Checkout
          </Button>
        )}

        {isCheckingOut && (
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
                    {TAKEOUT_SMS_CONSENT_TEXT}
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
              {isPending ? "Placing order..." : `Place order · ${formatCents(totalCents)}`}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
