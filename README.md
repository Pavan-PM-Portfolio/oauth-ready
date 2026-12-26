# OAuth Ready

Ask for an app and see what it takes to get an OAuth app ready for real users: whether you need your own, the work, the wait, and the next step. If there is no guide yet, an agent reads the app's developer docs and writes a shareable one while you watch.

**Live:** https://oauth-ready-five.vercel.app

Built for the Composio APM (integrations) take-home.

## Run it

Needs Node 22. No keys and no accounts.

```bash
npm install
npm run dev      # http://localhost:3000
npm test
npm run verify   # re-reads every library source and tests the OAuth addresses
```

Optional settings are in `.env.example`. Supabase keeps generated share links alive on a serverless host (run `supabase.sql` once). A free Gemini key improves the wording of new guides.

## The problem, as I understand it

"How hard is OAuth for app X?" has no single answer, because it depends on **who needs to connect**. Gmail is ready in an hour for you, needs a weekly reconnect for 100 named testers, and takes more than six weeks for everyone else. Teams get hurt when they plan for the first and promise the third.

There is an earlier question too: **do you need your own OAuth app at all?** Composio [lists managed apps for 159 services](https://docs.composio.dev/toolkits/managed-auth). A team can connect users through one today and go through its own approval in parallel, so guides ask this first.

So every guide is built around three points: your own account, your first customers, and anyone. Each shows its cap, the hands-on time and the wait on the provider.

## Key decisions

1. **Code checks the evidence.** Each fact carries a quote, and code searches for those exact words in the page text. A quote that is not there is shown in red. If the optional model returns even one quote that fails, its whole draft is dropped.
2. **Difficulty is calculated.** It comes from the approval gate and the longest wait the provider publishes, so apps can be compared.
3. **"Not published" is an answer.** Missing timelines are never estimated. They become questions, with an email you can copy to the provider.
4. **Every step has an owner.** Logins, legal terms, identity checks and submissions belong to a person. "Copy for your agent" exports the guide with that boundary marked.
5. **No paid AI needed.** The investigator finds docs, ranks pages, pulls out sentences about limits, reviews and waits, then fills a guide using fixed rules. It costs nothing and cannot invent a quote, but it can misread one. So when the docs disagree or say too little, it answers "Approval path unclear" instead of guessing. A strong model would judge better.

6. **One thing on screen at a time.** A guide opens on a single step with its owner, its time and what to do if it goes wrong. Access, launch date and sources sit in tabs.
7. **Ask which app you mean.** Different companies share names, so a search lists the products behind likely web addresses and Apple's public app search. Choosing linear.com never loads the docs of linear.app.
8. **Agents are users too.** Guides are available over MCP at `/mcp`, and as text or JSON.

## What the library covers

| App | Why it is here |
|---|---|
| Notion | No approval needed for OAuth. The listing is optional |
| Slack | Installs the same day, then message history is held to 1 request a minute until a listing is approved |
| HubSpot | A hard cap of 25 accounts before the listing |
| LinkedIn | Self-service for sign-in, company-only approval for pages, no published timeline |
| Gmail | Restricted scopes, a yearly security assessment and a 7-day limit in testing |

## What I checked, and what I corrected

I used an AI agent (Claude) for research and code. For the library, a script run in the browser searched for all 51 quotes on their live pages on 24 December 2026, and found every one. `npm run verify` repeats that check and also tests the OAuth addresses.

That check changed the guides. The research summaries contained "verbatim" quotes that were not on the pages:

- HubSpot: a quote about "approval for the Marketplace listing" was not on the page. The page says "until they are listed on the HubSpot Marketplace".
- Notion: a "Click Create new connection" instruction was not in the current document.
- LinkedIn: two rejection rules were reworded, not quoted.

This is why quote matching runs in the product and not only in my notes.

**Not verified:** I have not completed a setup or an approval with any provider. Hands-on times are my estimates.

## How a live guide is made

`lib/investigate.ts` finds the site (`lib/known.ts` lists where about 45 popular apps keep their docs), reads `llms.txt`, developer subdomains and the most relevant links (18 pages at most, about 50 seconds), then `lib/extract.ts` picks sentences, `lib/probe.ts` calls the consent and token addresses without credentials, `lib/write.ts` fills the guide and `lib/verify.ts` matches every quote.

Web addresses come from pages we do not control, so each request and redirect must be https, on the standard port, and resolve to a public address.

A second AI agent that had not built the app then reviewed it, using eight made-up providers. It found that the first version could call a partner-only API "ready the same day". Those eight sites are now tests in `tests/providers.test.ts`.

## What happened on real sites

I ran the live agent on 30 apps it had no ready-made guide for (`Try apps` in GitHub Actions, or `npm run try`). It takes about 1 to 25 seconds. Four gave no guide (Todoist, Front, Loom, Razorpay), and the app says so.

The first run found every quote and still got several answers wrong. Zoom showed "13 weeks" because a deadline for developers looked like a review time. Figma looked partner-only because of an unrelated enterprise feature. Miro and Vercel looked ready the same day because of sentences about code merged "without approval" and about AI clients only. Each one is now a test. The rule I took from this: only a clear statement may decide the gate, and everything else is "Approval path unclear".

Claude reviewed these results by reading the quotes behind each conclusion. They were not all checked against the full docs, so expect some guides to be cautious or incomplete.

## Limitations

- Docs that need JavaScript to show their text cannot be read. The app says so and asks for a direct address.
- The rules read English and can miss a requirement that is worded unusually. A matched quote proves the words exist, not that they were understood correctly.
- The address check happens just before the request, so a DNS change in between is a small remaining risk.
- The managed app list is a copy taken on 26 December 2026. It can go out of date.
- The chat understands app names, websites and "compare A and B". It is not a language model.
- A name search can miss a company whose address does not match its name. Pasting the website always works.
- Rate limits are kept in memory, so each serverless instance counts separately.
- Generated guides are public to anyone with the link and cannot be edited yet.

## What I would do next

Record real setup attempts as evidence, starting with Notion and Slack. Then rank the next 95 apps by how often developers ask for them, and flag guides whose sources have changed.
