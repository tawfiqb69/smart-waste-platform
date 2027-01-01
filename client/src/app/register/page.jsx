"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import AuthShell from "@/components/auth-shell";
import FormField from "@/components/form-field";
import GoogleButton from "@/components/google-button";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { registerSchema } from "@/lib/validations";

export default function RegisterPage() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [isDone, setIsDone] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm();

  async function onSubmit(values) {
    setMessage("");

    const result = registerSchema.safeParse(values);
    if (!result.success) {
      // Show each error under its own input.
      result.error.issues.forEach((issue) => {
        setError(issue.path[0], { message: issue.message });
      });
      return;
    }

    try {
      const { error } = await authClient.signUp.email(result.data);
      if (error) {
        setMessage(error.message || "Registration failed");
        return;
      }
      setIsDone(true);
      setTimeout(() => router.push("/after-login"), 1000);
    } catch {
      setMessage("Something went wrong. Please try again.");
    }
  }

  return (
    <AuthShell title="Create your account" text="Sign up to request your first pickup.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField label="Full name" error={errors.name} {...register("name")} />
        <FormField label="Email" type="email" error={errors.email} {...register("email")} />
        <FormField label="Phone number" type="tel" error={errors.phone} {...register("phone")} />
        <FormField label="Password" type="password" error={errors.password} {...register("password")} />

        {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
        {isDone && <p className="text-sm text-success">Account created. Taking you home...</p>}

        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting || isDone}>
          {isSubmitting ? "Creating account..." : "Register"}
        </Button>
      </form>

      <GoogleButton />

      <p className="mt-6 text-center text-sm">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary underline">Log in</Link>
      </p>
    </AuthShell>
  );
}