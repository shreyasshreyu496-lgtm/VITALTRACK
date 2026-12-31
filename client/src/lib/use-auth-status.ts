import { useEffect, useState } from "react";
import { unavailableAuthProviders, type AuthProviderStatus } from "./auth-client";

export function useProviderStatus(): AuthProviderStatus {
  const [status, setStatus] = useState<AuthProviderStatus>(unavailableAuthProviders);
  useEffect(() => {
    let active = true;
    fetch("/api/auth/providers", { credentials: "include", cache: "no-store" })
      .then(response => response.ok ? response.json() as Promise<AuthProviderStatus> : Promise.reject(new Error("unavailable")))
      .then(value => { if (active) setStatus(value); })
      .catch(() => { if (active) setStatus(unavailableAuthProviders); });
    return () => { active = false; };
  }, []);
  return status;
}
