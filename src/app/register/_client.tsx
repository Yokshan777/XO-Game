"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { AuthForm } from "@/app/login/_form";
import { Card } from "@/components/ui/Card";

export default function RegisterClient() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user) {
      router.push("/dashboard");
    }
  }, [user, router]);

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col items-center justify-center bg-background px-4 py-10">
      <Card padding="lg" className="w-full max-w-md">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-subtle" />}>
          <AuthForm mode="register" />
        </Suspense>
      </Card>
    </div>
  );
}
