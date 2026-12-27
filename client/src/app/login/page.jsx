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
import { loginSchema } from "@/lib/validations";

export default function LoginPage() {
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

    const result = loginSchema.safeParse(values);
    if (!result.success) {
      result.error.issues.forEach((issue) => {
        setError(issue.path[0], { message: issue.message });
      });
      return;
    }

    try {
      const { error } = await authClient.signIn.email(result.data);
      if (error) {
        setMessage(error.message || "Login failed");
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
          <CardTitle>Log in</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <FormField label="Email" type="email" error={errors.email} {...register("email")} />
            <FormField label="Password" type="password" error={errors.password} {...register("password")} />

            {message && <p className="text-sm text-red-600">{message}</p>}
            {isDone && <p className="text-sm text-green-600">Logged in. Taking you home...</p>}

            <Button type="submit" className="w-full" disabled={isSubmitting || isDone}>
              {isSubmitting ? "Logging in..." : "Log in"}
            </Button>
          </form>

          <GoogleButton />

          <p className="mt-4 text-sm">
            New here?{" "}
            <Link href="/register" className="underline">Create an account</Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}