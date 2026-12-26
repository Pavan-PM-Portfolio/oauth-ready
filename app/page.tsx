import { Finder } from "@/components/finder";
import { evidence, verdict } from "@/lib/score";
import { library } from "@/lib/store";

export default async function Home() {
  const rows = (await library())
    .map((g) => ({ slug: g.slug, name: g.name, website: g.website, v: verdict(g), first: g.milestones[1].who, ...evidence(g) }))
    .sort((a, b) => a.v.level - b.v.level || a.name.localeCompare(b.name));
  return (
    <>
      <h1>How long until your users can connect?</h1>
      <p className="lead">Look up an app to see what its OAuth setup really takes: the work, the wait, who can connect at each stage, and what to do next.</p>
      <Finder rows={rows} />
    </>
  );
}
