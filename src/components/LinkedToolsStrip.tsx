import { ExternalLink, Hash } from 'lucide-react'

type LinkedTool = {
  id: 'langfuse' | 'metabase' | 'slack'
  label: string
  href: string
  hint: string
}

const defaults: LinkedTool[] = [
  {
    id: 'langfuse',
    label: 'Langfuse',
    href: 'https://cloud.langfuse.com/project/video-co-pilot',
    hint: 'Trace explorer · evaluators · datasets',
  },
  {
    id: 'metabase',
    label: 'Metabase',
    href: 'https://metabase.pwapp.in/dashboard/ask-ai',
    hint: 'Production · Evals · Experiments',
  },
  {
    id: 'slack',
    label: '#chakra-ai-product-ds',
    href: 'https://pwapp.slack.com/archives/C08CHAKRA',
    hint: 'Alert thread feed',
  },
]

export function LinkedToolsStrip({
  context,
  links = defaults,
}: {
  context?: string
  links?: LinkedTool[]
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-card)] px-3 py-2">
      <span className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
        {context ?? 'Drill-out'}
      </span>
      <div className="ml-1 flex flex-wrap items-center gap-1.5">
        {links.map((l) => (
          <a
            key={l.id}
            href={l.href}
            target="_blank"
            rel="noreferrer"
            title={l.hint}
            className="inline-flex items-center gap-1.5 rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2 py-1 text-[11px] text-[var(--color-fg-muted)] transition-colors hover:bg-[var(--color-bg-card-hover)] hover:text-[var(--color-fg)]"
          >
            {l.id === 'slack' ? <Hash className="h-3 w-3" /> : null}
            <span className="font-medium">{l.label}</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        ))}
      </div>
    </div>
  )
}
