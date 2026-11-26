// Anmeldung mit dem Microsoft-Schulkonto (OAuth 2.0 Authorization Code + PKCE, ohne Zusatzbibliothek).
window.Auth = (() => {
  const C = window.LESETEST_CONFIG;
  const SESSION_KEY = "lesetest.session";
  const PKCE_KEY = "lesetest.pkce";
  const SCOPES = "openid profile Files.ReadWrite.All";
  const base = `https://login.microsoftonline.com/${C.tenantId}/oauth2/v2.0`;
  const redirectUri = () => location.origin + location.pathname;

  const b64url = (bytes) =>
    btoa(String.fromCharCode(...new Uint8Array(bytes)))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  const randomString = (n) => b64url(crypto.getRandomValues(new Uint8Array(n)));

  function decodeJwt(token) {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), "="));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  async function login() {
    const verifier = randomString(48);
    const state = randomString(16);
    sessionStorage.setItem(PKCE_KEY, JSON.stringify({ verifier, state }));
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    const params = new URLSearchParams({
      client_id: C.clientId,
      response_type: "code",
      response_mode: "query",
      redirect_uri: redirectUri(),
      scope: SCOPES,
      state,
      code_challenge: b64url(digest),
      code_challenge_method: "S256",
      prompt: "select_account",
    });
    location.assign(`${base}/authorize?${params}`);
  }

  // Nach der Rückkehr von Microsoft: Code gegen Token tauschen.
  async function handleRedirect() {
    const q = new URLSearchParams(location.search);
    if (!q.has("code") && !q.has("error")) return;
    history.replaceState(null, "", redirectUri());
    if (q.has("error")) throw new Error(q.get("error_description") || q.get("error"));

    const saved = JSON.parse(sessionStorage.getItem(PKCE_KEY) || "null");
    sessionStorage.removeItem(PKCE_KEY);
    if (!saved || saved.state !== q.get("state")) throw new Error("Anmeldung ungültig (state).");

    const res = await fetch(`${base}/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: C.clientId,
        grant_type: "authorization_code",
        code: q.get("code"),
        redirect_uri: redirectUri(),
        code_verifier: saved.verifier,
        scope: SCOPES,
      }),
    });
    const t = await res.json();
    if (!res.ok) throw new Error(t.error_description || t.error || "Token-Fehler");
    const claims = decodeJwt(t.id_token);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({
      accessToken: t.access_token,
      expiresAt: Date.now() + (t.expires_in - 60) * 1000,
      name: claims.name || claims.preferred_username,
      username: claims.preferred_username,
    }));
  }

  function session() {
    const s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    return s && s.expiresAt > Date.now() ? s : null;
  }

  const clear = () => sessionStorage.removeItem(SESSION_KEY);

  return { enabled: Boolean(C.clientId), login, handleRedirect, session, clear };
})();
