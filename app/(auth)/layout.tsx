import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="bg-ink text-sidebar-foreground relative hidden flex-col justify-between overflow-hidden p-10 lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "radial-gradient(circle, currentColor 1.5px, transparent 1.5px)",
            backgroundSize: "24px 24px",
          }}
        />
        <Link href="/" className="font-display relative text-xl font-semibold tracking-tight">
          Waitory
        </Link>
        <div className="relative space-y-3">
          <p className="font-display text-3xl leading-snug font-medium text-balance">
            One platform. Every guest. Every table. Every order.
          </p>
          <p className="text-sm text-white/60">
            QR check-in, takeout ordering, live queue management, and SMS paging for
            multi-location restaurant groups.
          </p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
