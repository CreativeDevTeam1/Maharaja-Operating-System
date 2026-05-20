import { AppNavbar, Button } from "@maharaja/ui";

export default function FinanceHome() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <AppNavbar appName="Finance" />
      <div className="app-shell">
      <section className="workspace-panel">
        <p className="eyebrow">Maharaja</p>
        <h1>Finance</h1>
        <p className="summary">
          Finance-specific dashboards, reporting, and approval workflows live here.
        </p>
        <Button>Review reports</Button>
      </section>
      </div>
    </main>
  );
}
