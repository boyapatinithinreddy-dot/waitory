import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SubscribeButton } from "@/components/billing/subscribe-button";
import { formatMonthlyPrice } from "@/lib/billing/format-price";
import { createClient } from "@/lib/supabase/server";

export default async function BillingPage() {
  const supabase = await createClient();

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("status, plan_id, current_period_end, trial_end")
    .limit(1)
    .maybeSingle();

  const { data: plans } = await supabase
    .from("plans")
    .select("id, name, price_monthly_cents, currency, max_locations")
    .order("price_monthly_cents", { ascending: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Billing</h1>
        {subscription ? (
          <p className="text-muted-foreground flex items-center gap-2">
            Current status: <Badge variant="secondary">{subscription.status}</Badge>
          </p>
        ) : (
          <p className="text-muted-foreground">
            Only the organization owner can view and manage billing.
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {plans?.map((plan) => (
          <Card key={plan.id}>
            <CardHeader>
              <CardTitle>{plan.name}</CardTitle>
              <CardDescription>
                {formatMonthlyPrice(plan.price_monthly_cents, plan.currency)}/month &middot;{" "}
                {plan.max_locations ? `${plan.max_locations} locations` : "Unlimited locations"}
              </CardDescription>
            </CardHeader>
            <CardContent />
            <CardFooter>
              {subscription && (
                <SubscribeButton
                  planId={plan.id}
                  isCurrentPlan={subscription.plan_id === plan.id}
                />
              )}
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
