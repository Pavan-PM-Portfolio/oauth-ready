export const metadata = { title: "How we check" };
export default function How() {
  return (
    <div className="prose">
      <h1>How we check what a guide says</h1>
      <p className="lead">A wrong waiting time costs you a launch date. So a guide shows where each fact came from, and what nobody has confirmed.</p>
      <h2>Quotes are matched by code</h2>
      <p>Each numbered source is a run of words from the provider&apos;s own page. Our code looks for those exact words in the text of that page. If they are missing, the guide says so in red.</p>
      <p>This shows the words are there. It does not prove the provider will act on them, or that we read them the right way, so the link is always beside the quote.</p>
      <h2>Difficulty is calculated</h2>
      <p>The rating comes from two facts: what stands between you and any user connecting, and the longest wait the provider publishes. Nobody picks it, so you can compare one app with another.</p>
      <h2>Hands-on time is our estimate</h2>
      <p>Providers do not publish it. We label it as an estimate everywhere it appears.</p>
      <h2>Tests are small and honest</h2>
      <p>For new apps we send a request to the consent and token addresses without any login, to see whether they answer like OAuth. We do not create accounts, accept terms or submit reviews. Those steps are marked as yours.</p>
      <h2>When we don&apos;t know</h2>
      <p>If a provider does not publish a waiting time, we write &ldquo;Not published&rdquo; and turn the gap into a question you can send them.</p>
    </div>
  );
}
