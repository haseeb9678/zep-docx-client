"use client";

import { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";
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

export function ApiShowcase() {
  const [copy, setCopy] = useState("");
  return <Tabs defaultValue="rest">
    <TabsList aria-label="API examples" className="mb-3 w-fit">
      <TabsTrigger value="rest">REST</TabsTrigger><TabsTrigger value="graph">GraphQL</TabsTrigger>
    </TabsList>
    {Object.entries(examples).map(([key, example]) => <TabsContent value={key} key={key} className="code-window overflow-hidden rounded-xl">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-1 border-b border-white/15 px-3 sm:px-4">
        <span className="flex items-center gap-2 break-all font-mono text-xs text-indigo-200"><Terminal size={15} />{example.endpoint}</span>
        <Button variant="ghost" size="sm" className="text-white hover:bg-white/15 hover:text-white" onClick={async () => {
          try { await navigator.clipboard.writeText(example.request); setCopy(key); } catch { setCopy("error"); }
        }}>{copy === key ? <Check size={15} /> : <Copy size={15} />}{copy === key ? "Copied" : "Copy"}</Button>
      </div>
      <div className="grid divide-y divide-white/10 xl:grid-cols-2 xl:divide-x xl:divide-y-0">
        <div className="min-w-0 p-3 sm:p-4"><p className="mb-2 text-xs font-semibold text-indigo-200">Request</p>
          <pre className="overflow-x-auto font-mono text-xs leading-6 text-cyan-100"><code>{example.request}</code></pre></div>
        <div className="min-w-0 p-3 sm:p-4"><p className="mb-2 text-xs font-semibold text-indigo-200">{key === "rest" ? "Response excerpt" : "Response"}</p>
          <pre className="overflow-x-auto font-mono text-xs leading-6 text-emerald-100"><code>{example.response}</code></pre></div>
      </div>
      {copy === "error" && <p role="status" className="p-3 text-xs text-white">Copy is unavailable. You can select the request text.</p>}
    </TabsContent>)}
  </Tabs>;
}

