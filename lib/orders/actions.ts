"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";

import { TAKEOUT_SMS_CONSENT_TEXT } from "@/lib/constants/consent";
import { getQuotedPrepMinutes } from "@/lib/orders/prep-time";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { normalizeUsPhone } from "@/lib/utils/phone";
import { sendSms } from "@/lib/waitlist/sms-delivery";
import { takeoutOrderReadyMessage } from "@/lib/waitlist/sms-templates";
import { placeOrderSchema, type PlaceOrderInput } from "@/lib/validation/order";
import type { Database, PrepMode, TakeoutOrderStatus } from "@/types/database.types";

type ActionError = { error: string };

/**
 * Guest checkout. Guests never have a Supabase session, so this uses the
 * service role and does its own validation -- same trust boundary as
 * lib/waitlist/actions.ts::joinWaitlist. Prices, tax, and the total are
 * never trusted from the client: every line item's price is re-read from
 * menu_items, and tax/total are recomputed here from the location's own
 * tax rate and the guest's chosen tip.
 */
export async function placeTakeoutOrder(
  locationSlug: string,
  input: PlaceOrderInput,
): Promise<ActionError | undefined> {
  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const normalizedPhone = normalizeUsPhone(parsed.data.guestPhone);
  if (!normalizedPhone) {
    return { error: "Enter a valid 10-digit US phone number." };
  }

  const admin = createAdminClient();

  const { data: location } = await admin
    .from("locations")
    .select(
      "id, is_active, tax_rate_percent, prep_mode, default_prep_minutes, busy_prep_minutes, very_busy_prep_minutes",
    )
    .eq("slug", locationSlug)
    .maybeSingle();

  if (!location || !location.is_active) {
    return { error: "This location isn't accepting takeout orders right now." };
  }

  const menuItemIds = [...new Set(parsed.data.items.map((item) => item.menuItemId))];

  const { data: menuItems } = await admin
    .from("menu_items")
    .select("id, category_id, name, price_cents, is_active")
    .in("id", menuItemIds);

  const categoryIds = [...new Set((menuItems ?? []).map((item) => item.category_id))];
  const { data: categories } = await admin
    .from("menu_categories")
    .select("id, location_id, is_active")
    .in("id", categoryIds);

  const categoryById = new Map((categories ?? []).map((category) => [category.id, category]));

  const menuItemById = new Map(
    (menuItems ?? [])
      .filter((item) => {
        const category = categoryById.get(item.category_id);
        return item.is_active && category?.is_active && category.location_id === location.id;
      })
      .map((item) => [item.id, item]),
  );

  if (menuItemById.size !== menuItemIds.length) {
    return { error: "One or more items in your order are no longer available." };
  }

  let subtotalCents = 0;
  const orderItemRows: Database["public"]["Tables"]["takeout_order_items"]["Insert"][] = [];

  for (const line of parsed.data.items) {
    const menuItem = menuItemById.get(line.menuItemId)!;
    subtotalCents += menuItem.price_cents * line.quantity;
    orderItemRows.push({
      order_id: "", // filled in after the order row is created
      menu_item_id: menuItem.id,
      item_name: menuItem.name,
      unit_price_cents: menuItem.price_cents,
      quantity: line.quantity,
      removed_ingredient_labels: line.removedIngredientLabels,
      special_note: line.specialNote || null,
    });
  }

  const taxCents = Math.round((subtotalCents * location.tax_rate_percent) / 100);
  const tipCents = parsed.data.tipCents;
  const totalCents = subtotalCents + taxCents + tipCents;
  const prepMinutesQuoted = getQuotedPrepMinutes(location);
  const consentedAt = parsed.data.smsConsent ? new Date().toISOString() : null;

  const { data: order, error: insertOrderError } = await admin
    .from("takeout_orders")
    .insert({
      location_id: location.id,
      guest_name: parsed.data.guestName,
      guest_phone: normalizedPhone,
      subtotal_cents: subtotalCents,
      tax_cents: taxCents,
      tip_cents: tipCents,
      total_cents: totalCents,
      prep_minutes_quoted: prepMinutesQuoted,
      sms_consent: parsed.data.smsConsent,
      sms_consent_text: parsed.data.smsConsent ? TAKEOUT_SMS_CONSENT_TEXT : null,
      sms_consent_at: consentedAt,
      notes: parsed.data.notes || null,
    })
    .select("id, ticket_token")
    .single();

  if (insertOrderError || !order) {
    return { error: "Could not place your order. Please try again." };
  }

  const { error: insertItemsError } = await admin
    .from("takeout_order_items")
    .insert(orderItemRows.map((row) => ({ ...row, order_id: order.id })));

  if (insertItemsError) {
    return { error: "Could not place your order. Please try again." };
  }

  redirect(`/pickup/${order.ticket_token}`);
}

/**
 * Transitions a takeout order's status. Relies on the takeout_orders_update
 * RLS policy for authorization. When an order becomes "ready", sends the
 * pickup SMS (if the guest consented and the location has a Twilio
 * number) -- same after()-scheduled, non-blocking shape as the waitlist
 * "notified" SMS in lib/waitlist/actions.ts.
 */
export async function updateTakeoutOrderStatus(
  orderId: string,
  status: TakeoutOrderStatus,
): Promise<ActionError | undefined> {
  const supabase = await createClient();
  const now = new Date().toISOString();

  const update: Database["public"]["Tables"]["takeout_orders"]["Update"] =
    status === "ready"
      ? { status, ready_at: now }
      : status === "completed"
        ? { status, completed_at: now }
        : status === "cancelled"
          ? { status, cancelled_at: now }
          : { status };

  const { data: updatedOrder, error } = await supabase
    .from("takeout_orders")
    .update(update)
    .eq("id", orderId)
    .select("id, guest_name, guest_phone, sms_consent, total_cents, location_id")
    .single();

  if (error || !updatedOrder) {
    return { error: "Could not update this order. Please try again." };
  }

  if (status === "ready" && updatedOrder.sms_consent) {
    const { data: location } = await supabase
      .from("locations")
      .select("name, twilio_from_number")
      .eq("id", updatedOrder.location_id)
      .maybeSingle();

    if (location?.twilio_from_number) {
      const fromNumber = location.twilio_from_number;
      after(() =>
        sendSms({
          takeoutOrderId: updatedOrder.id,
          locationId: updatedOrder.location_id,
          toNumber: updatedOrder.guest_phone,
          fromNumber,
          body: takeoutOrderReadyMessage(updatedOrder.guest_name, location.name, updatedOrder.total_cents),
        }),
      );
    }
  }
}

/**
 * Staff-adjustable prep-time mode for a location (Normal / Busy / Very
 * busy) -- reuses the existing locations_update RLS policy, which is
 * owner/manager only (not host). If hosts need to bump this themselves
 * without a manager, that's a separate, narrower RLS policy to add later
 * rather than widening locations_update wholesale.
 */
export async function updateLocationPrepMode(
  locationId: string,
  prepMode: PrepMode,
): Promise<ActionError | undefined> {
  const supabase = await createClient();

  const { error } = await supabase
    .from("locations")
    .update({ prep_mode: prepMode })
    .eq("id", locationId);

  if (error) {
    return { error: "Could not update prep time. Please try again." };
  }
}
