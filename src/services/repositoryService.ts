import api from "./api";

export interface Repository {
  id: number;
  user_id: number;
  github_repo_id: number;
  name: string;
  full_name: string;
  url: string;
  default_branch: string;
  is_private: boolean;
  status: "pending" | "indexing" | "indexed" | "failed" | string;
  last_indexed_at: string | null;
  created_at: string;
  updated_at: string;
  indexed_commit_sha?: string | null;
  sync_enabled?: boolean;
  last_sync_check_at?: string | null;
  index_stale?: boolean;
}

export interface SyncStatus {
  indexedCommitSha: string | null;
  remoteHeadSha: string | null;
  indexStale: boolean;
  syncEnabled: boolean;
  lastSyncCheckAt: string | null;
}

export interface RepositoryRef {
  id: number;
  repository_id: number;
  ref_name: string;
  commit_sha: string | null;
  status: string;
  last_indexed_at: string | null;
}

export interface OnboardingPrompt {
  id: number;
  title: string;
  question: string;
  category: string;
  sort_order: number;
}

export interface IndexingJob {
  job_id: string;
  status: string;
  files_processed: number;
  total_files: number;
  error: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

export interface CodeSource {
  repository_file_id: number;
  file_path: string;
  start_line: number;
  end_line: number;
  similarity: number;
  content: string;
  repository_label?: string;
  repository_url?: string;
  default_branch?: string;
}

export interface CodeAnswer {
  answer: string;
  sources: CodeSource[];
}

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

export async function getRepositories() {
  const response = await api.get<ApiEnvelope<Repository[]>>("/repositories/getRepositories");
  return unwrap(response.data);
}

export async function getRepositoryById(repositoryId: number) {
  const response = await api.get<ApiEnvelope<Repository>>(`/repositories/getRepositoryById/${repositoryId}`);
  return unwrap(response.data);
}

export async function connectRepository(githubRepoId: number) {
  const response = await api.post<ApiEnvelope<Repository>>("/repositories/connect", { githubRepoId });
  return unwrap(response.data);
}

export async function startIndexing(repositoryId: number) {
  const response = await api.post<ApiEnvelope<{ repositoryId: number; jobId: string; status: string }>>(
    `/repositories/indexRepository/${repositoryId}`,
    {},
  );
  return unwrap(response.data);
}

export async function getIndexingStatus(repositoryId: number) {
  const response = await api.get<ApiEnvelope<IndexingJob>>(
    `/repositories/indexRepository/${repositoryId}/status`,
  );
  return unwrap(response.data);
}

export async function deleteRepository(repositoryId: number) {
  const response = await api.delete<ApiEnvelope<{ repositoryId: number }>>(
    `/repositories/deleteUserRepository/${repositoryId}`,
  );
  return unwrap(response.data);
}

export async function getSyncStatus(repositoryId: number) {
  const response = await api.get<ApiEnvelope<SyncStatus>>(`/repositories/${repositoryId}/sync-status`);
  return unwrap(response.data);
}

export async function patchSyncEnabled(repositoryId: number, syncEnabled: boolean) {
  const response = await api.patch<ApiEnvelope<{ repositoryId: number; syncEnabled: boolean }>>(
    `/repositories/${repositoryId}/sync`,
    { syncEnabled },
  );
  return unwrap(response.data);
}

export async function triggerSyncNow(repositoryId: number) {
  const response = await api.post<ApiEnvelope<unknown>>(`/repositories/${repositoryId}/sync-now`, {});
  return unwrap(response.data);
}

export async function getRepositoryRefs(repositoryId: number) {
  const response = await api.get<ApiEnvelope<RepositoryRef[]>>(`/repositories/${repositoryId}/refs`);
  return unwrap(response.data);
}

export async function indexRepositoryRef(repositoryId: number, ref: string) {
  const response = await api.post<ApiEnvelope<{ repositoryId: number; ref: string; jobId: string }>>(
    `/repositories/${repositoryId}/index-ref`,
    { ref },
  );
  return unwrap(response.data);
}

export async function getOnboardingPrompts(repositoryId: number) {
  const response = await api.get<ApiEnvelope<{ prompts: OnboardingPrompt[] }>>(
    `/repositories/${repositoryId}/onboarding`,
  );
  return unwrap(response.data).prompts;
}

export async function askCodebase(
  question: string,
  options: { repositoryId?: number; workspaceId?: number; ref?: string },
) {
  const response = await api.post<CodeAnswer>("/llm/ask", { question, ...options });
  return response.data;
}