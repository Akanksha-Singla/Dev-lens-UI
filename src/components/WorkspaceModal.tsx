import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, X } from "lucide-react";
import { createWorkspace } from "../services/workspaceService";
import { getRepositories } from "../services/repositoryService";

interface Props {
  onClose: () => void;
}

function WorkspaceModal({ onClose }: Props) {
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const queryClient = useQueryClient();
  const reposQuery = useQuery({ queryKey: ["repositories"], queryFn: getRepositories });

  const mutation = useMutation({
    mutationFn: () => createWorkspace(name.trim(), [...selected]),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      onClose();
    },
  });

  function toggleRepo(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < 5) next.add(id);
      return next;
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || selected.size === 0) return;
    await mutation.mutateAsync().catch(() => undefined);
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !mutation.isPending && onClose()}>
      <section className="modal-panel modal-panel-wide" role="dialog" aria-modal="true">
        <div className="modal-heading">
          <div>
            <span className="eyebrow">NEW WORKSPACE</span>
            <h2>Create workspace</h2>
            <p>Group up to 5 repositories for cross-repo Q&amp;A.</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button>
        </div>
        <form className="modal-form" onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="ws-name">Name</label>
          <input id="ws-name" className="text-input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
          <div className="repo-picker-list">
            {reposQuery.data?.map((repo) => (
              <button
                key={repo.id}
                type="button"
                className={`repo-picker-row${selected.has(repo.id) ? " is-selected" : ""}`}
                onClick={() => toggleRepo(repo.id)}
              >
                <span className="repo-picker-radio" aria-hidden="true" />
                <span className="repo-picker-main">
                  <strong>{repo.full_name}</strong>
                  <small>{repo.status} · {repo.default_branch}</small>
                </span>
              </button>
            ))}
          </div>
          <div className="modal-actions">
            <button type="button" className="button button-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="button button-primary" disabled={mutation.isPending || !name.trim() || selected.size === 0}>
              {mutation.isPending ? <><LoaderCircle size={16} className="spin" /> Creating…</> : "Create workspace"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default WorkspaceModal;