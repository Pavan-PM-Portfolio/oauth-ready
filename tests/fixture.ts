import type { Fetcher } from "../lib/crawl.ts";
const html = (t: string, b: string) => `<!doctype html><html><head><title>${t}</title></head><body><nav><a href="/login">Log in</a></nav><main>${b}</main></body></html>`;
export const SITE: Record<string, [string, string]> = {
  "https://acme.com/": ["text/html", html("Acme", `<h1>Acme</h1><p>${"Acme helps teams ship invoices quickly. ".repeat(8)}</p><a href="https://developers.acme.com/docs/oauth">OAuth</a>`)],
  "https://developers.acme.com/llms.txt": ["text/plain", "# Acme docs\n- [OAuth guide](https://developers.acme.com/docs/oauth): connect accounts\n- [App review](https://developers.acme.com/docs/app-review): verification\n- [Pricing](https://acme.com/pricing)"],
  "https://developers.acme.com/docs/oauth": ["text/html", html("OAuth", `<h1>OAuth</h1><p>Create a new OAuth app in the developer portal to get a client ID.</p><p>Every redirect URI must match exactly &amp; use HTTPS in production.</p><p>Only request the scopes your app needs to work.</p><p>Access tokens expires after one hour, so store the refresh token safely.</p><pre>https://auth.acme.com/oauth/authorize?client_id=1 https://auth.acme.com/oauth/token</pre><p>Until then, your app can be installed in up to 25 customer accounts.</p>`)],
  "https://developers.acme.com/docs/app-review": ["text/html", html("App review", `<p>Your app must be reviewed by our team before any customer can install it.</p><ul><li>Reviews usually take 5\u201310 business days after submission.</li><li>You must include a demo video and a privacy policy with your submission.</li></ul><script>var x="Approval takes 90 days to review";</script>`)],
};
export const fetcher: Fetcher = async (u) => {
  const k = u.split(/[?#]/)[0];
  const e = SITE[k];
  return e ? { status: 200, type: e[0], body: e[1], url: k } : { status: 404, type: "text/html", body: "", url: k };
};
