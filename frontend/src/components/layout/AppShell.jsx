import Sidebar from './Sidebar'
import Header from './Header'

export default function AppShell({ children }) {
  return (
    <div className="min-h-screen bg-[var(--color-background)] transition-colors">
      <Sidebar />
      <div className="ml-64 flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
