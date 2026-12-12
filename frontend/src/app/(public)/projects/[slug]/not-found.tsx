import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function ProjectNotFound() {
  return (
    <section className="container-page py-20 text-center lg:py-28">
      <p className="text-sm font-semibold uppercase tracking-wide text-ah-muted-text">404</p>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-ah-midnight sm:text-4xl">
        Project not found
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-ah-marine">
        The project you are looking for does not exist or is no longer available.
      </p>
      <Button asChild className="mt-8 h-11 bg-cobalt px-5 text-white hover:bg-cobalt-hover">
        <Link href="/projects">Back to Projects &amp; Products</Link>
      </Button>
    </section>
  );
}
