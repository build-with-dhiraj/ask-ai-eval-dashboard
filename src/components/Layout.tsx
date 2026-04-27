import type { ReactNode } from 'react'
import { useState } from 'react'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

export function Layout({ children }: { children: ReactNode }) {
  const [isSidePanelOpen, setIsSidePanelOpen] = useState(true)

  return (
    <div className="flex min-h-screen w-screen bg-[var(--color-bg)] text-[var(--color-fg)]">
      {isSidePanelOpen && (
        <div className="sticky top-0 h-screen">
          <Sidebar />
        </div>
      )}
      <main className="flex flex-1 flex-col">
        <div className="sticky top-0 z-20">
          <Topbar
            isSidePanelOpen={isSidePanelOpen}
            onToggleSidePanel={() => setIsSidePanelOpen((current) => !current)}
          />
        </div>
        <div className="flex-1 px-8 py-6">{children}</div>
      </main>
    </div>
  )
}
