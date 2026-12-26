import { Chat } from "@/components/chat";
import { library, recent } from "@/lib/store";

export const dynamic = "force-dynamic";
export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  const names = [...(await library()), ...(await recent(40))].map((g) => ({ slug: g.slug, name: g.name }));
  return <Chat q={typeof p.q === "string" ? p.q.slice(0, 200) : ""} fresh={p.fresh !== undefined} names={names} />;
}
