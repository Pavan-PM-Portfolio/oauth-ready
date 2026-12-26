"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (<><h1>This page didn&apos;t load</h1><p className="lead">The guide store may be busy. Your progress is saved in this browser.</p><div className="actions"><button className="btn filled" onClick={reset}>Try again</button></div></>);
}
