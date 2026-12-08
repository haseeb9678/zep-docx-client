import Image from "next/image";

// Technology marks from https://github.com/simple-icons/simple-icons.
const tools = [
  ["Node.js", "nodedotjs"],
  ["TypeScript", "typescript"],
  ["Python", "python"],
  ["Go", "go"],
  ["GraphQL", "graphql"],
  ["cURL", "curl"],
] as const;

export function IntegrationStrip() {
  return <section className="integration-strip border-b" aria-labelledby="integration-strip-title">
    <div className="site-width grid min-w-0 items-center gap-4 py-7 sm:py-9 lg:grid-cols-[minmax(14rem,.65fr)_minmax(0,1.35fr)] lg:gap-8">
      <div>
        <h2 id="integration-strip-title" className="text-xl font-semibold tracking-tight">Use the tools you already know</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Connect Zep docx through its REST and GraphQL APIs.</p>
      </div>
      <div className="showcase-viewport min-w-0" tabIndex={0} role="region" aria-label="Developer tools">
        <div className="showcase-track">
          {[0, 1, 2].map((copy) => <ul key={copy} aria-hidden={copy > 0 ? true : undefined} className="showcase-items">
            {tools.map(([name, icon]) => <li className="integration-logo" key={name}>
              <Image src={`/integrations/${icon}.svg`} alt="" width={26} height={26} loading="eager" unoptimized />
              <span>{name}</span>
            </li>)}
          </ul>)}
        </div>
      </div>
    </div>
  </section>;
}
