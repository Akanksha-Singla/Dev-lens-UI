import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import { ArrowDown, ArrowUp, Code2, FileCode2, LoaderCircle, MessageSquareText, Plus, Sparkles } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import StatusBadge from "../components/StatusBadge";
import {
  askCodebase,
  getOnboardingPrompts,
  getRepositories,
  type CodeAnswer,
  type CodeSource,
  type Repository,
} from "../services/repositoryService";
import { listWorkspaces } from "../services/workspaceService";

interface Message {
  id: number;
  role: "user" | "assistant";
  text?: string;
  answer?: CodeAnswer;
}

function SourceReference({ source, repository }: { source: CodeSource; repository?: Repository }) {
  const path = source.file_path || `file-${source.repository_file_id}`;
  const baseUrl = source.repository_url || repository?.url || "";
  const branch = source.default_branch || repository?.default_branch || "main";
  const label = source.repository_label ? `${source.repository_label} · ` : "";
  const target = baseUrl
    ? `${baseUrl.replace(/\/$/, "")}/blob/${encodeURIComponent(branch)}/${path.split("/").map(encodeURIComponent).join("/")}#L${source.start_line}-L${source.end_line}`
    : "#";

  return (
    <a className="source-reference" href={target} target="_blank" rel="noreferrer">
      <span className="source-file-icon"><FileCode2 size={15} /></span>
      <span className="source-ref-main"><strong>{label}{path}</strong><small>Lines {source.start_line}–{source.end_line}</small></span>
      <span className="source-score">{Math.round(source.similarity * 100)}%</span>
    </a>
  );
}

function AssistantAnswer({ answer, repository }: { answer: CodeAnswer; repository?: Repository }) {
  return (
    <div className="answer-content">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]} components={{
        a: ({ children, ...props }) => <a {...props} target="_blank" rel="noreferrer">{children}</a>,
        pre: ({ children }) => <pre className="code-block">{children}</pre>,
      }}>{answer.answer}</ReactMarkdown>
      {answer.sources?.length > 0 && (
        <div className="source-list"><div className="source-list-heading"><span>REFERENCES</span><span>{answer.sources.length} {answer.sources.length === 1 ? "source" : "sources"}</span></div>{answer.sources.map((source, index) => <SourceReference key={`${source.repository_file_id}-${source.start_line}-${index}`} source={source} repository={repository} />)}</div>
      )}
      {!answer.sources?.length && <p className="source-empty">No matching code references were returned.</p>}
    </div>
  );
}

