/**
 * Where popular apps keep their OAuth docs. Only an address to start reading from: nothing here states a fact
 * about a provider, and an address that has moved falls back to the normal search.
 */
const meta = "https://developers.facebook.com/docs";
const google = "https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance";
const microsoft = "https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview";
const zoho = "https://www.zoho.com/accounts/protocol/oauth.html";
const atlassian = "https://developer.atlassian.com/cloud/jira/platform/oauth-2-3lo-apps/";
const DOCS: Record<string, string> = {
  airtable: "https://airtable.com/developers/web/api/oauth-reference",
  asana: "https://developers.asana.com/docs/oauth",
  box: "https://developer.box.com/guides/authentication/oauth2/",
  calendly: "https://developer.calendly.com/creating-an-oauth-app",
  canva: "https://www.canva.dev/docs/connect/",
  clickup: "https://developer.clickup.com/docs/authentication",
  confluence: "https://developer.atlassian.com/cloud/confluence/oauth-2-3lo-apps/",
  discord: "https://docs.discord.com/developers/topics/oauth2",
  docusign: "https://developers.docusign.com/platform/auth/",
  dropbox: "https://www.dropbox.com/developers/reference/developer-guide",
  facebook: `${meta}/facebook-login/overview`,
  figma: "https://developers.figma.com/docs/rest-api/authentication/",
  github: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps",
  gitlab: "https://docs.gitlab.com/api/oauth2/",
  googlecalendar: google,
  googledocs: google,
  googledrive: google,
  googlesheets: google,
  instagram: `${meta}/instagram-platform/overview`,
  intercom: "https://developers.intercom.com/docs/build-an-integration/learn-more/authentication/setting-up-oauth",
  jira: atlassian,
  linear: "https://linear.app/developers/oauth-2-0-authentication",
  mailchimp: "https://mailchimp.com/developer/marketing/guides/access-user-data-oauth-2/",
  microsoftteams: microsoft,
  miro: "https://developers.miro.com/docs/getting-started-with-oauth",
  monday: "https://developer.monday.com/apps/docs/oauth",
  onedrive: microsoft,
  outlook: microsoft,
  pipedrive: "https://pipedrive.readme.io/docs/marketplace-oauth-authorization",
  pinterest: "https://developers.pinterest.com/docs/getting-started/set-up-authentication-and-authorization/",
  shopify: "https://shopify.dev/docs/apps/build/authentication-authorization",
  spotify: "https://developer.spotify.com/documentation/web-api/concepts/quota-modes",
  strava: "https://developers.strava.com/docs/authentication/",
  stripe: "https://docs.stripe.com/stripe-apps/api-authentication/oauth",
  threads: `${meta}/threads/overview`,
  tiktok: "https://developers.tiktok.com/doc/login-kit-web/",
  todoist: "https://developer.todoist.com/api/v1/",
  twitch: "https://dev.twitch.tv/docs/authentication/",
  twitter: "https://docs.x.com/fundamentals/authentication/oauth-2-0/overview",
  typeform: "https://www.typeform.com/developers/get-started/applications/",
  webflow: "https://developers.webflow.com/data/reference/oauth-app",
  whatsapp: `${meta}/whatsapp/overview`,
  x: "https://docs.x.com/fundamentals/authentication/oauth-2-0/overview",
  xero: "https://developer.xero.com/documentation/guides/oauth2/auth-flow/",
  youtube: google,
  zendesk: "https://developer.zendesk.com/documentation/marketplace/building-a-marketplace-app/set-up-a-global-oauth-client/",
  zoom: "https://developers.zoom.us/docs/integrations/oauth/",
};
export const known = (name: string): string | null => {
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (Object.hasOwn(DOCS, key)) return DOCS[key];
  // Product families share one set of OAuth rules.
  if (/^google[a-z]/.test(key)) return google;
  if (/^zoho/.test(key)) return zoho;
  if (/^(microsoft|dynamics)|^(excel|sharepoint)$/.test(key)) return microsoft;
  return null;
};
export const knownApps = Object.entries(DOCS);
