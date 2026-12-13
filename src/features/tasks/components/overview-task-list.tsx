"use client";

import { useState } from "react";
import { Check, Circle } from "lucide-react";

type OverviewTask = {
  id: string;
  title: string;
  status: "TODO" | "IN_PROGRESS" | "COMPLETED";
  dueDate: string;
  assigneeName: string;
  assignedToUserId: string;
  eventName: string;
};

export function OverviewTaskList({ tasks: initialTasks, currentUserId, role }: { tasks: OverviewTask[]; currentUserId: string; role: string }) {
  const [tasks, setTasks] = useState(initialTasks);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const canManage = ["OWNER", "ADMIN", "MANAGER"].includes(role);

  async function toggleTask(task: OverviewTask) {
    if (busyId) return;
    const nextStatus = task.status === "COMPLETED" ? "TODO" : "COMPLETED";
    setBusyId(task.id);
    setError("");
    try {
      const response = await fetch(`/api/v1/weddings/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not update task status.");
      setTasks((current) => current.map((item) => item.id === task.id ? { ...item, status: nextStatus } : item));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update task status.");
    } finally {
      setBusyId("");
    }
  }

  return <>
    {error && <p className="overview-task-error" role="alert">{error}</p>}
    <div className="overview-sample-list task-overview-list">{tasks.map((task) => {
      const canChange = canManage || task.assignedToUserId === currentUserId;
      const complete = task.status === "COMPLETED";
      return <article key={task.id}>
        <button className={`task-status-icon ${complete ? "done" : ""}`} type="button" aria-label={complete ? `Reopen ${task.title}` : `Mark ${task.title} complete`} aria-pressed={complete} disabled={!canChange || busyId === task.id} onClick={() => toggleTask(task)} title={canChange ? (complete ? "Reopen task" : "Mark complete") : "Only assigned members can update this task"}>
          {complete ? <Check size={13} aria-hidden="true"/> : <Circle size={13} aria-hidden="true"/>}
        </button>
        <div><strong className={complete ? "completed" : ""}>{task.title}</strong><span>{task.assigneeName || "Unassigned"}{task.eventName !== "General" ? ` · ${task.eventName}` : ""}</span></div>
        <span className="overview-status">{complete ? "Completed" : task.status === "IN_PROGRESS" ? "In progress" : task.dueDate ? `Due ${task.dueDate}` : "To do"}</span>
      </article>;
    })}</div>
  </>;
}
