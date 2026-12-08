"use client";

import { useState } from "react";
import { Braces, Check, Copy, Terminal } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

const examples = {
  rest: {
    endpoint: "POST /api/v1/envelopes",
    request: 'curl "$API_URL/api/v1/envelopes" \\\n  -H "Authorization: Bearer $ACCESS_TOKEN" \\\n  -H "Content-Type: application/json" \\\n  -H "Idempotency-Key: $IDEMPOTENCY_KEY" \\\n  -d \'{"title":"Internship agreement",\n       "subject":"Please review and sign",\n       "signingMode":"SEQUENTIAL"}\'',
    response: '{\n  "success": true,\n  "message": "Envelope created",\n  "data": {\n    "id": "6ce82ae1-a9c2-4e3d-aa28-cc9faec4ee23",\n    "title": "Internship agreement",\n    "status": "DRAFT"\n  }\n}',
  },
  graph: {
    endpoint: "POST /graphql",
    request: 'query AgreementStatus($id: ID!) {\n  envelope(id: $id) {\n    id\n    title\n    status\n    currentRevisionId\n  }\n}',
    response: '{\n  "data": {\n    "envelope": {\n      "id": "6ce82ae1-a9c2-4e3d-aa28-cc9faec4ee23",\n      "title": "Internship agreement",\n      "status": "DRAFT",\n      "currentRevisionId": null\n    }\n  }\n}',
  },
} as const;

const syntax = [
  ["property", /"(?:\\.|[^"\\])*"(?=\s*:)/],
  ["string", /"(?:\\.|[^"\\])*"/],
  ["variable", /\$\w+/],
  ["flag", /-[A-Za-z]\b/],
  ["literal", /\b(?:true|false|null|\d+)\b/],
  ["keyword", /\b(?:curl|query|mutation|ID)\b/],
  ["punctuation", /[{}()[\]:,!\\]/],
] as const;
const tokens = new RegExp(syntax.map(([, pattern]) => `(${pattern.source})`).join("|"), "g");

function SyntaxLine({ line }: { line: string }) {
  const parts: React.ReactNode[] = [];
  let offset = 0;
  for (const match of line.matchAll(tokens)) {
    const index = match.index;
    parts.push(line.slice(offset, index));
    const token = syntax.find((_, group) => match[group + 1] !== undefined)?.[0];
    parts.push(<span key={index} data-syntax={token}>{match[0]}</span>);
    offset = index + match[0].length;
  }
  parts.push(line.slice(offset));
  return parts;
}

function CodeExample({ label, source }: { label: string; source: string }) {
  return <div className="min-w-0">
    <p className="code-pane-label"><Braces size={14} aria-hidden="true" />{label}</p>
    <pre className="code-pane" tabIndex={0} aria-label={label}><code>{source.split("\n").map((line, index) => (
      <span className="code-line" key={index}><SyntaxLine line={line} />{"\n"}</span>
    ))}</code></pre>
  </div>;
}

export function ApiShowcase() {
  const [copy, setCopy] = useState("");
  return <Tabs defaultValue="rest" className="api-showcase min-w-0">
    <TabsList aria-label="API examples" className="mb-3 w-fit border bg-card p-1">
      <TabsTrigger value="rest">REST</TabsTrigger><TabsTrigger value="graph">GraphQL</TabsTrigger>
    </TabsList>
    {Object.entries(examples).map(([key, example]) => <TabsContent value={key} key={key} className="code-window overflow-hidden rounded-2xl">
      <div className="code-header flex min-h-14 flex-wrap items-center justify-between gap-2 px-3 sm:px-4">
        <span className="flex items-center gap-2 font-mono text-xs text-indigo-200"><Terminal size={15} aria-hidden="true" />{example.endpoint}</span>
        <Button variant="ghost" size="sm" className="text-white hover:bg-white/15 hover:text-white" onClick={async () => {
          try { await navigator.clipboard.writeText(example.request); setCopy(key); } catch { setCopy("error"); }
        }}>{copy === key ? <Check size={15} /> : <Copy size={15} />}{copy === key ? "Copied" : "Copy request"}</Button>
      </div>
      <div className="grid divide-y divide-white/10 2xl:grid-cols-2 2xl:divide-x 2xl:divide-y-0">
        <CodeExample label="Request" source={example.request} />
        <CodeExample label={key === "rest" ? "Response excerpt" : "Response"} source={example.response} />
      </div>
      {copy === "error" && <p role="status" className="p-3 text-xs text-white">Copy is unavailable. You can select the request text.</p>}
    </TabsContent>)}
  </Tabs>;
}

