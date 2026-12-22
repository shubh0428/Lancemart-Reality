"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleButton } from "@/components/auth/google-button";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import {
  loginAction,
  signupAction,
  forgotPasswordAction,
  type ActionState,
} from "@/app/(auth)/actions";

function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending && <Loader2 className="size-4 animate-spin" />}
      {children}
    </Button>
  );
}

function ErrorNote({ state }: { state: ActionState }) {
  if (!state?.error) return null;
  return (
    <div className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/8 px-3 py-2.5 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{state.error}</span>
    </div>
  );
}

function Divider() {
  return (
    <div className="relative my-5">
      <div className="absolute inset-0 flex items-center">
        <span className="w-full border-t" />
      </div>
      <div className="relative flex justify-center text-xs">
        <span className="bg-background px-2 text-muted-foreground">or</span>
      </div>
    </div>
  );
}

export function LoginForm() {
  const params = useSearchParams();
  const redirect = params.get("redirect") || "/";
  const [state, action] = useActionState(loginAction, undefined);

  return (
    <div>
      <div className="mb-6 space-y-1.5">
        <h2 className="font-heading text-2xl font-semibold tracking-tight">
          Welcome back
        </h2>
        <p className="text-sm text-muted-foreground">
          Sign in to your Lancemart Reality workspace.
        </p>
      </div>

      <GoogleButton />
      <Divider />

      <form action={action} className="space-y-4">
        <input type="hidden" name="redirect" value={redirect} />
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" placeholder="you@company.com" autoComplete="email" required />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/forgot-password" className="text-xs text-primary hover:underline">
              Forgot?
            </Link>
          </div>
          <Input id="password" name="password" type="password" placeholder="••••••••" autoComplete="current-password" required />
        </div>
        <ErrorNote state={state} />
        <SubmitButton>Sign in</SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New here?{" "}
        <Link href="/signup" className="font-medium text-primary hover:underline">
          Create a workspace
        </Link>
      </p>
    </div>
  );
}

export function SignupForm() {
  const [state, action] = useActionState(signupAction, undefined);

  return (
    <div>
      <div className="mb-6 space-y-1.5">
        <h2 className="font-heading text-2xl font-semibold tracking-tight">
          Create your workspace
        </h2>
        <p className="text-sm text-muted-foreground">
          Start your Lancemart Reality trial in under a minute.
        </p>
      </div>

      <GoogleButton label="Sign up with Google" />
      <Divider />

      <form action={action} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="full_name">Your name</Label>
          <Input id="full_name" name="full_name" placeholder="Priya Sharma" autoComplete="name" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="company">Company / project</Label>
          <Input id="company" name="company" placeholder="Skyline Developers" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Work email</Label>
          <Input id="email" name="email" type="email" placeholder="you@company.com" autoComplete="email" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input id="password" name="password" type="password" placeholder="At least 6 characters" autoComplete="new-password" required />
        </div>
        <ErrorNote state={state} />
        <SubmitButton>Create workspace</SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState(forgotPasswordAction, undefined);
  const [sent, setSent] = React.useState(false);
  const [origin, setOrigin] = React.useState("");
  React.useEffect(() => setOrigin(window.location.origin), []);

  return (
    <div>
      <div className="mb-6 space-y-1.5">
        <h2 className="font-heading text-2xl font-semibold tracking-tight">
          Reset your password
        </h2>
        <p className="text-sm text-muted-foreground">
          We&apos;ll email you a secure link to set a new one.
        </p>
      </div>

      {sent && !state?.error ? (
        <div className="flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2.5 text-sm text-success">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <span>If that email exists, a reset link is on its way.</span>
        </div>
      ) : (
        <form
          action={(fd) => {
            setSent(true);
            return action(fd);
          }}
          className="space-y-4"
        >
          <input type="hidden" name="origin" value={origin} />
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" placeholder="you@company.com" required />
          </div>
          <ErrorNote state={state} />
          <SubmitButton>Send reset link</SubmitButton>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link href="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
