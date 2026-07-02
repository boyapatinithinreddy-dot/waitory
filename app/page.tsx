import { MessageCircleIcon, QrCodeIcon, ShoppingBagIcon } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const FEATURES = [
  {
    icon: QrCodeIcon,
    title: "QR check-in",
    description: "Guests scan a code at the host stand and join the queue in seconds -- no app.",
  },
  {
    icon: ShoppingBagIcon,
    title: "Takeout ordering",
    description: "A full menu, cart, and checkout guests can order from at home -- no phone tag.",
  },
  {
    icon: MessageCircleIcon,
    title: "SMS paging",
    description: "The moment a table or order is ready, guests get a text. No hovering by the door.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="bg-ink text-sidebar-foreground flex items-center justify-between px-6 py-4">
        <Link href="/" className="font-display text-lg font-semibold tracking-tight">
          Waitory
        </Link>
        <nav className="flex items-center gap-2">
          <Button render={<Link href="/login" />} variant="ghost" className="text-sidebar-foreground hover:bg-white/10 hover:text-sidebar-foreground">
            Log in
          </Button>
          <Button render={<Link href="/signup" />}>Get started</Button>
        </nav>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 md:py-24 lg:grid-cols-2">
          <div className="space-y-6">
            <Badge variant="secondary">For multi-location restaurant groups</Badge>
            <h1 className="font-display text-4xl leading-tight font-semibold tracking-tight text-balance md:text-5xl">
              One platform. Every guest. Every table. Every order.
            </h1>
            <p className="text-muted-foreground max-w-md text-lg text-pretty">
              Manage your waitlist and takeout orders, check guests in by QR code, and text them
              the instant their table or order is ready -- across every location.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" render={<Link href="/signup" />}>
                Get started
              </Button>
              <Button size="lg" render={<Link href="/login" />} variant="outline">
                Log in
              </Button>
            </div>
          </div>

          <Card className="border-border/60 shadow-lg">
            <CardContent className="space-y-3 pt-6">
              <div className="flex items-center justify-between">
                <p className="font-display text-sm font-semibold">Active queue</p>
                <span className="text-muted-foreground text-xs">Downtown</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border-l-4 border-l-buzzer bg-buzzer/5 p-3">
                <div>
                  <p className="text-sm font-medium">Priya S.</p>
                  <p className="text-muted-foreground text-xs">Party of 2</p>
                </div>
                <div className="bg-buzzer text-buzzer-foreground animate-buzzer-pulse flex size-8 items-center justify-center rounded-full text-xs font-semibold">
                  Go
                </div>
              </div>
              <div className="border-l-sage flex items-center justify-between rounded-lg border-l-4 bg-muted/50 p-3">
                <div>
                  <p className="text-sm font-medium">Marcus T.</p>
                  <p className="text-muted-foreground text-xs">Party of 4</p>
                </div>
                <span className="text-muted-foreground font-mono text-xs">~12 min</span>
              </div>
              <div className="border-l-sage flex items-center justify-between rounded-lg border-l-4 bg-muted/50 p-3">
                <div>
                  <p className="text-sm font-medium">Chen family</p>
                  <p className="text-muted-foreground text-xs">Party of 3</p>
                </div>
                <span className="text-muted-foreground font-mono text-xs">~18 min</span>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="border-t">
          <div className="mx-auto grid max-w-6xl gap-6 px-6 py-16 sm:grid-cols-3">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="space-y-3">
                <div className="bg-secondary text-secondary-foreground flex size-10 items-center justify-center rounded-full">
                  <feature.icon className="size-5" />
                </div>
                <h2 className="font-display text-lg font-semibold">{feature.title}</h2>
                <p className="text-muted-foreground text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="bg-ink text-sidebar-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-6 py-16 text-center">
          <h2 className="font-display text-2xl font-semibold text-balance md:text-3xl">
            Stop the door-side scramble. Start serving every guest instead.
          </h2>
          <Button size="lg" render={<Link href="/signup" />}>
            Get started
          </Button>
        </div>
      </footer>
    </div>
  );
}
