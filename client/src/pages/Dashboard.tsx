import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, Project } from "../api";

export default function Dashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const navigate = useNavigate();

  async function load() {
    const { data } = await api.get<Project[]>("/projects");
    setProjects(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function createProject(e: React.FormEvent) {
    e.preventDefault();
    await api.post("/projects", { clientName, clientEmail: clientEmail || undefined });
    setClientName("");
    setClientEmail("");
    load();
  }

  function logout() {
    localStorage.removeItem("token");
    navigate("/login");
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-semibold">Projects</h1>
          <button onClick={logout} className="text-sm text-slate-500 underline">
            Log out
          </button>
        </div>

        <form onSubmit={createProject} className="bg-white p-4 rounded-xl shadow-sm flex gap-2">
          <input
            className="flex-1 border rounded px-3 py-2 text-sm"
            placeholder="Client name"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            required
          />
          <input
            className="flex-1 border rounded px-3 py-2 text-sm"
            placeholder="Client email (optional)"
            value={clientEmail}
            onChange={(e) => setClientEmail(e.target.value)}
          />
          <button className="bg-slate-900 text-white rounded px-4 py-2 text-sm font-medium">
            Add
          </button>
        </form>

        <div className="space-y-2">
          {projects.map((p) => (
            <div
              key={p.id}
              onClick={() => navigate(`/projects/${p.id}`)}
              className="bg-white p-4 rounded-xl shadow-sm cursor-pointer hover:shadow-md transition flex justify-between items-center"
            >
              <div>
                <p className="font-medium">{p.clientName}</p>
                <p className="text-xs text-slate-500">{p.clientEmail}</p>
              </div>
              <span className="text-xs px-2 py-1 rounded-full bg-slate-100">{p.status}</span>
            </div>
          ))}
          {projects.length === 0 && (
            <p className="text-sm text-slate-400">No projects yet — add one above.</p>
          )}
        </div>
      </div>
    </div>
  );
}
