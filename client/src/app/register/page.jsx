"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import FormField from "@/components/form-field";
import GoogleButton from "@/components/google-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Create your account</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <FormField label="Full name" error={errors.name} {...register("name")} />
            <FormField label="Email" type="email" error={errors.email} {...register("email")} />
            <FormField label="Phone number" type="tel" error={errors.phone} {...register("phone")} />
            <FormField label="Password" type="password" error={errors.password} {...register("password")} />

            {message && <p className="text-sm text-red-600">{message}</p>}
            {isDone && <p className="text-sm text-green-600">Account created. Taking you home...</p>}

            <Button type="submit" className="w-full" disabled={isSubmitting || isDone}>
              {isSubmitting ? "Creating account..." : "Register"}
            </Button>
          </form>

          <GoogleButton />

          <p className="mt-4 text-sm">
            Already have an account?{" "}
            <Link href="/login" className="underline">Log in</Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}