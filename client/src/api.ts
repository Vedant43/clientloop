import axios from "axios";

export const api = axios.create({ baseURL: "/api" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export interface Project {
  id: string;
  clientName: string;
  clientEmail: string | null;
  magicLinkToken: string;
  status: "active" | "paused" | "completed";
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  status: "todo" | "doing" | "done";
  estimatedHours: string | null;
}

export interface TimeLog {
  id: string;
  taskId: string;
  startTime: string;
  endTime: string | null;
  durationMinutes: number | null;
}
