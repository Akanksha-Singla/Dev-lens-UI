import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, LoaderCircle, Search } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { getImpact } from "../services/impactService";
import { getRepositoryById } from "../services/repositoryService";

function ImpactPage() {
  const { id = "" } = useParams();
  const repositoryId = Number(id);
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");

  const repositoryQuery = useQuery({
    queryKey: ["repository", repositoryId],
    queryFn: () => getRepositoryById(repositoryId),
    enabled: Number.isInteger(repositoryId) && repositoryId > 0,
  });

  const impactQuery = useQuery({
    queryKey: ["impact", repositoryId, submitted],
    queryFn: () => getImpact(repositoryId, submitted, repositoryQuery.data?.default_branch),
    enabled: !!submitted && !!repositoryQuery.data,
  });

  const repository = repositoryQuery.data;

  return (
    <div className="page-stack">
      <Link className="back-link" to={`/repositories/${repositoryId}`}><ArrowLeft size={15} /> Repository</Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">IMPACT MAP</span>
          <h1>{repository?.full_name ?? "Repository"}</h1>
          <p>See import relationships and related indexed code.</p>
        </div>
      </div>

      <form
        className="impact-search"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(query.trim());
        }}
      >
        <Search size={17} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Symbol or file path…"
          aria-label="Search symbol or path"
        />
        <button className="button button-primary" type="submit" disabled={!query.trim()}>
          Analyze
        </button>
      </form>

      {impactQuery.isLoading && (
        <div className="route-loading"><LoaderCircle className="spin" size={18} /> Analyzing…</div>
      )}

      {impactQuery.data && (
        <div className="detail-columns">
          <section className="detail-panel">
            <h2>Incoming (uses this)</h2>
            <ul className="impact-list">
              {impactQuery.data.incoming.map((row, i) => (
                <li key={`in-${i}`}><strong>{row.file_path}</strong> → {row.to_path}</li>
              ))}
              {!impactQuery.data.incoming.length && <li className="muted-copy">No import edges found.</li>}
            </ul>
          </section>
          <section className="detail-panel">
            <h2>Outgoing (imports)</h2>
            <ul className="impact-list">
              {impactQuery.data.outgoing.map((row, i) => (
                <li key={`out-${i}`}><strong>{row.file_path}</strong> → {row.to_path}</li>
              ))}
              {!impactQuery.data.outgoing.length && <li className="muted-copy">No import edges found.</li>}
            </ul>
          </section>
        </div>
      )}

      {impactQuery.data?.relatedChunks?.length ? (
        <section className="detail-panel">
          <h2>Related (semantic)</h2>
          <ul className="impact-list">
            {impactQuery.data.relatedChunks.map((chunk, i) => (
              <li key={i}>
                <strong>{chunk.file_path}</strong>
                <small> L{chunk.start_line}–{chunk.end_line} · {Math.round(chunk.similarity * 100)}%</small>
              </li>
            ))}
          </ul>
          <Link className="text-link" to={`/ask?repositoryId=${repositoryId}`}>Ask about this in Q&amp;A ↗</Link>
        </section>
      ) : null}
    </div>
  );
}

export default ImpactPage;