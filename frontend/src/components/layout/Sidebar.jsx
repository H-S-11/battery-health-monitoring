import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Upload,
  FileBarChart,
  Cpu,
  Battery,
} from 'lucide-react'

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/analyze', label: 'Analyze Data', icon: Upload },
  { to: '/report', label: 'Battery Report', icon: FileBarChart },
  { to: '/models', label: 'Model Performance', icon: Cpu },
]

export default function Sidebar() {
  const location = useLocation()

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-[var(--color-surface)] border-r border-[var(--color-border)] flex flex-col z-30 transition-colors">
      {/* Logo */}
      <div className="h-14 flex items-center gap-2.5 px-5 border-b border-[var(--color-border)]">
        <Battery className="w-5 h-5 text-[var(--color-status-info)]" />
        <span className="text-sm font-semibold text-[var(--color-foreground)] tracking-tight">
          BatteryLife AI
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 px-3 space-y-0.5">
        {navItems.map(({ to, label, icon: Icon }) => {
          const isActive =
            to === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(to)

          return (
            <NavLink
              key={to}
              to={to}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium transition-colors ${
                isActive
                  ? 'bg-[var(--color-surface-hover)] text-[var(--color-foreground)]'
                  : 'text-[var(--color-foreground-muted)] hover:text-[var(--color-foreground)] hover:bg-[var(--color-surface-hover)]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </NavLink>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-3 border-t border-[var(--color-border)]">
        <p className="text-[11px] text-[var(--color-foreground-muted)]">
          v1.0 · Li-ion Health Monitor
        </p>
      </div>
    </aside>
  )
}
