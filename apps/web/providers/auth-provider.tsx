"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { trpc } from "@/trpc/client";
import { useUserInfoStore } from "@/store/userInfoStore";
import { AppLoadingState } from "@/components/ui/AppLoadingState";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { setUserInfo, setInitialized, isInitialized } = useUserInfoStore();
  const { data, isLoading, isFetching, isError } = trpc.auth.getMe.useQuery(
    undefined,
    {
      retry: false,
    },
  );

  useEffect(() => {
    if (isLoading || isFetching) return;
    const publicRoutes = ["/signin", "/forgot-password", "/terms"];
    const isPublicRoute =
      publicRoutes.includes(pathname) ||
      pathname.startsWith("/signup") ||
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/reset-password/") ||
      pathname.startsWith("/legal") ||
      pathname.startsWith("/terms");

    if (isError || !data?.users?.userId) {
      setInitialized(true);
      setUserInfo({
        userId: undefined,
        email: undefined,
        fullName: undefined,
        username: undefined,
        avatarUrl: null,
      });
      if (!isPublicRoute) {
        router.replace("/signin");
      }
      return;
    }
    if (data?.users?.userId) {
      const first = data.users.firstName ?? "";
      const last = data.users.lastName ?? "";
      const derivedFullName = `${first}`.trim() || data.users.username;

      setUserInfo({
        userId: data.users.userId,
        email: data.users.email,
        fullName: derivedFullName,
        username: data.users.username,
        avatarUrl: data?.users.avatarUrl,
      });
      setInitialized(true);

      const isAuthRoute =
        pathname === "/signin" || pathname.startsWith("/signup");

      if (isAuthRoute) {
        router.replace("/");
      }
    }
  }, [
    data,
    isLoading,
    isFetching,
    isError,
    pathname,
    router,
    setInitialized,
    setUserInfo,
  ]);

  if (!isInitialized && (isLoading || isFetching)) {
    return <AppLoadingState />;
  }
  return <>{children}</>;
}
