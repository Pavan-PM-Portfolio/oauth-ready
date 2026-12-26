/**
 * Toolkits for which Composio lists a managed OAuth app, copied from its public directory.
 * With one, a developer can connect users without registering anything with the provider.
 */
export const MANAGED_SOURCE = "https://docs.composio.dev/toolkits/managed-auth";
export const MANAGED_RULES = "https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app";
export const MANAGED_CHECKED = "2026-12-26";
const LIST =
  "Aircall,Airtable,Apaleo,Asana,Attio,Basecamp,Bitbucket,Blackbaud,Boldsign,Box,Cal,Calendly,Canva,Capsule CRM,ClickUp,Confluence,Contentful,Crowdin,Dart,Daytona,Dialpad,Discord,Discord Bot,Dropbox,Dub,Dynamics 365,Eventbrite,Excel,Exist,Facebook,Fathom,Figma,Freeagent,FreshBooks,GitHub,GitLab,Gmail,Gong,Google Ads,Google AdSense,Google Analytics,Google BigQuery,Google Business Profile,Google Calendar,Google Classroom,Google Docs,Google Drive,Google Maps,Google Meet,Google Photos,Google Search Console,Google Sheets,Google Slides,Google Super,Google Tasks,Gorgias,Greenhouse,Gumroad,Harvest,HighLevel Location,HubSpot,Hugging Face,Instagram,Intercom,Jira,Kit,Linear,LinkedIn,Linkhut,Mailchimp,Meta Ads,Microsoft 365,Microsoft Bookings,Microsoft Fabric,Microsoft OneNote,Microsoft Planner,Microsoft Power Bi,Microsoft PowerPoint,Microsoft Teams,Microsoft To Do,Microsoft Word,Miro,Monday,Moneybird,Mural,NotebookLM,Notion,Omnisend,OneDrive,Outlook,PagerDuty,Pinterest,Pinterest Ads,Pipedrive,Prisma,Productboard,Pushbullet,QuickBooks,Reddit,Reddit Ads,Resend,Roam,Salesforce,Sentry,Servicem8,SharePoint,Shippo,Slack,Slackbot,Splitwise,Square,Stack Exchange,Stripe,Supabase,Ticketmaster,Ticktick,Tiktok,TikTok Ads,Timely,Todoist,Trello,Twitch,Typeform,WakaTime,Webex,WhatsApp,Wrike,Yandex,YNAB,YouTube,Zendesk,Zeplin,Zoho,Zoho Analytics,Zoho Bigin,Zoho Billing,Zoho Bookings,Zoho Books,Zoho BugTracker,Zoho Calendar,Zoho Campaigns,Zoho Cliq,Zoho Creator,Zoho Desk,Zoho Expense,Zoho Forms,Zoho Inventory,Zoho Invoice,Zoho Mail,Zoho Meeting,Zoho People,Zoho Projects,Zoho Recruit,Zoho SalesIQ,Zoho Sheet,Zoho Sign,Zoho Survey,Zoho WorkDrive,Zoom".split(",");
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const KEYS = new Set(LIST.map(key));
export const managedNames: readonly string[] = LIST;
export const managedCount = LIST.length;
export const isManaged = (name: string) => KEYS.has(key(name));

/** Composio's own reasons for registering your own app, in the order a developer meets them. */
export const REASONS = [
  { id: "brand", label: "Users must see my product's name when they approve access" },
  { id: "scopes", label: "I need permissions beyond the usual ones" },
  { id: "volume", label: "I expect high volume, or I'm hitting rate limits" },
  { id: "instance", label: "I connect to a self-hosted or regional version" },
] as const;
