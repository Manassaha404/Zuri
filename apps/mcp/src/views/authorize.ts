export interface AuthorizeViewProps {
  clientName: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  state?: string;
  scope?: string;
  error?: string;
  logoUrl?: string;
}

export function renderAuthorizeHtml(props: AuthorizeViewProps): string {
  const {
    clientName,
    clientId,
    redirectUri,
    codeChallenge,
    codeChallengeMethod,
    state = "",
    scope = "mcp:tools mcp:resources mcp:prompts",
    error,
    logoUrl = "/logo.jpeg",
  } = props;

  const googleAuthHref =
    `/auth/google?client_id=${encodeURIComponent(clientId)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&code_challenge=${encodeURIComponent(codeChallenge)}` +
    `&code_challenge_method=${encodeURIComponent(codeChallengeMethod)}` +
    `&state=${encodeURIComponent(state)}` +
    `&scope=${encodeURIComponent(scope)}`;

  const cancelHref = `${escapeHtml(redirectUri)}?error=access_denied&state=${escapeHtml(state)}`;

  const hiddenFields = `
      <input type="hidden" name="client_id" value="${escapeHtml(clientId)}">
      <input type="hidden" name="redirect_uri" value="${escapeHtml(redirectUri)}">
      <input type="hidden" name="code_challenge" value="${escapeHtml(codeChallenge)}">
      <input type="hidden" name="code_challenge_method" value="${escapeHtml(codeChallengeMethod)}">
      <input type="hidden" name="state" value="${escapeHtml(state)}">
      <input type="hidden" name="scope" value="${escapeHtml(scope)}">`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sign in · Zuri</title>
  <link rel="icon" href="/favicon.ico" type="image/x-icon">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    :root,
    [data-theme="light"] {
      color-scheme: light;
      --bg: #ffffff;
      --page: #f8f9fa;
      --surface: #f5f5f5;
      --border: #e5e7eb;
      --ink: #111111;
      --body: #374151;
      --muted: #6b7280;
      --soft: #898989;
      --primary: #111111;
      --primary-hover: #27272a;
      --primary-ink: #ffffff;
      --error: #ef4444;
    }

    .dark,
    [data-theme="dark"] {
      color-scheme: dark;
      --bg: #101010;
      --page: #141414;
      --surface: #18181b;
      --border: #27272a;
      --ink: #ffffff;
      --body: #d4d4d8;
      --muted: #a1a1aa;
      --soft: #71717a;
      --primary: #ffffff;
      --primary-hover: #e4e4e7;
      --primary-ink: #111111;
      --error: #ef4444;
    }

    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      min-height: 100vh;
      min-height: 100dvh;
      background: var(--page);
      color: var(--body);
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 56px 16px 32px;
      -webkit-font-smoothing: antialiased;
    }

    .theme-btn {
      position: fixed;
      top: 14px;
      right: 14px;
      width: 36px;
      height: 36px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 10;
    }

    .theme-btn:hover {
      color: var(--ink);
      background: var(--surface);
    }

    [data-theme="light"] .icon-moon,
    [data-theme="dark"] .icon-sun {
      display: none;
    }

    .card {
      width: 100%;
      max-width: 400px;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 32px 28px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), 0 8px 20px -4px rgba(0, 0, 0, 0.04);
    }

    .header {
      text-align: center;
      margin-bottom: 24px;
    }

    .brand-logo {
      width: 52px;
      height: 52px;
      border-radius: 12px;
      object-fit: cover;
      display: block;
      margin: 0 auto 14px;
      border: 1px solid var(--border);
    }

    h1 {
      font-size: 20px;
      font-weight: 600;
      letter-spacing: -0.02em;
      color: var(--ink);
    }

    .alert-error {
      color: var(--error);
      font-size: 12px;
      background: rgba(239, 68, 68, 0.08);
      border: 1px solid rgba(239, 68, 68, 0.2);
      border-radius: 8px;
      padding: 9px 12px;
      margin-bottom: 16px;
      text-align: center;
      line-height: 1.4;
      overflow-wrap: anywhere;
    }

    form {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 5px;
      min-width: 0;
    }

    label {
      font-size: 13px;
      font-weight: 500;
      color: var(--ink);
    }

    .input-wrap {
      position: relative;
    }

    .input {
      width: 100%;
      min-height: 40px;
      padding: 0 12px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--bg);
      color: var(--ink);
      font-size: 14px;
      font-family: inherit;
      outline: none;
    }

    .input::placeholder {
      color: var(--muted);
      opacity: 0.6;
    }

    .input:hover {
      border-color: var(--muted);
    }

    .input:focus {
      border-color: var(--ink);
      box-shadow: 0 0 0 2px rgba(17, 17, 17, 0.08);
    }

    [data-theme="dark"] .input:focus {
      box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.14);
    }

    .input-pw {
      padding-right: 54px;
    }

    .pw-toggle {
      position: absolute;
      right: 6px;
      top: 50%;
      transform: translateY(-50%);
      border: 0;
      background: transparent;
      color: var(--muted);
      font-size: 12px;
      font-weight: 500;
      font-family: inherit;
      padding: 6px 8px;
      cursor: pointer;
    }

    .pw-toggle:hover {
      color: var(--ink);
    }

    .btn {
      width: 100%;
      min-height: 40px;
      padding: 0 14px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--ink);
      font-size: 14px;
      font-weight: 600;
      font-family: inherit;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      text-decoration: none;
    }

    .btn:hover {
      background: var(--surface);
      border-color: var(--muted);
    }

    .btn-primary {
      background: var(--primary);
      color: var(--primary-ink);
      border-color: var(--primary);
      margin-top: 2px;
    }

    .btn-primary:hover {
      background: var(--primary-hover);
      border-color: var(--primary-hover);
      color: var(--primary-ink);
    }

    .btn-cancel {
      background: transparent;
      color: var(--muted);
    }

    .btn-cancel:hover {
      color: var(--ink);
    }

    .divider {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;
      color: var(--muted);
      margin: 2px 0;
    }

    .divider::before,
    .divider::after {
      content: "";
      flex: 1;
      height: 1px;
      background: var(--border);
    }

    .footer-switch {
      font-size: 13px;
      color: var(--muted);
      text-align: center;
      margin-top: 2px;
    }

    .link-btn {
      border: 0;
      background: transparent;
      color: var(--ink);
      font-size: inherit;
      font-weight: 600;
      font-family: inherit;
      cursor: pointer;
      padding: 2px 0;
    }

    .link-btn:hover {
      text-decoration: underline;
    }

    .legal {
      margin-top: 16px;
      font-size: 11px;
      color: var(--soft);
      text-align: center;
      line-height: 1.5;
      overflow-wrap: anywhere;
    }

    .hidden {
      display: none !important;
    }

    @media (max-width: 480px) {
      body {
        padding: 58px 12px 24px;
        justify-content: flex-start;
      }
      .card {
        padding: 24px 18px;
        border-radius: 10px;
      }
      .row {
        grid-template-columns: 1fr;
        gap: 14px;
      }
      .input,
      .btn {
        min-height: 44px;
        font-size: 16px;
      }
    }
  </style>
