import Link from "next/link";
import { Icon } from "@/components/icon";
import { managedCount, MANAGED_SOURCE } from "@/lib/managed";
export const metadata = { title: "How it works" };
export default function How() {
  return (
    <>
      <div className="prose"><h1>What an OAuth app is, and how we check the facts</h1><p className="lead">A wrong waiting time costs you a launch date. So a guide shows where each fact came from, and what nobody has confirmed.</p></div>
      <figure className="flow" aria-label="Your agent asks through an OAuth app, and the user approves access to their account">
        <div><Icon name="smart_toy" size={28} /><b>Your agent</b><span>Wants to read a user&apos;s Gmail</span></div>
        <Icon name="arrow_forward" />
        <div className="mid"><Icon name="lock_open" size={28} /><b>The OAuth app</b><span>Registered with Google. Its name is on the consent screen, and Google&apos;s limits and reviews apply to it</span></div>
        <Icon name="arrow_forward" />
        <div><Icon name="person" size={28} /><b>The user&apos;s account</b><span>They approve access. You never see their password</span></div>
      </figure>
      <div className="prose">
        <h2 id="own-app">Whose OAuth app is it?</h2>
        <p>Approval belongs to the OAuth app in the middle, not to your product. That leaves two routes.</p>
        <p><strong>Use a managed app.</strong> Composio <a href={MANAGED_SOURCE} target="_blank" rel="noreferrer">lists managed OAuth apps for {managedCount} services</a>. You register nothing and users can connect today. The app is shared, so its rate limits are too, and its name is on the consent screen.</p>
        <p><strong>Register your own.</strong> Your name, your scopes and your own limits. You also do the setup and wait for any approval, which is what these guides cover.</p>
        <p>For many teams the best plan is both: launch on the managed app and start your own approval the same week.</p>
        <h2>Quotes are matched by code</h2>
        <p>Each numbered source is a run of words from the provider&apos;s own page. Our code looks for those exact words in the text of that page. If they are missing, the guide says so in red.</p>
        <p>This shows the words are there. It does not prove we read them the right way, so the link is always beside the quote.</p>
        <h2>Difficulty is calculated</h2>
        <p>The rating comes from two facts: what stands between you and any user connecting, and the longest wait the provider publishes. Nobody picks it, so you can <Link href="/compare">compare one app with another</Link>.</p>
        <h2>Hands-on time is our estimate</h2>
        <p>Providers do not publish it. We label it as an estimate everywhere it appears.</p>
        <h2>Tests are small and honest</h2>
        <p>We send a request to the consent and token addresses without any login, to see whether they answer like OAuth. We do not create accounts, accept terms or submit reviews. Those steps are marked as yours.</p>
        <h2>When we don&apos;t know</h2>
        <p>If a provider does not publish a waiting time, we write &ldquo;Not published&rdquo; and turn the gap into a question you can send them.</p>
      </div>
    </>
  );
}
