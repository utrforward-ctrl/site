import { SignIn } from "@clerk/react";

import { useSearch } from "wouter";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function SignInPage() {
  const market = new URLSearchParams(useSearch()).get("next") === "marketplace";
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up${market ? "?next=marketplace" : ""}`}
        forceRedirectUrl={market ? `${basePath}/marketplace` : undefined}
      />
    </div>
  );
}
