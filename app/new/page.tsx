import { redirect } from "next/navigation";
/** Old links to this page still work. */
export default async function New({ searchParams }: { searchParams: Promise<{ app?: string | string[] }> }) {
  const a = (await searchParams).app;
  redirect(`/?q=${encodeURIComponent((Array.isArray(a) ? a[0] : a ?? "").slice(0, 200))}`);
}
