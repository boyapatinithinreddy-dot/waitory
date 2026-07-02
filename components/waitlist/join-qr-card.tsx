import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function JoinQrCard({ qrDataUrl, joinUrl }: { qrDataUrl: string; joinUrl: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Guest QR code</CardTitle>
        <CardDescription>
          Print this at the host stand, or share the link for at-home customers. Either way,
          guests choose to join the waitlist or order takeout.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-4">
        <div className="border-border bg-background shrink-0 rounded-lg border p-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- data URL, not eligible for next/image optimization */}
          <img
            src={qrDataUrl}
            alt="QR code linking to the guest waitlist and takeout entry page"
            width={120}
            height={120}
            className="block"
          />
        </div>
        <p className="text-muted-foreground min-w-0 font-mono text-sm break-all">{joinUrl}</p>
      </CardContent>
    </Card>
  );
}
