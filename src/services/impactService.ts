import api from "./api";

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

export interface ImpactResult {
  incoming: Array<{ file_path: string; to_path: string }>;
  outgoing: Array<{ file_path: string; to_path: string }>;
  relatedChunks: Array<{
    file_path: string;
    similarity: number;
    start_line: number;
    end_line: number;
  }>;
}

export async function getImpact(repositoryId: number, q: string, ref?: string) {
  const response = await api.get<ApiEnvelope<ImpactResult>>(`/repositories/${repositoryId}/impact`, {
    params: { q, ref },
  });
  return unwrap(response.data);
}