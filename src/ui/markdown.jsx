// Lightweight markdown renderer for AI output (headings, lists, tables, bold).
import React from 'react';

function parseInlineMarkdown(text) {
  if (!text || typeof text !== 'string') return text;

  const regex = /\*\*(.*?)\*\*|__(.*?)__|`([^`]+)`/gm;
  const matches = [];
  let match;
  while ((match = regex.exec(text)) !== null) matches.push(match);
  if (matches.length === 0) return text;

  const result = [];
  let lastPos = 0;
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    if (m.index > lastPos) result.push(text.substring(lastPos, m.index));
    if (m[1]) result.push(<strong key={`b-${i}`} className="font-semibold text-white">{m[1]}</strong>);
    else if (m[2]) result.push(<strong key={`b2-${i}`} className="font-semibold text-white">{m[2]}</strong>);
    else if (m[3]) result.push(<code key={`c-${i}`} className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[12px] text-brand-300">{m[3]}</code>);
    lastPos = m.index + m[0].length;
  }
  if (lastPos < text.length) result.push(text.substring(lastPos));
  return result.length > 0 ? result : text;
}

function parseMarkdown(text) {
  if (!text) return text;
  const result = [];
  const lines = text.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Tables
    if (line.trim().startsWith('|')) {
      const tableLines = [];
      let j = i;
      while (j < lines.length && lines[j].trim().startsWith('|')) {
        tableLines.push(lines[j]);
        j++;
      }
      if (tableLines.length >= 3) {
        const headerCells = tableLines[0].split('|').filter((c) => c.trim()).map((c) => c.trim());
        const rows = [];
        for (let k = 2; k < tableLines.length; k++) {
          const cells = tableLines[k].split('|').filter((c) => c.trim()).map((c) => c.trim());
          if (cells.length > 0) rows.push(cells);
        }
        result.push(
          <div key={`table-${i}`} className="my-4 overflow-x-auto rounded-xl border border-white/[0.07]">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-white/[0.04]">
                  {headerCells.map((header, idx) => (
                    <th key={idx} className="border-b border-white/[0.07] px-3 py-2 text-left font-semibold text-slate-200">
                      {parseInlineMarkdown(header)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rowIdx) => (
                  <tr key={rowIdx} className="hover:bg-white/[0.02]">
                    {row.map((cell, cellIdx) => (
                      <td key={cellIdx} className="border-b border-white/[0.05] px-3 py-2 text-slate-300">
                        {parseInlineMarkdown(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        i = j;
        continue;
      }
    }

    if (line.startsWith('###')) {
      result.push(<h3 key={`h3-${i}`} className="mb-1.5 mt-3 text-sm font-semibold text-brand-300">{parseInlineMarkdown(line.substring(3).trim())}</h3>);
      i++; continue;
    }
    if (line.startsWith('##')) {
      result.push(<h2 key={`h2-${i}`} className="mb-2 mt-4 text-base font-bold text-brand-300">{parseInlineMarkdown(line.substring(2).trim())}</h2>);
      i++; continue;
    }
    if (line.startsWith('#')) {
      result.push(<h1 key={`h1-${i}`} className="mb-2 mt-4 text-lg font-bold text-white">{parseInlineMarkdown(line.substring(1).trim())}</h1>);
      i++; continue;
    }
    if (line.trim().startsWith('-') || line.trim().startsWith('*')) {
      result.push(
        <div key={`li-${i}`} className="mb-1.5 ml-1 flex gap-2.5">
          <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-brand-400" />
          <div className="text-slate-300">{parseInlineMarkdown(line.trim().substring(1).trim())}</div>
        </div>
      );
      i++; continue;
    }
    const numMatch = line.match(/^\d+\.\s+(.+)$/);
    if (numMatch) {
      result.push(
        <div key={`ol-${i}`} className="mb-1.5 ml-1 flex gap-2.5">
          <span className="flex-shrink-0 font-mono text-xs font-semibold text-brand-400">{line.match(/^\d+/)[0]}.</span>
          <div className="text-slate-300">{parseInlineMarkdown(numMatch[1])}</div>
        </div>
      );
      i++; continue;
    }
    if (line.trim().length > 0) {
      result.push(<p key={`p-${i}`} className="mb-2 leading-relaxed text-slate-300">{parseInlineMarkdown(line)}</p>);
    } else {
      result.push(<div key={`empty-${i}`} className="h-2" />);
    }
    i++;
  }

  return result.length > 0 ? result : text;
}

export function Markdown({ children }) {
  return <div className="text-sm">{parseMarkdown(children)}</div>;
}

export { parseMarkdown };
