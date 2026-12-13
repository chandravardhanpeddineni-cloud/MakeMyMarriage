"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Circle, ListChecks, Plus, Search, Trash2, X } from "lucide-react";
import { dateInTimeZone } from "@/lib/date-time";

type Status = "TODO" | "IN_PROGRESS" | "COMPLETED";
type Priority = "LOW" | "MEDIUM" | "HIGH";
type Task = {
  id: string; title: string; description: string; status: Status; priority: Priority; dueDate: string;
  assignedToUserId: string; assigneeName: string; eventId: string; eventName: string;
  createdByUserId: string; completedAt: string;
};
type Member = { id: string; name: string; email: string; role: string };
type EventOption = { id: string; name: string; date: string };
type EventFilterOption = EventOption & { archived: boolean };
type Draft = { title: string; description: string; assignedToUserId: string; eventId: string; dueDate: string; priority: Priority; status: Status };
type Props = { tasks: Task[]; members: Member[]; events: EventOption[]; eventFilters: EventFilterOption[]; currentUserId: string; role: string };
type TaskView = "ALL" | "MINE" | "COMPLETED";

const canManageRole = (role: string) => ["OWNER", "ADMIN", "MANAGER"].includes(role);
const blankDraft = (): Draft => ({ title: "", description: "", assignedToUserId: "", eventId: "", dueDate: "", priority: "MEDIUM", status: "TODO" });
const dateLabel = (date: string) => date ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)) : "No due date";

