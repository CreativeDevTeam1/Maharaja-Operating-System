import {
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  AppNavbar
} from "@maharaja/ui";

const productionLines = [
  {
    name: "Line A",
    status: "Running",
    output: "1,248 units",
    variance: "+8.2%"
  },
  {
    name: "Line B",
    status: "Setup",
    output: "684 units",
    variance: "Changeover"
  },
  {
    name: "Packaging",
    status: "Review",
    output: "932 units",
    variance: "-2.4%"
  }
];

export default function FactoryHome() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <AppNavbar appName="Factory Operating System" />
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <Badge variant="secondary">Factory workspace</Badge>
            <div>
              <h1 className="text-3xl font-semibold tracking-normal sm:text-4xl">
                Factory Operating System
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                Shared Maharaja UI components render this screen while the
                workflow and data stay specific to the Factory app.
              </p>
            </div>
          </div>
          <Button>Open production board</Button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {productionLines.map((line) => (
            <Card key={line.name}>
              <CardHeader>
                <CardTitle>{line.name}</CardTitle>
                <CardDescription>{line.output}</CardDescription>
                <CardAction>
                  <Badge
                    variant={line.status === "Running" ? "default" : "outline"}
                  >
                    {line.status}
                  </Badge>
                </CardAction>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold">{line.variance}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Current shift performance
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Shared component source</CardTitle>
            <CardDescription>
              These cards, badges, and buttons are imported from
              @maharaja/ui, not from apps/factory/components.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Badge variant="outline">@maharaja/ui</Badge>
            <Badge variant="outline">packages/ui/src/components</Badge>
            <Badge variant="outline">shared across 3 apps</Badge>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
