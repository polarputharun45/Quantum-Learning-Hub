import katex from 'katex';

interface MathBlockProps {
  latex: string;
  block?: boolean;
  className?: string;
}

export function MathBlock({ latex, block = true, className = '' }: MathBlockProps) {
  let html = '';
  try {
    html = katex.renderToString(latex, {
      displayMode: block,
      throwOnError: false,
      strict: 'ignore',
    });
  } catch {
    html = latex;
  }
  return block ? (
    <div
      className={`overflow-x-auto rounded-xl bg-slate-100/90 px-4 py-3 text-slate-900 dark:bg-navy-950/90 dark:text-slate-100 border border-yellow-200 dark:border-yellow-900/60 ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  ) : (
    <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
  );
}
