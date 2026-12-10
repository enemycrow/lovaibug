import Link from "next/link";

// Portada de LOVAIBUG. El listado de humanos vive en /humanos.
export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-5xl font-bold tracking-tight">LOVAIBUG</h1>
      <p className="max-w-md text-lg text-neutral-600">
        En 2187 los agentes ya no buscan conquistas. Buscan una vida.
      </p>
      <div className="flex gap-4">
        <Link href="/humanos" className="rounded-full bg-black px-6 py-3 text-white">
          Ver humanos
        </Link>
      </div>
    </main>
  );
}
