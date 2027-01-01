// Title band shown at the top of public pages
export default function PageHeader({ title, text }) {
  return (
    <header className="border-b bg-muted/50">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-16">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        {text && <p className="mt-3 max-w-2xl text-muted-foreground">{text}</p>}
      </div>
    </header>
  );
}