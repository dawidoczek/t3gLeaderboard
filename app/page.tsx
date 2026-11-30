import { Leaderboard } from "@/components/leaderboard"

export default function Page() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="border-b border-border bg-background sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className="inline-flex items-end gap-[2px] h-4 shrink-0"
            >
              <span className="w-[3px] h-2 rounded-[1px] bg-muted-foreground/60" />
              <span className="w-[3px] h-4 rounded-[1px] bg-primary" />
              <span className="w-[3px] h-3 rounded-[1px] bg-foreground/80" />
            </span>
            <h1 className="text-base font-semibold tracking-tight text-foreground truncate">
              Cyberiada Leaderboard
            </h1>
          </div>
          <span className="text-xs text-muted-foreground shrink-0">
            Instagram
          </span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <Leaderboard />
      </main>

      <footer className="border-t border-border">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <p>Dane odświeżane są co tydzień jak nie zapomne lol.</p>
          <p>Copyright &copy; {new Date().getFullYear()} Dawid Rej</p>
        </div>
      </footer>
    </div>
  )
}
