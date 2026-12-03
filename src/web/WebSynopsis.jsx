import { useId, useState } from "react";

export default function WebSynopsis({ overview }) {
  const [expanded, setExpanded] = useState(false);
  const synopsisId = useId();
  if (!overview) return null;
  const canExpand = overview.length > 105;

  return (
    <section className="web-synopsis">
      <h2>Synopsis</h2>
      <p className={canExpand && !expanded ? "detail-overview web-synopsis-preview" : "detail-overview"} id={synopsisId}>
        {overview}
      </p>
      {canExpand && <button className="web-synopsis-toggle" type="button" aria-expanded={expanded}
        aria-controls={synopsisId} onClick={() => setExpanded((current) => !current)}>
        {expanded ? "Read less" : "Read more"}
      </button>}
    </section>
  );
}