</head>
<body>
  <button
    type="button"
    class="theme-btn"
    aria-label="Toggle theme"
    title="Toggle theme"
    onclick="toggleTheme()"
  >
    <svg class="icon-sun" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="4"></circle>
      <path d="M12 2v2M12 20v2m-7.07-15.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>
    </svg>
    <svg class="icon-moon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>
    </svg>
  </button>

  <main class="card">
    <header class="header">
      <img src="${escapeHtml(logoUrl)}" alt="Zuri" class="brand-logo">
      <h1 id="formHeading">Sign in to Zuri</h1>
    </header>

    ${error ? `<div class="alert-error" role="alert">${escapeHtml(error)}</div>` : ""}

    <form id="loginForm" method="POST" action="/oauth/authorize">
      <input type="hidden" name="action" value="login">
      ${hiddenFields}

      <div class="field">
        <label for="login-email">Email or username</label>
        <input
          type="text"
          id="login-email"
          name="emailOrUsername"
          class="input"
          required
          autofocus
          autocomplete="username"
          placeholder="you@email.com"
        >
      </div>

      <div class="field">
        <label for="login-password">Password</label>
        <div class="input-wrap">
          <input
            type="password"
            id="login-password"
            name="password"
            class="input input-pw"
            required
            autocomplete="current-password"
            placeholder="••••••••"
          >
          <button
            type="button"
            class="pw-toggle"
            aria-label="Show password"
            onclick="togglePasswordVisibility('login-password', this)"
          >Show</button>
        </div>
      </div>

      <button type="submit" class="btn btn-primary">Sign in</button>

      <div class="divider">or</div>

      <a href="${googleAuthHref}" class="btn">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/>
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24Z"/>
          <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15Z"/>
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98Z"/>
        </svg>
        Continue with Google
      </a>

      <a href="${cancelHref}" class="btn btn-cancel">Cancel</a>

      <p class="footer-switch">
        Don&apos;t have an account?
        <button type="button" class="link-btn" onclick="switchAuthTab(true)">Create one</button>
      </p>
    </form>

    <form id="registerForm" method="POST" action="/oauth/authorize" class="hidden">
      <input type="hidden" name="action" value="register">
      ${hiddenFields}

      <div class="row">
        <div class="field">
          <label for="reg-firstName">First name</label>
          <input
            type="text"
            id="reg-firstName"
            name="firstName"
            class="input"
            required
            autocomplete="given-name"
            placeholder="Jane"
          >
        </div>
        <div class="field">
          <label for="reg-lastName">Last name</label>
          <input
            type="text"
            id="reg-lastName"
            name="lastName"
            class="input"
            required
            autocomplete="family-name"
            placeholder="Doe"
          >
        </div>
      </div>

      <div class="field">
        <label for="reg-username">Username</label>
        <input
          type="text"
          id="reg-username"
          name="username"
          class="input"
          required
          autocomplete="username"
          placeholder="jane_doe"
        >
      </div>

      <div class="field">
        <label for="reg-email">Email</label>
        <input
          type="email"
          id="reg-email"
          name="email"
          class="input"
          required
          autocomplete="email"
          placeholder="you@email.com"
        >
      </div>

      <div class="field">
        <label for="reg-password">Password</label>
        <div class="input-wrap">
          <input
            type="password"
            id="reg-password"
            name="password"
            class="input input-pw"
            minlength="6"
            required
            autocomplete="new-password"
            placeholder="••••••••"
          >
          <button
            type="button"
            class="pw-toggle"
            aria-label="Show password"
            onclick="togglePasswordVisibility('reg-password', this)"
          >Show</button>
        </div>
      </div>

      <button type="submit" class="btn btn-primary">Create account</button>

      <div class="divider">or</div>

      <a href="${googleAuthHref}" class="btn">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/>
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24Z"/>
          <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15Z"/>
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98Z"/>
        </svg>
        Continue with Google
      </a>

      <p class="footer-switch">
        Already have an account?
        <button type="button" class="link-btn" onclick="switchAuthTab(false)">Sign in</button>
      </p>
    </form>

    <p class="legal">
      Connecting ${escapeHtml(clientName)} to your Zuri account.
    </p>
  </main>

  <script>
    function getStoredTheme() {
      try {
        const saved = localStorage.getItem("zuri-theme");
        if (saved === "light" || saved === "dark") return saved;
        return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      } catch (e) {
        return "light";
      }
    }

    function applyTheme(theme) {
      const isDark = theme === "dark";
      document.documentElement.classList.toggle("dark", isDark);
      document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
      try {
        localStorage.setItem("zuri-theme", theme);
      } catch (e) {}
    }

    function toggleTheme() {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      applyTheme(current === "dark" ? "light" : "dark");
    }

    applyTheme(getStoredTheme());

    function switchAuthTab(isRegister) {
      document.getElementById("loginForm").classList.toggle("hidden", isRegister);
      document.getElementById("registerForm").classList.toggle("hidden", !isRegister);

      const heading = document.getElementById("formHeading");
      if (heading) {
        heading.textContent = isRegister ? "Create your Zuri account" : "Sign in to Zuri";
      }

      const targetId = isRegister ? "reg-firstName" : "login-email";
      const el = document.getElementById(targetId);
      if (el) el.focus();
    }

    function togglePasswordVisibility(inputId, btn) {
      const input = document.getElementById(inputId);
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    }
  </script>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
