import { ArrowUpRight, Check, Minus } from "lucide-react";

const products = [
  { id: "zep", name: "Zep docx" },
  { id: "signwell", name: "SignWell", docs: "https://www.signwell.com/pricing/" },
  { id: "docusign", name: "Docusign", docs: "https://www.docusign.com/learn/how-to-use-docusign" },
  { id: "dropbox-sign", name: "Dropbox Sign", docs: "https://developers.hellosign.com/api/signature-request" },
] as const;

const features = [
  { id: "templates", name: "Reusable templates", documented: ["signwell", "docusign", "dropbox-sign"] },
  { id: "fields", name: "Visual field placement", documented: ["signwell", "docusign", "dropbox-sign"] },
  { id: "order", name: "Sequential signing", documented: ["signwell", "docusign", "dropbox-sign"] },
  { id: "audit", name: "Signing audit trail", documented: ["signwell", "docusign", "dropbox-sign"] },
  { id: "revision", name: "Issued revision history", documented: [] },
  { id: "rest", name: "REST API", documented: ["signwell", "docusign", "dropbox-sign"] },
  { id: "graphql", name: "GraphQL API", documented: [] },
] satisfies { id: string; name: string; documented: (typeof products)[number]["id"][] }[];

export function MarketingComparison() {
  return <section id="comparison" className="comparison-section section-pad" aria-labelledby="comparison-heading">
    <div className="site-width">
      <h2 id="comparison-heading" className="section-title">Why choose Zep docx?</h2>
      <p className="section-copy">Prepare, send, and track agreements in one workspace. See how the features compare.</p>

      <div className="comparison-region mt-6 overflow-x-auto rounded-2xl border" tabIndex={0} role="region" aria-label="Scrollable product comparison">
        <table className="w-full table-fixed text-center">
          <caption className="sr-only">Feature comparison across four signing products</caption>
          <thead><tr>{products.map((product) => (
            <th scope="col" id={`comparison-${product.id}`} key={product.id} className={product.id === "zep" ? "zep-column" : undefined}>
              {"docs" in product ? (
                <a href={product.docs} className="inline-flex items-baseline justify-center gap-1 rounded-md hover:underline">
                  {product.name}<ArrowUpRight className="hidden shrink-0 sm:inline" size={13} aria-hidden="true" />
                </a>
              ) : product.name}
            </th>
          ))}</tr></thead>
          {features.map(({ id, name, documented }) => (
            <tbody key={id}>
              <tr><th id={`capability-${id}`} scope="rowgroup" colSpan={4} className="comparison-feature">{name}</th></tr>
              <tr>{products.map((product) => {
                const isZep = product.id === "zep";
                const supported = isZep || documented.includes(product.id);
                return <td key={product.id} headers={`capability-${id} comparison-${product.id}`} className={isZep ? "zep-column" : undefined}>
                  <span className={`comparison-status ${supported ? "comparison-status-available" : ""}`}>
                    {supported ? <Check size={14} aria-hidden="true" /> : <Minus size={14} aria-hidden="true" />}
                    {isZep ? "Included" : supported ? "Documented" : "Unverified"}
                  </span>
                </td>;
              })}</tr>
            </tbody>
          ))}
        </table>
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">Availability can vary by plan. Unverified entries indicate gaps in the published documentation reviewed.</p>
      <ul aria-label="Comparison sources" className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <li><a href="https://help.signwell.com/article/258-advanced-features-when-assigning-fields-to-a-document" className="underline underline-offset-3">SignWell field guide</a></li>
        <li><a href="https://developers.docusign.com/docs/esign-rest-api/esign101/rules-and-limits/" className="underline underline-offset-3">Docusign API</a></li>
        <li><a href="https://help.dropbox.com/security/dropbox-sign-audit-trail-overview" className="underline underline-offset-3">Dropbox Sign audit trails</a></li>
      </ul>
    </div>
  </section>;
}
