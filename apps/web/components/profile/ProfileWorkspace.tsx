"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  Loader2,
  Save,
  Settings,
  User as UserIcon,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useInitUIStore, useUIStore } from "@/store/uiStore";
import { useUserInfoStore } from "@/store/userInfoStore";
import { useUpdateProfile } from "@/hook/auth/useUpdateProfile";

const profileSchema = z.object({
  firstName: z
    .string()
    .min(1, "First name cannot be empty")
    .optional()
    .or(z.literal("")),
  lastName: z.string().optional(),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Only letters, numbers, and underscores")
    .optional()
    .or(z.literal("")),
  avatarUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

interface ProfileWorkspaceProps {
  standalone?: boolean;
}

export function ProfileWorkspace({
  standalone = false,
}: ProfileWorkspaceProps) {
  useInitUIStore();
  const { darkMode, toggleTheme } = useUIStore();
  const { fullName, username, email, avatarUrl } = useUserInfoStore();
  const { handleUpdateProfile, apiError, isUpdatingProfile, setApiError } =
    useUpdateProfile();

  const nameParts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  const initialFirstName = nameParts[0] ?? "";
  const initialLastName = nameParts.slice(1).join(" ");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: initialFirstName,
      lastName: initialLastName,
      username: username ?? "",
      avatarUrl: avatarUrl ?? "",
    },
  });

  useEffect(() => {
    const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
    reset({
      firstName: parts[0] ?? "",
      lastName: parts.slice(1).join(" "),
      username: username ?? "",
      avatarUrl: avatarUrl ?? "",
    });
  }, [fullName, username, avatarUrl, reset]);

  const displayName = fullName?.trim() || username?.trim() || "User";
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const onSubmit = (data: ProfileFormValues) => {
    setApiError(null);
    const payload: Record<string, string> = {};
    if (data.firstName?.trim()) payload.firstName = data.firstName.trim();
    if (data.lastName?.trim()) payload.lastName = data.lastName.trim();
    if (data.username?.trim()) payload.username = data.username.trim();
    if (data.avatarUrl?.trim()) payload.avatarUrl = data.avatarUrl.trim();
    void handleUpdateProfile(payload);
  };

  return (
    <div className="min-h-screen w-full bg-[var(--bg)] text-[var(--b)] styled-scrollbar overflow-x-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6 w-full min-w-0">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--h)] min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#8b5cf6]/10 text-[#8b5cf6] border border-[#8b5cf6]/20 flex items-center justify-center shrink-0">
              <Settings size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--i)] truncate">
                  Profile Settings
                </h1>
                {username && (
                  <span className="badge-pill bg-[var(--s)] text-[var(--m)] border border-[var(--h)]">
                    @{username}
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--m)] mt-0.5 truncate">
                Update your personal details and account preferences on Zuri.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {standalone && (
              <Link
                href="/"
                className="bt !w-auto !h-9 px-3 text-xs font-medium flex items-center gap-1.5 no-underline"
              >
                <ArrowLeft size={14} />
                <span>Back to chat</span>
              </Link>
            )}
            <ThemeToggle
              darkMode={darkMode}
              onToggle={toggleTheme}
              className="w-9 h-9 border border-[var(--h)] bg-[var(--s)] text-[var(--m)] hover:text-[var(--i)]"
              size={17}
            />
          </div>
        </header>

        {/* Account Summary Card */}
        <div className="rounded-2xl border border-[var(--h)] bg-[var(--surface-card)] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="w-12 h-12 rounded-full object-cover border border-[var(--h)] shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-[#8b5cf6]/15 text-[#8b5cf6] border border-[#8b5cf6]/25 grid place-items-center font-semibold text-sm shrink-0">
                {initials || <UserIcon size={18} />}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--i)] truncate">
                {displayName}
              </p>
              <p className="text-xs text-[var(--m)] truncate">
                {email || "No email set"}
              </p>
            </div>
          </div>
        </div>

        {/* Profile Form Card */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="rounded-2xl border border-[var(--h)] bg-[var(--surface-card)] p-5 sm:p-6 flex flex-col gap-5"
          noValidate
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="firstName"
                className="text-xs font-semibold text-[var(--i)]"
              >
                First name
              </label>
              <input
                id="firstName"
                type="text"
                placeholder="Jane"
                autoComplete="given-name"
                {...register("firstName")}
                className="w-full h-10 px-3 text-xs rounded-lg bg-[var(--bg)] border border-[var(--h)] text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)]"
              />
              {errors.firstName?.message && (
                <p className="text-[11px] text-red-500">
                  {errors.firstName.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="lastName"
                className="text-xs font-semibold text-[var(--i)]"
              >
                Last name
              </label>
              <input
                id="lastName"
                type="text"
                placeholder="Doe"
                autoComplete="family-name"
                {...register("lastName")}
                className="w-full h-10 px-3 text-xs rounded-lg bg-[var(--bg)] border border-[var(--h)] text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)]"
              />
              {errors.lastName?.message && (
                <p className="text-[11px] text-red-500">
                  {errors.lastName.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="username"
              className="text-xs font-semibold text-[var(--i)]"
            >
              Username
            </label>
            <input
              id="username"
              type="text"
              placeholder="jane_doe"
              autoComplete="username"
              {...register("username")}
              className="w-full h-10 px-3 text-xs rounded-lg bg-[var(--bg)] border border-[var(--h)] text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)]"
            />
            {errors.username?.message && (
              <p className="text-[11px] text-red-500">
                {errors.username.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="avatarUrl"
              className="text-xs font-semibold text-[var(--i)]"
            >
              Avatar URL
            </label>
            <input
              id="avatarUrl"
              type="url"
              placeholder="https://example.com/avatar.png"
              {...register("avatarUrl")}
              className="w-full h-10 px-3 text-xs rounded-lg bg-[var(--bg)] border border-[var(--h)] text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)]"
            />
            {errors.avatarUrl?.message && (
              <p className="text-[11px] text-red-500">
                {errors.avatarUrl.message}
              </p>
            )}
          </div>

          {apiError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-500">
              {apiError}
            </div>
          )}

          <div className="flex items-center justify-end pt-2 border-t border-[var(--h)]">
            <button
              type="submit"
              disabled={isUpdatingProfile}
              className="bt p !w-auto !h-9 px-4 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
            >
              {isUpdatingProfile ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save size={14} />
                  <span>Save changes</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Legal links */}
        <footer className="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs text-[var(--m)]">
          <Link
            href="/terms"
            className="hover:text-[var(--i)] transition-colors no-underline text-inherit"
          >
            Terms &amp; Conditions
          </Link>
          <span aria-hidden="true">&middot;</span>
          <Link
            href="/terms?tab=privacy"
            className="hover:text-[var(--i)] transition-colors no-underline text-inherit"
          >
            Privacy Policy
          </Link>
          <span aria-hidden="true">&middot;</span>
          <Link
            href="/terms?tab=refund"
            className="hover:text-[var(--i)] transition-colors no-underline text-inherit"
          >
            Refund Policy
          </Link>
        </footer>
      </div>
    </div>
  );
}
