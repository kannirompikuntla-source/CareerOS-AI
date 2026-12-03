import type { ReactNode } from 'react';

/** Renders a tiny, safe subset of markdown (bold, inline code, bullet lines). Input is never parsed as HTML. */
function inline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith('**')) {
      nodes.push(
        <strong key={key++} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>,
      );
    } else {
      nodes.push(
        <code key={key++} className="rounded bg-white/[0.08] px-1 py-0.5 font-mono text-[0.85em] text-brand-200">
          {token.slice(1, -1)}
        </code>,
      );
    }
    last = match.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function RichText({ content, className }: { content: string; className?: string }) {
  const lines = content.split('\n');
  return (
    <div className={className}>
      {lines.map((line, index) => {
        if (line.trim().length === 0) return <div key={index} className="h-2" />;
        if (line.startsWith('- ')) {
          return (
            <div key={index} className="flex gap-2 py-0.5">
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand-400" />
              <span>{inline(line.slice(2))}</span>
            </div>
          );
        }
        return (
          <p key={index} className="py-0.5">
            {inline(line)}
          </p>
        );
      })}
    </div>
  );
}
