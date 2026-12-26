/** Made-up providers written by an independent reviewer to break the investigator. */
const pg=(t:string,b:string,links="")=>["text/html",`<!doctype html><html><head><title>${t}</title></head><body><nav>${links}</nav><div class="sidebar"><ul><li>Getting started</li><li>Submit your app for review</li></ul></div><main>${b}</main></body></html>`] as [string,string];
const L=(...u:string[])=>u.map(x=>`<a href="${x}">${x.split("/").pop()}</a>`).join("");
const fill="<p>"+"We help modern teams do their best work together every day. ".repeat(6)+"</p>";
type S=Record<string,[string,string]>;
export const sites:Record<string,{q:string,s:S}>={
 // 1 self-serve, no review; review sentences concern unrelated things
 selfserve:{q:"Tasklane",s:{
  "https://tasklane.com/":pg("Tasklane",fill,L("https://developers.tasklane.com/oauth")),
  "https://developers.tasklane.com/oauth":pg("OAuth 2.0 authentication",`<h1>OAuth 2.0</h1><p>Tasklane supports OAuth 2.0, and we recommend it if you're building an application for other people to use.</p><p>Create a new OAuth2 application from your workspace settings under API.</p><p>Redirect your user to https://tasklane.com/oauth/authorize when they want to connect.</p><p>Redirect URIs must match exactly the ones registered on the application.</p><p>Exchange the code by posting to https://api.tasklane.com/oauth/token within ten minutes.</p><p>Access tokens are valid for 24 hours and refresh tokens are rotated on each use.</p><p>Before you go live, verify the state parameter in your app matches the value you sent.</p><p>Workspace admins must approve third-party applications if app approvals are turned on.</p><p>If you want to appear in our integration directory, submit your integration to the integration directory form.</p>`)}},
 // 2 marketplace with review
 marketplace:{q:"Shopwave",s:{
  "https://shopwave.com/":pg("Shopwave",fill,L("https://developers.shopwave.com/docs/oauth","https://developers.shopwave.com/docs/app-review","https://developers.shopwave.com/docs/distribution","https://developers.shopwave.com/docs/payouts-review")),
  "https://developers.shopwave.com/docs/oauth":pg("OAuth",`<p>Create a new app in the partner dashboard to get your client ID and secret.</p><p>All redirect URLs must use HTTPS and be registered in the dashboard.</p><p>Send merchants to https://shopwave.com/admin/oauth/authorize and request scopes.</p><p>Only request scopes that are necessary for your app to function.</p>`),
  "https://developers.shopwave.com/docs/distribution":pg("App distribution",`<p>Custom apps can be installed on up to 5 development stores without review.</p><p>Public apps must be approved by Shopwave before they can be installed by merchants.</p><p>Submit your app to the Shopwave App Store when it is ready.</p>`),
  "https://developers.shopwave.com/docs/app-review":pg("App review",`<p>We aim to review your app within 4 to 7 business days.</p><p>Most apps need two or three rounds, so plan for 4 to 6 weeks from submission to publication.</p><p>If you do not respond to reviewer feedback within 14 days your submission is closed.</p><p>Provide test credentials and a screencast with the submission.</p>`),
  "https://developers.shopwave.com/docs/payouts-review":pg("Payout review",`<p>New merchant bank accounts are verified and payouts processed your first time within 60 days.</p>`)}},
 // 3 partner only
 partner:{q:"Payrollix",s:{
  "https://payrollix.com/":pg("Payrollix",fill,L("https://docs.payrollix.com/oauth","https://docs.payrollix.com/partners/access")),
  "https://docs.payrollix.com/oauth":pg("OAuth 2.0",`<p>The Payrollix API uses OAuth 2.0 authorization code flow for all partner integrations.</p><p>Sandbox credentials are available to all developers and do not require approval.</p><p>Authorize at https://api.payrollix.com/oauth/authorize and exchange at https://api.payrollix.com/oauth/token.</p><p>Register your redirect URI with your partner manager.</p>`),
  "https://docs.payrollix.com/partners/access":pg("Production access",`<p>Production API access is available only to approved partners with a signed agreement.</p><p>To request access, contact our partnerships team and complete a security review questionnaire.</p><p>Your integration must pass a security review before production credentials are issued.</p>`)}},
 // 4 API key only, mentions oauth
 apikey:{q:"Mailfern",s:{
  "https://mailfern.com/":pg("Mailfern",fill,L("https://docs.mailfern.com/authentication")),
  "https://docs.mailfern.com/authentication":pg("Authentication",`<p>Mailfern authenticates every request with an API key passed in the Authorization header.</p><p>We do not support OAuth at this time, so use an API key for each account.</p><p>Create a new API key for your application in account settings.</p><p>You must verify your sending domain before your application can send email.</p><p>Domain verification can take up to 3 days to complete.</p>`)}},
 // 5 llms.txt, md, customer SSO noise
 llms:{q:"https://docs.gridbase.dev",s:{
  "https://docs.gridbase.dev/":pg("Gridbase docs",fill),
  "https://docs.gridbase.dev/llms.txt":["text/plain","# Gridbase\n- [OAuth apps](https://docs.gridbase.dev/oauth-apps.md): build for other users\n- [Verification](https://docs.gridbase.dev/oauth-verification.md)\n- [SSO](https://docs.gridbase.dev/sso-authorization.md): SAML"],
  "https://docs.gridbase.dev/oauth-apps.md":["text/markdown","# OAuth apps\n\nRegister an OAuth integration at gridbase.dev/create/oauth to receive a client ID.\n\nPKCE is required for all OAuth integrations in Gridbase.\n\n- Authorization endpoint: `https://gridbase.dev/oauth2/v1/authorize`\n- Token endpoint: `https://gridbase.dev/oauth2/v1/token`\n\nUnverified integrations show a warning on the consent screen but work for all users.\n\nThe refresh token expires after 60 days of inactivity and is rotated on every use.\n\n| Scope | Description |\n| --- | --- |\n| data.records:read | See the data in records only |\n"+ "Accounts are limited to 30 OAuth integrations. ".repeat(3)],
  "https://docs.gridbase.dev/oauth-verification.md":["text/markdown","# Verification\n\nVerification is optional and is not required to let other users authorize your integration.\n\nWe review verification requests on a rolling basis and respond within 2 weeks.\n\n"+"The verified badge appears next to your integration name. ".repeat(4)],
  "https://docs.gridbase.dev/sso-authorization.md":["text/markdown","# SSO\n\nSSO is only available to Enterprise customers on an annual contract.\n\nAdmins must verify a domain before enabling SSO for the application.\n\n"+"SAML is configured in the admin panel by workspace owners. ".repeat(4)]}},
 // 6 bad percent link kills run
 percent:{q:"Percy",s:{
  "https://percy.com/":pg("Percy",fill,L("https://percy.com/save-50%-today","https://percy.com/oauth")),
  "https://percy.com/oauth":pg("OAuth",`<p>Percy supports OAuth for apps that connect to customer accounts.</p>`.repeat(5))}},
 // 7 docs on another domain
 otherdomain:{q:"Chatly",s:{
  "https://chatly.com/":pg("Chatly",fill,L("https://docs.chatly.dev/authentication/oauth")),
  "https://docs.chatly.dev/authentication/oauth":pg("OAuth",`<p>Create a new OAuth app to let other workspaces install it.</p>`.repeat(6))}},
 // 8 wrong company: real one blocks bots with 403, .app is unrelated
 wrongco:{q:"Orbit",s:{
  "https://orbit.app/":pg("Orbit habit tracker",fill+"<p>Orbit lets you sign in with OAuth from Google.</p>",)}},
};