export function TaskWorkspace({ tasks: initialTasks, members, events, eventFilters, currentUserId, role }: Props) {
  const [tasks, setTasks] = useState(initialTasks);
  const [view, setView] = useState<TaskView>("ALL");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [memberFilter, setMemberFilter] = useState("ALL");
  const [eventFilter, setEventFilter] = useState("ALL");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [today, setToday] = useState("");
  const canManage = canManageRole(role);

  useEffect(() => {
    const updateLocalDate = () => {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      setToday(dateInTimeZone(timeZone));
    };
    const initialUpdate = window.setTimeout(updateLocalDate, 0);
    const updateInterval = window.setInterval(updateLocalDate, 60_000);
    return () => {
      window.clearTimeout(initialUpdate);
      window.clearInterval(updateInterval);
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const filtered = useMemo(() => tasks.filter((task) => {
    const matchesView = view === "ALL" || (view === "MINE" ? task.assignedToUserId === currentUserId : task.status === "COMPLETED");
    const matchesStatus = statusFilter === "ALL" || task.status === statusFilter;
    const matchesPriority = priorityFilter === "ALL" || task.priority === priorityFilter;
    const matchesMember = memberFilter === "ALL" || (memberFilter === "UNASSIGNED" ? !task.assignedToUserId : task.assignedToUserId === memberFilter);
    const matchesEvent = eventFilter === "ALL" || (eventFilter === "GENERAL" ? !task.eventId : task.eventId === eventFilter);
    const query = search.trim().toLowerCase();
    return matchesView && matchesStatus && matchesPriority && matchesMember && matchesEvent && (!query || `${task.title} ${task.description} ${task.assigneeName} ${task.eventName}`.toLowerCase().includes(query));
  }), [tasks, view, currentUserId, statusFilter, priorityFilter, memberFilter, eventFilter, search]);

  async function refreshTasks() {
    const response = await fetch("/api/v1/weddings/tasks", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error?.message ?? "Could not refresh tasks.");
    setTasks(result.data.tasks as Task[]);
  }

  async function saveTask(draft: Draft) {
    setBusy(true); setError("");
    try {
      const response = await fetch(editing ? `/api/v1/weddings/tasks/${editing.id}` : "/api/v1/weddings/tasks", {
        method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.details?.[0]?.message ?? result.error?.message ?? "Could not save task.");
      await refreshTasks();
      setCreating(false); setEditing(null); setNotice(editing ? "Task updated." : "Task created.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save task."); }
    finally { setBusy(false); }
  }

  async function changeStatus(task: Task, status: Status) {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/v1/weddings/tasks/${task.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not update task status.");
      await refreshTasks(); setNotice("Task status updated.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update task status."); }
    finally { setBusy(false); }
  }

  async function deleteTask(task: Task) {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/v1/weddings/tasks/${task.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not delete task.");
      setTasks((items) => items.filter((item) => item.id !== task.id)); setDeleting(null); setNotice("Task deleted.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete task."); }
    finally { setBusy(false); }
  }

  const clearFilters = () => { setSearch(""); setStatusFilter("ALL"); setPriorityFilter("ALL"); setMemberFilter("ALL"); setEventFilter("ALL"); };
  const completedCount = tasks.filter((task) => task.status === "COMPLETED").length;
  const openCount = tasks.length - completedCount;

  return <section className="task-workspace">
    <div className="dashboard-page-heading"><div><p className="eyebrow">Shared checklist</p><h1 className="editorial">Planning Tasks</h1><p>Connect people to the work behind each wedding celebration.</p></div>{canManage && <button className="events-primary-button" onClick={() => { setError(""); setCreating(true); }}><Plus size={18}/>Create Task</button>}</div>
    <div className="task-summary-strip"><span><ListChecks size={17}/>{tasks.length} {tasks.length === 1 ? "task" : "tasks"}</span><span><Circle size={14}/>{openCount} open</span><span><CheckCircle2 size={16}/>{completedCount} completed</span></div>
    <div className="task-view-tabs" role="tablist" aria-label="Task views">{([ ["ALL", "All Tasks"], ["MINE", "My Tasks"], ["COMPLETED", "Completed"] ] as const).map(([id, label]) => <button role="tab" aria-selected={view === id} className={view === id ? "selected" : ""} key={id} onClick={() => setView(id)}>{label}{id === "MINE" && <small>{tasks.filter((task) => task.assignedToUserId === currentUserId && task.status !== "COMPLETED").length}</small>}</button>)}</div>
    <div className="task-filter-toolbar"><label className="task-search"><Search size={17}/><input aria-label="Search tasks" placeholder="Search tasks…" value={search} onChange={(event) => setSearch(event.target.value)}/></label><label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="ALL">All statuses</option><option value="TODO">Pending</option><option value="IN_PROGRESS">In Progress</option><option value="COMPLETED">Completed</option></select></label><label>Priority<select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option value="ALL">All priorities</option><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option></select></label><label>Assignee<select value={memberFilter} onChange={(event) => setMemberFilter(event.target.value)}><option value="ALL">All members</option><option value="UNASSIGNED">Unassigned</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label><label>Event<select value={eventFilter} onChange={(event) => setEventFilter(event.target.value)}><option value="ALL">All events</option><option value="GENERAL">General</option>{eventFilters.map((event) => <option key={event.id} value={event.id}>{event.name}{event.archived ? " · Archived" : ""}</option>)}</select></label></div>
    {(error || notice) && <p className={error ? "events-message error" : "events-message task-toast"} role={error ? "alert" : "status"}>{error || notice}<button onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss"><X size={15}/></button></p>}
    {!filtered.length ? <div className="task-empty-state"><CheckCircle2 size={30}/><h2 className="editorial">{tasks.length ? "No tasks match your current filters." : "No planning tasks yet."}</h2><p>{tasks.length ? "Try adjusting or clearing the filters." : "Create your first task to start coordinating the work."}</p>{tasks.length ? <button className="events-secondary-button" onClick={clearFilters}>Clear filters</button> : canManage && <button className="events-primary-button" onClick={() => setCreating(true)}><Plus size={16}/>Create Task</button>}</div>
      : <div className="task-card-list">{filtered.map((task) => {
        const canChangeStatus = canManage || task.assignedToUserId === currentUserId;
        const overdue = task.dueDate && today && task.dueDate < today && task.status !== "COMPLETED";
        return <article className={`task-card ${task.status === "COMPLETED" ? "is-completed" : ""}`} key={task.id}>
          <div className="task-card-main"><div className="task-card-title-row"><h2 className="editorial">{task.title}</h2></div>{task.description && <p>{task.description}</p>}<div className="task-card-meta"><span className={`task-priority ${task.priority.toLowerCase()}`}>{task.priority[0] + task.priority.slice(1).toLowerCase()} priority</span><span className={overdue ? "task-due-date overdue" : "task-due-date"}>{overdue ? "Overdue · " : task.dueDate ? "Due " : ""}{dateLabel(task.dueDate)}</span><span className="task-assignee">{task.assigneeName || "Unassigned"}</span><span className="task-event-chip">{task.eventName || "General"}</span></div></div>
          <div className="task-card-actions"><label className="task-status-control"><span className="sr-only">Status for {task.title}</span><select className={`task-status-select ${task.status.toLowerCase()}`} value={task.status} disabled={!canChangeStatus || busy} onChange={(event) => changeStatus(task, event.target.value as Status)}><option value="TODO">Pending</option><option value="IN_PROGRESS">In Progress</option><option value="COMPLETED">Completed</option></select></label>{canManage && <><button aria-label={`Edit ${task.title}`} onClick={() => { setError(""); setEditing(task); }}>Edit</button><button className="task-delete-button" aria-label={`Delete ${task.title}`} onClick={() => setDeleting(task)}><Trash2 size={15}/><span>Delete</span></button></>}</div>
        </article>;
      })}</div>}
    {(creating || editing) && <TaskDialog task={editing} members={members} events={events} busy={busy} error={error} onClose={() => { setCreating(false); setEditing(null); setError(""); }} onSave={saveTask}/>}
    {deleting && <div className="events-modal-backdrop"><section className="events-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="task-delete-title"><p className="eyebrow">Task Management</p><h2 className="editorial" id="task-delete-title">Delete “{deleting.title}”?</h2><p>This task will be permanently removed from the wedding workspace.</p>{error && <p className="events-message error" role="alert">{error}</p>}<div><button className="events-secondary-button" onClick={() => { setDeleting(null); setError(""); }}>Cancel</button><button className="events-danger-button" disabled={busy} onClick={() => deleteTask(deleting)}>Delete Task</button></div></section></div>}
  </section>;
}

function TaskDialog({ task, members, events, busy, error, onClose, onSave }: { task: Task | null; members: Member[]; events: EventOption[]; busy: boolean; error: string; onClose: () => void; onSave: (draft: Draft) => void }) {
  const [draft, setDraft] = useState<Draft>(task ? { title: task.title, description: task.description, assignedToUserId: task.assignedToUserId, eventId: task.eventId, dueDate: task.dueDate, priority: task.priority, status: task.status } : blankDraft());
  const availableEvents = task?.eventId && !events.some((event) => event.id === task.eventId)
    ? [...events, { id: task.eventId, name: `${task.eventName} · Archived`, date: "" }]
    : events;
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  return <div className="events-modal-backdrop"><form className="events-form-modal task-form-modal" role="dialog" aria-modal="true" aria-labelledby="task-form-title" onSubmit={(event) => { event.preventDefault(); onSave(draft); }}>
    <div className="events-modal-heading"><div><p className="eyebrow">Task Management</p><h2 className="editorial" id="task-form-title">{task ? "Edit Task" : "Create Task"}</h2></div><button type="button" aria-label="Close" onClick={onClose}><X size={20}/></button></div>
    <div className="events-form-grid"><label className="span-two">Task Title<input required minLength={2} maxLength={160} value={draft.title} onChange={(event) => update("title", event.target.value)}/></label><label className="span-two">Description <span className="task-optional">(optional)</span><textarea rows={3} maxLength={1600} value={draft.description} onChange={(event) => update("description", event.target.value)}/></label><label>Assignee<select value={draft.assignedToUserId} onChange={(event) => update("assignedToUserId", event.target.value)}><option value="">Unassigned</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name} · {member.role.toLowerCase()}</option>)}</select></label><label>Linked Event<select value={draft.eventId} onChange={(event) => update("eventId", event.target.value)}><option value="">None / General</option>{availableEvents.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Due Date<input type="date" value={draft.dueDate} onChange={(event) => update("dueDate", event.target.value)}/></label><label>Priority<select value={draft.priority} onChange={(event) => update("priority", event.target.value as Priority)}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select></label><label>Status<select value={draft.status} onChange={(event) => update("status", event.target.value as Status)}><option value="TODO">Pending</option><option value="IN_PROGRESS">In Progress</option><option value="COMPLETED">Completed</option></select></label></div>
    {error && <p className="events-message error" role="alert">{error}</p>}<div className="events-modal-actions"><button className="events-secondary-button" type="button" onClick={onClose}>Cancel</button><button className="events-primary-button" disabled={busy} type="submit">{busy ? "Saving…" : "Save Task"}</button></div>
  </form></div>;
}
