export type TextRun = {text: string; bold: boolean};
export type FormattedLine = {runs: TextRun[]; heading: boolean};

/** Small, deliberately bounded Markdown subset shared by the screen and PDF. */
export function formatLine(source: string): FormattedLine {
  const heading = /^\s{0,3}#{1,6}\s+/.test(source);
  const text = source.replace(/^\s{0,3}#{1,6}\s+/, '').replace(/^\s*[-*+]\s+/, '• ');
  const runs: TextRun[] = [];
  const pattern = /(\*\*|__)(.+?)\1/g;
  let position = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > position) runs.push({text:text.slice(position,match.index),bold:heading});
    runs.push({text:match[2],bold:true}); position=match.index+match[0].length;
  }
  if (position < text.length) runs.push({text:text.slice(position),bold:heading});
  return {runs,heading};
}
