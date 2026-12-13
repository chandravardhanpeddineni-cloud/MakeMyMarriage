import { redirect } from "next/navigation";
import { getCurrentWorkspace } from "@/features/auth/session";
import { getWeddingTaskWorkspace } from "@/features/tasks/services/task-service";
import { TaskWorkspace } from "@/features/tasks/components/task-workspace";

export default async function TasksPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (!workspace.wedding) redirect("/wedding/new");
  const taskData = await getWeddingTaskWorkspace(String(workspace.user._id));
  return <TaskWorkspace {...taskData} />;
}
