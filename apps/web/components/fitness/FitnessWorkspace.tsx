// Main Fitness Tracker Workspace coordinator component
"use client";

import { useEffect, useState } from "react";
import { useInitUIStore } from "@/store/uiStore";
import { useFitnessStore } from "@/store/fitnessStore";
import { useFitness } from "@/hook/fitness";
import { FitnessHeader } from "./FitnessHeader";
import { WorkoutLoggerView } from "./WorkoutLoggerView";
import { CardioView } from "./CardioView";
import { ExerciseLibraryView } from "./ExerciseLibraryView";
import { NutritionView } from "./NutritionView";
import { BodyAndRecoveryView } from "./BodyAndRecoveryView";
import { InsightsAndHistoryView } from "./InsightsAndHistoryView";
import { PlateAnd1RMModal } from "./PlateAnd1RMModal";
import { FitnessProfileModal } from "./FitnessProfileModal";

export function FitnessWorkspace() {
  useInitUIStore();
  const { activeTab } = useFitnessStore();
  const { userProfile, isLoading, upsertUserProfile } = useFitness();
  const [calcModalOpen, setCalcModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [hasCheckedOnboarding, setHasCheckedOnboarding] = useState(false);

  // Prompt for user body info only once if not yet onboarded
  useEffect(() => {
    if (isLoading || hasCheckedOnboarding) return;
    setHasCheckedOnboarding(true);
    if (!userProfile || !userProfile.isOnboarded) {
      setProfileModalOpen(true);
    }
  }, [isLoading, userProfile, hasCheckedOnboarding]);

  const isOnboarding = !userProfile || !userProfile.isOnboarded;

  return (
    <div className="min-h-screen w-full bg-[var(--bg)] text-[var(--b)] styled-scrollbar">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        <FitnessHeader
          onOpenCalculators={() => setCalcModalOpen(true)}
          onOpenProfile={() => setProfileModalOpen(true)}
          userWeightKg={userProfile?.weightKg}
        />

        {activeTab === "workout" && <WorkoutLoggerView />}
        {activeTab === "cardio" && <CardioView />}
        {activeTab === "library" && <ExerciseLibraryView />}
        {activeTab === "nutrition" && <NutritionView />}
        {activeTab === "body" && <BodyAndRecoveryView />}
        {activeTab === "insights" && <InsightsAndHistoryView />}
      </div>

      <PlateAnd1RMModal
        open={calcModalOpen}
        onClose={() => setCalcModalOpen(false)}
      />

      <FitnessProfileModal
        open={profileModalOpen}
        isOnboarding={isOnboarding}
        profile={userProfile}
        onClose={() => setProfileModalOpen(false)}
        onSave={upsertUserProfile}
      />
    </div>
  );
}
