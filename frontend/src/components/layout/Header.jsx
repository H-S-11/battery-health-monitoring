import { useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'
import { checkHealth } from '../../services/api'
import ThemeToggle from '../ThemeToggle'

const pageTitles = {
  '/': 'Overview',
  '/analyze': 'Analyze Data',
  '/report': 'Battery Report',
  '/models': 'Model Performance',
}

export default function Header() {
  const location = useLocation()
  const [health, setHealth] = useState(null)

  useEffect(() => {
    checkHealth().then(setHealth)
  }, [])

  // Resolve title — handle dynamic routes like /report/:id
  let title = pageTitles[location.pathname]
  if (!title && location.pathname.startsWith('/report/')) {
    title = 'Battery Details'
  }
  if (!title) title = 'BatteryLife AI'

  return (
    <header className="h-14 bg-[var(--color-surface)] border-b border-[var(--color-border)] flex items-center justify-between px-6 transition-colors">
      <h1 className="text-[15px] font-semibold text-[var(--color-foreground)]">
        {title}
      </h1>

      {health && (
        <div className="flex items-center gap-1.5 text-xs">
          {health.status === 'online' ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--color-status-healthy)]" />
              <span className="text-[var(--color-slate-400)]">Model System Online</span>
            </>
          ) : (
            <>
              <XCircle className="w-3.5 h-3.5 text-[var(--color-status-critical)]" />
              <span className="text-[var(--color-slate-400)]">Models Not Loaded</span>
            </>
          )}
        </div>
      )}
      
      <div className="flex items-center gap-4 ml-auto">
        <ThemeToggle />
      </div>
    </header>
  )
}
