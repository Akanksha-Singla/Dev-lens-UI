import api from "./api";
import type { Repository } from "./repositoryService";

interface ApiEnvelope<T> {
  ResultCode: number;
  ReturnMessage: string;
  Responsedata: T;
}

function unwrap<T>(envelope: ApiEnvelope<T>): T {
  if (envelope.ResultCode >= 400) {
    throw new Error(envelope.ReturnMessage || "The request could not be completed.");
  }
  return envelope.Responsedata;
}

export interface WorkspaceSummary {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
  repository_count: number;
}

export interface WorkspaceDetail extends WorkspaceSummary {
  repositories: Repository[];
}

export async function listWorkspaces() {
  const response = await api.get<ApiEnvelope<WorkspaceSummary[]>>("/workspaces");
  return unwrap(response.data);
}

export async function getWorkspace(id: number) {
  const response = await api.get<ApiEnvelope<WorkspaceDetail>>(`/workspaces/${id}`);
  return unwrap(response.data);
}

export async function createWorkspace(name: string, repositoryIds: number[]) {
  const response = await api.post<ApiEnvelope<WorkspaceDetail>>("/workspaces", {
    name,
    repositoryIds,
  });
  return unwrap(response.data);
}

export async function updateWorkspace(id: number, name: string, repositoryIds: number[]) {
  const response = await api.patch<ApiEnvelope<WorkspaceDetail>>(`/workspaces/${id}`, {
    name,
    repositoryIds,
  });
  return unwrap(response.data);
}

export async function deleteWorkspace(id: number) {
  const response = await api.delete<ApiEnvelope<null>>(`/workspaces/${id}`);
  unwrap(response.data);
}