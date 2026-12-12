import { Fragment } from "react";
import Link from "next/link";

const LINK_CLASS =
  "text-[#1D4ED8] underline underline-offset-2 hover:text-[#1E40AF]";

const INTERNAL_PATH =
  /(^|\s)(\/(?:services|projects|team|contact|about)(?:\/[a-z0-9-]+)?(?:\?[a-z]+=[a-z0-9-]+)?)(?=[\s.,;:!?)]|$)/gi;

function renderLine(line: string, onNavigate: () => void, keyPrefix: string) {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const match of line.matchAll(INTERNAL_PATH)) {
    const lead = match[1] ?? "";
    const path = match[2] ?? "";
    const start = match.index ?? 0;
    nodes.push(line.slice(last, start) + lead);
    nodes.push(
      <Link
        key={`${keyPrefix}-l${i}`}
        href={path}
        onClick={onNavigate}
        className={LINK_CLASS}
      >
        {path}
      </Link>,
    );
    last = start + lead.length + path.length;
    i += 1;
  }
  nodes.push(line.slice(last));
  return nodes;
}

export function AssistantText({
  text,
  onNavigate,
}: {
  text: string;
  onNavigate: () => void;
}) {
  const paragraphs = text.trim().split(/\n\s*\n/);
  return (
    <div className="space-y-3">
      {paragraphs.map((p, pi) => (
        <p key={pi}>
          {p.split("\n").map((line, li) => (
            <Fragment key={li}>
              {li > 0 && <br />}
              {renderLine(line, onNavigate, `${pi}-${li}`)}
            </Fragment>
          ))}
        </p>
      ))}
    </div>
  );
}
