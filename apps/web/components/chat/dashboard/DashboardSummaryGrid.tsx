"use client";

import { useMemo } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarClock,
  CheckSquare,
  FolderKanban,
  Sparkles,
  Timer,
  Video,
} from "lucide-react";
import { useTasks } from "@/hook/tasks";
import { useDeadlines } from "@/hook/deadlines";
import { useMeetings } from "@/hook/meetings";
import { useProjectBoard } from "@/hook/projects";
import type { SidebarFeatureId } from "../Sidebar";
import type { TaskPriority } from "@/components/tasks/types";
import {
  formatTimeRange,
  getRelativeDueLabel,
  getTodayIsoDate,
} from "./greetingUtils";

interface DashboardSummaryGridProps {
  onSelectFeature?: (feature: SidebarFeatureId | null) => void;
  onAskZuri: (prompt: string) => void;
}

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  urgent: "bg-red-500/10 text-red-500 border-red-500/25",
  high: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
  medium: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25",
  low: "bg-[var(--surface-card)] text-[var(--m)] border-[var(--h)]",
};

interface ProjectDeadlineEntry {
  id: string;
  title: string;
  projectName: string;
  projectColor: string;
  dueDate: string;
  kind: "project" | "milestone";
}

export function DashboardSummaryGrid({
  onSelectFeature,
  onAskZuri,
}: DashboardSummaryGridProps) {
  const { tasks, projects, isLoading: tasksLoading } = useTasks();
  const { deadlines, isLoading: deadlinesLoading } = useDeadlines();
  const { meetings, isLoading: meetingsLoading } = useMeetings();
  const { milestones, isLoading: projectsLoading } = useProjectBoard();

  const todayIso = getTodayIsoDate();

  const importantTasks = useMemo(() => {
    return tasks
      .filter((t) => t.status !== "done")
      .sort((a, b) => {
        const pDiff = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
        if (pDiff !== 0) return pDiff;
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return 0;
      })
      .slice(0, 4);
  }, [tasks]);

  const upcomingDeadlines = useMemo(() => {
    return deadlines
      .filter((d) => d.status !== "done")
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 4);
  }, [deadlines]);

  const upcomingMeetings = useMemo(() => {
    return meetings
      .filter((m) => m.date >= todayIso)
      .sort((a, b) => {
        const dateDiff = a.date.localeCompare(b.date);
        if (dateDiff !== 0) return dateDiff;
        return (a.startTime || "").localeCompare(b.startTime || "");
      })
      .slice(0, 4);
  }, [meetings, todayIso]);

  const projectDeadlines = useMemo(() => {
    const projectMap = new Map(projects.map((p) => [p.id, p]));
    const entries: ProjectDeadlineEntry[] = [];

    for (const p of projects) {
      if (p.deadline && p.status !== "completed") {
        entries.push({
          id: `proj-${p.id}`,
          title: p.name,
          projectName: p.status === "planning" ? "Planning" : "Active project",
          projectColor: p.color || "#f59e0b",
          dueDate: p.deadline,
          kind: "project",
        });
      }
    }

    for (const m of milestones) {
      if (m.dueDate) {
        const parent = projectMap.get(m.projectId);
        entries.push({
          id: `ms-${m.id}`,
          title: m.title,
          projectName: parent?.name || "Milestone",
          projectColor: parent?.color || "#f59e0b",
          dueDate: m.dueDate,
          kind: "milestone",
        });
      }
    }

    return entries
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 4);
  }, [projects, milestones]);

  const showTasks =
    (tasksLoading && tasks.length === 0) || importantTasks.length > 0;
  const showDeadlines =
    (deadlinesLoading && deadlines.length === 0) ||
    upcomingDeadlines.length > 0;
  const showMeetings =
    (meetingsLoading && meetings.length === 0) || upcomingMeetings.length > 0;
  const showProjects =
    (projectsLoading && projects.length === 0 && milestones.length === 0) ||
    projectDeadlines.length > 0;

  const visibleCardCount = [
    showTasks,
    showDeadlines,
    showMeetings,
    showProjects,
  ].filter(Boolean).length;

  if (visibleCardCount === 0) {
    return null;
  }

  return (
    <div
      className={`w-full mx-auto grid gap-3 text-left ${
        visibleCardCount === 1
          ? "grid-cols-1 max-w-xl"
          : "grid-cols-1 md:grid-cols-2 max-w-4xl"
      }`}
    >
      {/* Important Tasks */}
      {showTasks && (
        <DashboardCard
          title="Important Tasks"
          icon={<CheckSquare size={15} className="text-[#10b981]" />}
          count={importantTasks.length}
          isLoading={tasksLoading && tasks.length === 0}
          onOpenWorkspace={() => onSelectFeature?.("tasks")}
          onAskZuri={() =>
            onAskZuri("Review my important tasks and help me prioritize today.")
          }
        >
          {importantTasks.map((task) => {
            const due = getRelativeDueLabel(task.dueDate);
            return (
              <button
                key={task.id}
                type="button"
                onClick={() => onSelectFeature?.("tasks")}
                className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl hover:bg-[var(--surface-card)] transition-colors text-left group"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      task.priority === "urgent"
                        ? "bg-red-500"
                        : task.priority === "high"
                          ? "bg-amber-500"
                          : "bg-[#10b981]"
                    }`}
                  />
                  <span className="text-xs font-medium text-[var(--i)] truncate">
                    {task.title}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full border capitalize ${PRIORITY_BADGE[task.priority]}`}
                  >
                    {task.priority}
                  </span>
                  {due && (
                    <span
                      className={`text-[10px] font-medium tabular-nums ${
                        due.isOverdue
                          ? "text-red-500"
                          : due.isUrgent
                            ? "text-amber-500"
                            : "text-[var(--m)]"
                      }`}
                    >
                      {due.label}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </DashboardCard>
      )}

      {/* Deadlines */}
      {showDeadlines && (
        <DashboardCard
          title="Deadlines"
          icon={<Timer size={15} className="text-[#3b82f6]" />}
          count={upcomingDeadlines.length}
          isLoading={deadlinesLoading && deadlines.length === 0}
          onOpenWorkspace={() => onSelectFeature?.("deadlines")}
          onAskZuri={() =>
            onAskZuri("Summarize my upcoming and overdue deadlines.")
          }
        >
          {upcomingDeadlines.map((deadline) => {
            const due = getRelativeDueLabel(deadline.dueDate);
            return (
              <button
                key={deadline.id}
                type="button"
                onClick={() => onSelectFeature?.("deadlines")}
                className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl hover:bg-[var(--surface-card)] transition-colors text-left group"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {due?.isOverdue ? (
                    <AlertCircle size={13} className="text-red-500 shrink-0" />
                  ) : (
                    <CalendarClock
                      size={13}
                      className="text-[#3b82f6] shrink-0"
                    />
                  )}
                  <span className="text-xs font-medium text-[var(--i)] truncate">
                    {deadline.title}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--surface-card)] border border-[var(--h)] text-[var(--m)] capitalize">
                    {deadline.category}
                  </span>
                  {due && (
                    <span
                      className={`text-[10px] font-semibold tabular-nums ${
                        due.isOverdue
                          ? "text-red-500"
                          : due.isUrgent
                            ? "text-amber-500"
                            : "text-[var(--m)]"
                      }`}
                    >
                      {due.label}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </DashboardCard>
      )}

      {/* Meetings */}
      {showMeetings && (
        <DashboardCard
          title="Upcoming Meetings"
          icon={<Video size={15} className="text-[#8b5cf6]" />}
          count={upcomingMeetings.length}
          isLoading={meetingsLoading && meetings.length === 0}
          onOpenWorkspace={() => onSelectFeature?.("meetings")}
          onAskZuri={() =>
            onAskZuri("Help me prepare for my upcoming meetings.")
          }
        >
          {upcomingMeetings.map((meeting) => {
            const due = getRelativeDueLabel(meeting.date);
            const timeRange = formatTimeRange(
              meeting.startTime,
              meeting.endTime,
            );
            return (
              <button
                key={meeting.id}
                type="button"
                onClick={() => onSelectFeature?.("meetings")}
                className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl hover:bg-[var(--surface-card)] transition-colors text-left group"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8b5cf6] shrink-0" />
                  <span className="text-xs font-medium text-[var(--i)] truncate">
                    {meeting.title}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 text-[10px] font-medium">
                  {due && (
                    <span
                      className={
                        due.isUrgent
                          ? "text-[#8b5cf6] font-semibold"
                          : "text-[var(--m)]"
                      }
                    >
                      {due.label}
                    </span>
                  )}
                  {timeRange && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[var(--surface-card)] border border-[var(--h)] text-[var(--b)] tabular-nums">
                      {timeRange}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </DashboardCard>
      )}

      {/* Project Deadlines */}
      {showProjects && (
        <DashboardCard
          title="Project Deadlines"
          icon={<FolderKanban size={15} className="text-[#f59e0b]" />}
          count={projectDeadlines.length}
          isLoading={
            projectsLoading && projects.length === 0 && milestones.length === 0
          }
          onOpenWorkspace={() => onSelectFeature?.("projects")}
          onAskZuri={() =>
            onAskZuri("Check my project deadlines and milestone progress.")
          }
        >
          {projectDeadlines.map((entry) => {
            const due = getRelativeDueLabel(entry.dueDate);
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => onSelectFeature?.("projects")}
                className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl hover:bg-[var(--surface-card)] transition-colors text-left group"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: entry.projectColor }}
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-medium text-[var(--i)] truncate">
                      {entry.title}
                    </span>
                    <span className="text-[10px] text-[var(--m)] truncate">
                      {entry.projectName}
                    </span>
                  </div>
                </div>
                {due && (
                  <span
                    className={`text-[10px] font-semibold tabular-nums shrink-0 ${
                      due.isOverdue
                        ? "text-red-500"
                        : due.isUrgent
                          ? "text-amber-500"
                          : "text-[var(--m)]"
                    }`}
                  >
                    {due.label}
                  </span>
                )}
              </button>
            );
          })}
        </DashboardCard>
      )}
    </div>
  );
}

interface DashboardCardProps {
  title: string;
  icon: React.ReactNode;
  count: number;
  isLoading: boolean;
  onOpenWorkspace: () => void;
  onAskZuri: () => void;
  children: React.ReactNode;
}

function DashboardCard({
  title,
  icon,
  count,
  isLoading,
  onOpenWorkspace,
  onAskZuri,
  children,
}: DashboardCardProps) {
  return (
    <section className="rounded-2xl border border-[var(--h)] bg-[var(--s)]/60 p-3.5 flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2 px-1">
        <button
          type="button"
          onClick={onOpenWorkspace}
          className="flex items-center gap-2 min-w-0 text-left group"
        >
          <span className="w-7 h-7 rounded-lg bg-[var(--bg)] border border-[var(--h)] grid place-items-center shrink-0">
            {icon}
          </span>
          <span className="text-xs font-semibold text-[var(--i)] tracking-tight truncate group-hover:underline">
            {title}
          </span>
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[var(--surface-card)] border border-[var(--h)] text-[var(--m)] tabular-nums">
            {count}
          </span>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onAskZuri}
            title={`Ask Zuri about ${title.toLowerCase()}`}
            className="p-1.5 rounded-lg text-[var(--m)] hover:text-[var(--i)] hover:bg-[var(--surface-card)] transition-colors"
          >
            <Sparkles size={13} />
          </button>
          <button
            type="button"
            onClick={onOpenWorkspace}
            title={`Open ${title}`}
            className="p-1.5 rounded-lg text-[var(--m)] hover:text-[var(--i)] hover:bg-[var(--surface-card)] transition-colors"
          >
            <ArrowUpRight size={14} />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-0.5">
        {isLoading ? (
          <div className="flex flex-col gap-1.5 px-1 py-1">
            <div className="h-7 rounded-lg bg-[var(--h)]/60 animate-pulse" />
            <div className="h-7 rounded-lg bg-[var(--h)]/40 animate-pulse" />
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}
