import { Live } from "@/components/live";
export const metadata = { title: "Writing a guide", robots: { index: false } };
export default async function New({ searchParams }: { searchParams: Promise<{ app?: string | string[] }> }) {
  const a = (await searchParams).app;
  return <Live app={(Array.isArray(a) ? a[0] : a ?? "").slice(0, 200)} />;
}
