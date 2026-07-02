"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { AlertCircleIcon } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { signUp } from "@/lib/auth/actions";
import { US_TIMEZONES } from "@/lib/constants/timezones";
import { signUpSchema, type SignUpInput } from "@/lib/validation/auth";

export function SignupForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<SignUpInput>({
    resolver: standardSchemaResolver(signUpSchema),
    // Select is controlled from the first render -- an initially `undefined`
    // value here makes Base UI's Select flip from uncontrolled to controlled
    // on the first selection and log a warning.
    defaultValues: { locationTimezone: "" as SignUpInput["locationTimezone"] },
  });

  const onSubmit = (values: SignUpInput) => {
    setServerError(null);
    startTransition(async () => {
      const result = await signUp(values);
      if (result?.error) {
        setServerError(result.error);
      }
    });
  };

  return (
    <Card className="border-none shadow-none sm:border sm:shadow-sm">
      <CardHeader className="space-y-1.5">
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          Set up your restaurant
        </h1>
        <p className="text-muted-foreground text-sm">
          Create your restaurant group and its first location. Add more locations later.
        </p>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="space-y-2">
            <Label htmlFor="fullName">Your name</Label>
            <Input id="fullName" autoComplete="name" {...register("fullName")} />
            {errors.fullName && (
              <p className="text-destructive text-sm">{errors.fullName.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" {...register("email")} />
            {errors.email && <p className="text-destructive text-sm">{errors.email.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              {...register("password")}
            />
            {errors.password && (
              <p className="text-destructive text-sm">{errors.password.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="organizationName">Restaurant group name</Label>
            <Input id="organizationName" {...register("organizationName")} />
            {errors.organizationName && (
              <p className="text-destructive text-sm">{errors.organizationName.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="locationName">First location name</Label>
            <Input id="locationName" placeholder="e.g. Downtown" {...register("locationName")} />
            {errors.locationName && (
              <p className="text-destructive text-sm">{errors.locationName.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="locationTimezone">Location time zone</Label>
            <Controller
              control={control}
              name="locationTimezone"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="locationTimezone" className="w-full">
                    <SelectValue placeholder="Select a time zone">
                      {(value: string | null) =>
                        US_TIMEZONES.find((tz) => tz.value === value)?.label ?? "Select a time zone"
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {US_TIMEZONES.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.locationTimezone && (
              <p className="text-destructive text-sm">Select a time zone</p>
            )}
          </div>
          {serverError && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Creating account..." : "Create account"}
          </Button>
        </form>
        <p className="text-muted-foreground mt-6 text-center text-sm">
          Already have an account?{" "}
          <Link href="/login" className="text-foreground font-medium underline underline-offset-4">
            Log in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
