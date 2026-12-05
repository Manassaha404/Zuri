import type { Metadata } from "next";
import { ProfileWorkspace } from "@/components/profile";

export const metadata: Metadata = {
  title: "Profile Settings",
  description: "Update your profile settings on Zuri.",
};

export default function ProfilePage() {
  return <ProfileWorkspace standalone />;
}
