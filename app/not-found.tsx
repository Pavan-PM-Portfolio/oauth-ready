import Link from "next/link";
export const metadata = { title: "Not found" };
export default function NotFound() {
  return (<><h1>We can&apos;t find that guide</h1><p className="lead">The link may be incomplete, or the guide may have been removed. You can look the app up again.</p><div className="actions"><Link className="btn filled" href="/">Find an app</Link></div></>);
}
