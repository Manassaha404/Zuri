"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useUserInfoStore } from "@/store/userInfoStore";

export function TermsBackButton() {
  const router = useRouter();
  const userId = useUserInfoStore((s) => s.userId);

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(userId ? "/" : "/signin");
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className="bt !w-auto text-xs font-medium flex items-center gap-1.5 px-3 py-1.5 shrink-0"
    >
      <ArrowLeft size={13} />
      <span>Back</span>
    </button>
  );
}
