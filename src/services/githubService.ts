import api from "./api";

export interface GithubRepoOption {
  githubRepoId: number;
  name: string;
  fullName: string;
  url: string;
  defaultBranch: string;
  private: boolean;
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

export async function listGithubRepos(search = "", page = 1) {
  const response = await api.get<ApiEnvelope<{ repos: GithubRepoOption[]; page: number; perPage: number }>>(
    "/github/repos",
    { params: { search, page, per_page: 50 } },
  );
  return unwrap(response.data);
}