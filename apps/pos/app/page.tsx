import { Button } from "@maharaja/ui";
import { PosNavbar } from "@/components/pos-navbar";

export default function PosHome() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <PosNavbar appName="Point of Sale" />
      <div className="app-shell">
      <section className="workspace-panel">
        <p className="eyebrow">Maharaja</p>
        <h1>Point of Sale</h1>
        <p className="summary">
          POS-specific ordering, checkout, and store workflows live in this app.
        </p>
        <Button>Start checkout</Button>
      </section>
      </div>
    </main>
  );
}
