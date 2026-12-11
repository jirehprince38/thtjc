import './church-home.css'

export default function Page() {
  return (
    <main className="church-site flex min-h-screen items-center justify-center bg-church-paper px-5 text-church-ink">
      <section className="w-full max-w-xl rounded-lg border border-church-line bg-church-surface px-6 py-10 text-center shadow-sm">
        <p className="text-xl font-semibold text-church-brand">
          This website is currently under maintenance.
        </p>
        <p className="mt-5 text-sm font-semibold uppercase text-church-muted">
          Join our online prayer here
        </p>
        <div className="mx-auto mt-3 inline-block rounded-lg border-2 border-church-brand p-1 shadow-md">
          <a
            href="https://meet.google.com/fmz-zsot-apq"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-12 items-center justify-center rounded-md bg-church-brand px-6 py-3 text-sm font-semibold text-church-on-brand transition-colors hover:opacity-90"
          >
            Join Our Online Prayer
          </a>
        </div>
        <p className="mt-3 text-sm font-medium text-church-muted">-Jireh</p>
      </section>
    </main>
  )
}