function CodebaseAsk() {
  const [searchParams] = useSearchParams();
  const [contextMode, setContextMode] = useState<"repo" | "workspace">("repo");
  const [selectedId, setSelectedId] = useState(searchParams.get("repositoryId") ?? "");
  const [workspaceId, setWorkspaceId] = useState("");
  const [refName, setRefName] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const repositoryQuery = useQuery({ queryKey: ["repositories"], queryFn: () => getRepositories() });
  const workspacesQuery = useQuery({ queryKey: ["workspaces"], queryFn: listWorkspaces });
  const repositories = repositoryQuery.data ?? [];
  const repository = repositories.find((item) => String(item.id) === selectedId) ?? repositories.find((item) => item.status === "indexed") ?? repositories[0];

  const onboardingQuery = useQuery({
    queryKey: ["onboarding", repository?.id],
    queryFn: () => getOnboardingPrompts(repository!.id),
    enabled: contextMode === "repo" && !!repository?.id,
  });

  const mutation = useMutation({
    mutationFn: ({ prompt }: { prompt: string }) => {
      if (contextMode === "workspace" && workspaceId) {
        return askCodebase(prompt, { workspaceId: Number(workspaceId) });
      }
      if (!repository) throw new Error("No repository selected");
      return askCodebase(prompt, {
        repositoryId: repository.id,
        ref: refName.trim() || repository.default_branch,
      });
    },
  });

  useEffect(() => {
    if (repository && !refName) setRefName(repository.default_branch);
  }, [repository, refName]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, mutation.isPending]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt || mutation.isPending) return;
    if (contextMode === "repo" && !repository) return;
    if (contextMode === "workspace" && !workspaceId) return;

    const userMessage: Message = { id: Date.now(), role: "user", text: prompt };
    setMessages((current) => [...current, userMessage]);
    setQuestion("");
    mutation.reset();
    try {
      const answer = await mutation.mutateAsync({ prompt });
      setMessages((current) => [...current, { id: Date.now() + 1, role: "assistant", answer }]);
    } catch {
      setQuestion(prompt);
    }
  }

  function startSuggestedQuestion(prompt: string) {
    setQuestion(prompt);
  }

  if (repositoryQuery.isLoading) {
    return <div className="page-stack"><div className="skeleton skeleton-line wide" /><div className="skeleton chat-skeleton" /></div>;
  }

  return (
    <div className="ask-page">
      <div className="ask-header">
        <div><span className="eyebrow">CODEBASE Q&amp;A</span><h1>Ask the code.</h1><p>Get grounded answers with direct references to your source.</p></div>
        <div className="ask-context-controls">
          <div className="context-mode-toggle" role="radiogroup" aria-label="Context mode">
            <button type="button" className={contextMode === "repo" ? "is-active" : ""} onClick={() => { setContextMode("repo"); setMessages([]); }}>Single repo</button>
            <button type="button" className={contextMode === "workspace" ? "is-active" : ""} onClick={() => { setContextMode("workspace"); setMessages([]); }}>Workspace</button>
          </div>
          {contextMode === "repo" ? (
            <>
              <label className="repo-select-label"><span>REPOSITORY</span><select value={repository ? String(repository.id) : ""} onChange={(e) => { setSelectedId(e.target.value); setMessages([]); }} disabled={!repositories.length}>{repositories.map((item) => <option value={item.id} key={item.id}>{item.full_name}</option>)}</select></label>
              <label className="repo-select-label"><span>REF</span><input className="text-input" value={refName} onChange={(e) => setRefName(e.target.value)} placeholder="main" /></label>
            </>
          ) : (
            <label className="repo-select-label"><span>WORKSPACE</span><select value={workspaceId} onChange={(e) => { setWorkspaceId(e.target.value); setMessages([]); }}><option value="">Select workspace</option>{workspacesQuery.data?.map((ws) => <option key={ws.id} value={ws.id}>{ws.name}</option>)}</select></label>
          )}
        </div>
      </div>

      {repositoryQuery.isError && <div className="page-alert" role="alert">{repositoryQuery.error.message}</div>}
      {!repositories.length ? (
        <div className="empty-state chat-empty"><span className="empty-icon"><MessageSquareText size={21} /></span><h2>Connect a codebase to begin.</h2><Link className="button button-primary" to="/repositories"><Plus size={16} /> Browse repositories</Link></div>
      ) : (
        <section className="chat-shell" aria-label="Codebase conversation">
          {contextMode === "repo" && repository && (
            <div className={`chat-context${repository.status !== "indexed" ? " chat-context-warn" : ""}`}><span className="context-icon"><Code2 size={17} /></span><span><strong>{repository.full_name}</strong><small>ref {refName || repository.default_branch} · {repository.indexed_commit_sha?.slice(0, 7) ?? "—"}</small></span><StatusBadge status={repository.status} /></div>
          )}
          <div className="conversation-scroll">
            {!messages.length ? (
              <div className="chat-welcome"><span className="welcome-spark"><Sparkles size={21} /></span><span className="eyebrow">START HERE</span><h2>What are you trying to understand?</h2><div className="suggestion-list">
                {(onboardingQuery.data ?? []).slice(0, 6).map((p) => (
                  <button key={p.id} type="button" onClick={() => startSuggestedQuestion(p.question)}>{p.title} <ArrowUp size={14} /></button>
                ))}
              </div></div>
            ) : (
              <div className="message-list">
                {messages.map((message) => (
                  <article className={`chat-message message-${message.role}`} key={message.id}>
                    <span className={`message-avatar ${message.role === "assistant" ? "ai-avatar" : "user-avatar"}`}>{message.role === "assistant" ? <Sparkles size={15} /> : "N"}</span>
                    <div className="message-body"><span className="message-author">{message.role === "assistant" ? "DevLens AI" : "You"}</span>{message.role === "user" ? <p>{message.text}</p> : message.answer ? <AssistantAnswer answer={message.answer} repository={contextMode === "repo" ? repository : undefined} /> : null}</div>
                  </article>
                ))}
                {mutation.isPending && <article className="chat-message message-assistant"><span className="message-avatar ai-avatar"><Sparkles size={15} /></span><div className="message-body"><div className="thinking-state"><LoaderCircle size={16} className="spin" /> Searching indexed code…</div></div></article>}
                {mutation.isError && <div className="chat-error" role="alert"><span>{mutation.error.message}</span></div>}
                <div ref={bottomRef} />
              </div>
            )}
          </div>
          <form className="chat-composer" onSubmit={handleSubmit}>
            <textarea value={question} onChange={(event) => setQuestion(event.target.value)} rows={1} maxLength={2000} placeholder="Ask a question…" disabled={mutation.isPending} />
            <div className="composer-bottom"><span>Grounded in indexed code.</span><button className="send-button" type="submit" disabled={!question.trim() || mutation.isPending}><ArrowUp size={18} /></button></div>
          </form>
        </section>
      )}
      <div className="ask-footnote"><ArrowDown size={13} /> Citations link to GitHub when available.</div>
    </div>
  );
}

export default CodebaseAsk;