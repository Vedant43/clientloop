import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api, Task } from "../api";

const COLUMNS: Task["status"][] = ["todo", "doing", "done"];
const COLUMN_LABELS: Record<Task["status"], string> = {
  todo: "To Do",
  doing: "Doing",
  done: "Done",
};

export default function ProjectBoard() {
  const { id } = useParams<{ id: string }>();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [runningLogId, setRunningLogId] = useState<Record<string, string>>({});

  async function loadTasks() {
    const { data } = await api.get<Task[]>(`/tasks/project/${id}`);
    setTasks(data);
  }

  useEffect(() => {
    loadTasks();
  }, [id]);

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    await api.post("/tasks", { projectId: id, title });
    setTitle("");
    loadTasks();
  }

  async function moveTask(taskId: string, status: Task["status"]) {
    await api.patch(`/tasks/${taskId}`, { status });
    loadTasks();
  }

  async function startTimer(taskId: string) {
    const { data } = await api.post("/timelogs/start", { taskId });
    setRunningLogId((prev) => ({ ...prev, [taskId]: data.id }));
  }

  async function stopTimer(taskId: string) {
    const logId = runningLogId[taskId];
    if (!logId) return;
    await api.post(`/timelogs/${logId}/stop`);
    setRunningLogId((prev) => {
      const next = { ...prev };
      delete next[taskId];
      return next;
    });
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <Link to="/" className="text-sm text-slate-500 underline">
          ← Back
        </Link>

        <form onSubmit={addTask} className="bg-white p-4 rounded-xl shadow-sm flex gap-2">
          <input
            className="flex-1 border rounded px-3 py-2 text-sm"
            placeholder="New task title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <button className="bg-slate-900 text-white rounded px-4 py-2 text-sm font-medium">
            Add task
          </button>
        </form>

        <div className="grid grid-cols-3 gap-4">
          {COLUMNS.map((col) => (
            <div key={col} className="bg-white rounded-xl shadow-sm p-3 space-y-2">
              <h2 className="text-sm font-semibold text-slate-500">{COLUMN_LABELS[col]}</h2>
              {tasks
                .filter((t) => t.status === col)
                .map((t) => (
                  <div key={t.id} className="border rounded-lg p-3 space-y-2">
                    <p className="text-sm">{t.title}</p>
                    <div className="flex gap-1">
                      {COLUMNS.filter((c) => c !== col).map((c) => (
                        <button
                          key={c}
                          onClick={() => moveTask(t.id, c)}
                          className="text-xs px-2 py-1 bg-slate-100 rounded hover:bg-slate-200"
                        >
                          → {COLUMN_LABELS[c]}
                        </button>
                      ))}
                    </div>
                    <div>
                      {runningLogId[t.id] ? (
                        <button
                          onClick={() => stopTimer(t.id)}
                          className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded"
                        >
                          ⏹ Stop
                        </button>
                      ) : (
                        <button
                          onClick={() => startTimer(t.id)}
                          className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded"
                        >
                          ▶ Start
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
