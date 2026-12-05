import { Code2 } from "lucide-react";
import { FaGithub } from "react-icons/fa";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getGitHubLoginUrl } from "../services/authService";

function Login() {
  const { isAuthenticated, isLoading } = useAuth();
  const [params] = useSearchParams();
  const authFailed = params.get("error") === "auth_failed";

  if (!isLoading && isAuthenticated) {
    return <Navigate replace to="/dashboard" />;
  }

  return (
    <div className="login-shell">
      <header className="login-topbar">
        <Link className="brand-lockup" to="/">
          <span className="brand-mark"><Code2 size={19} strokeWidth={2.4} /></span>
          <span className="brand-name">devlens<span className="brand-period">.</span></span>
        </Link>
        <span className="brand-caption">CODE INTELLIGENCE</span>
      </header>

      <main className="login-grid">
        <section className="login-hero">
          <span className="eyebrow">DEVLENS</span>
          <h1>Your code, in focus.</h1>
          <p>Index GitHub repositories, search with embeddings, and ask natural-language questions with file and line citations.</p>
          <ul className="login-points">
            <li>Connect repos from your GitHub account</li>
            <li>Async indexing with live progress</li>
            <li>Grounded answers with source references</li>
          </ul>
        </section>

        <section className="login-card">
          <span className="eyebrow">SECURE ACCESS</span>
          <h2>Sign in to continue</h2>
          <p className="login-card-copy">Authorize DevLens to read repositories you can access. We store an encrypted token and never show it in the browser.</p>
          {authFailed && (
            <div className="inline-alert" role="alert">
              GitHub sign-in did not complete. Try again.
            </div>
          )}
          <a className="button button-primary login-github-button" href={getGitHubLoginUrl()}>
            <FaGithub size={18} />
            Sign in with GitHub
          </a>
          <p className="login-scope-note">Scopes: read:user, repo</p>
        </section>
      </main>
    </div>
  );
}

export default Login;