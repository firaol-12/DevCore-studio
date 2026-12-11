import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-surface-alt py-16">
      <div className="container-page space-y-12">
        <header className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Company Portfolio &amp; Team Platform
          </h1>
          <p className="text-muted-foreground">Part 1 Foundation is active.</p>
        </header>

        <section className="space-y-4" aria-labelledby="typography-check">
          <h2 id="typography-check" className="text-xl font-semibold">
            Typography check
          </h2>
          <p className="font-sans text-base">
            Sans sample (Plus Jakarta Sans): The quick brown fox jumps over the
            lazy dog.
          </p>
          <p className="font-mono text-sm">
            Mono sample (JetBrains Mono): const platform = &quot;ready&quot;;
          </p>
        </section>

        <section className="space-y-4" aria-labelledby="component-check">
          <h2 id="component-check" className="text-xl font-semibold">
            Component check
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Badge>Default</Badge>
            <Badge variant="secondary">Secondary</Badge>
            <Badge variant="outline">Outline</Badge>
          </div>
        </section>
      </div>
    </main>
  );
}
