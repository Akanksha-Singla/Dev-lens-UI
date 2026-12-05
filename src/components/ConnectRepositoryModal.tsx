import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AlertCircle, GitBranch, LoaderCircle, Lock, X } from "lucide-react";
import { connectRepository } from "../services/repositoryService";
import { listGithubRepos } from "../services/githubService";
import { getGitHubLoginUrl } from "../services/authService";

interface Props {
  onClose: () => void;
}

function ConnectRepositoryModal({ onClose }: Props) {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const reposQuery = useQuery({
    queryKey: ["github", "repos", search],
    queryFn: () => listGithubRepos(search),
  });

  const repos = reposQuery.data?.repos ?? [];

  const selectedRepo = useMemo(
    () => repos.find((repo) => repo.githubRepoId === selectedId) ?? null,
    [repos, selectedId],
  );

  const mutation = useMutation({
    mutationFn: connectRepository,
    onSuccess: async (repository) => {
      await queryClient.invalidateQueries({ queryKey: ["repositories"] });
      onClose();
      navigate(`/repositories/${repository.id}`);
    },
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId) return;
    await mutation.mutateAsync(selectedId).catch(() => undefined);
  }

  const errorMessage = mutation.error?.message;
  const needsReauth = reposQuery.error?.message?.toLowerCase().includes("authentication");

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !mutation.isPending && onClose()}>
      <section className="modal-panel modal-panel-wide" role="dialog" aria-modal="true" aria-labelledby="connect-title">
        <div className="modal-heading">
          <div>
            <span className="eyebrow">NEW CONNECTION</span>
            <h2 id="connect-title">Connect a repository</h2>
            <p>Choose a repository from your GitHub account.</p>
          </div>
          <button className="icon-button" type="button" aria-label="Close dialog" onClick={onClose} disabled={mutation.isPending}><X size={19} /></button>
        </div>
        <form className="modal-form" onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="repo-search">Search repositories</label>
          <div className="input-with-icon">
            <GitBranch size={17} />
            <input
              id="repo-search"
              type="search"
              placeholder="Filter by name…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="repo-picker-list" role="listbox" aria-label="GitHub repositories">
            {reposQuery.isLoading && (
              <div className="repo-picker-empty"><LoaderCircle size={18} className="spin" /> Loading repositories…</div>
            )}
            {reposQuery.isError && (
              <div className="inline-alert" role="alert">
                <AlertCircle size={17} />
                <span>{needsReauth ? "Session expired." : reposQuery.error.message}</span>
                {needsReauth && (
                  <a className="text-button" href={getGitHubLoginUrl()}>Sign in again</a>
                )}
              </div>
            )}
            {!reposQuery.isLoading && !reposQuery.isError && repos.length === 0 && (
              <div className="repo-picker-empty">No repositories match your search.</div>
            )}
            {repos.map((repo) => {
              const checked = selectedId === repo.githubRepoId;
              return (
                <button
                  key={repo.githubRepoId}
                  type="button"
                  role="option"
                  aria-selected={checked}
                  className={`repo-picker-row${checked ? " is-selected" : ""}`}
                  onClick={() => setSelectedId(repo.githubRepoId)}
                >
                  <span className="repo-picker-radio" aria-hidden="true" />
                  <span className="repo-picker-main">
                    <strong>{repo.fullName}</strong>
                    <small>{repo.defaultBranch} branch</small>
                  </span>
                  <span className={`repo-vis-badge${repo.private ? " private" : ""}`}>
                    {repo.private ? <><Lock size={12} /> Private</> : "Public"}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedRepo && (
            <p className="muted-copy">Selected: <strong>{selectedRepo.fullName}</strong></p>
          )}

          {errorMessage && <div className="inline-alert" role="alert"><AlertCircle size={17} /><span>{errorMessage}</span></div>}

          <div className="modal-actions">
            <button className="button button-secondary" type="button" onClick={onClose} disabled={mutation.isPending}>Cancel</button>
            <button className="button button-primary" type="submit" disabled={!selectedId || mutation.isPending}>
              {mutation.isPending ? <><LoaderCircle size={16} className="spin" /> Connecting…</> : <>Connect repository <span aria-hidden="true">↗</span></>}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default ConnectRepositoryModal;