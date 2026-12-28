export default function LegalPage({ title, sections }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="mb-8 text-center text-3xl font-bold">{title}</h1>

      <div className="space-y-8">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="mb-2 text-xl font-semibold">{section.title}</h2>
            <p className="text-muted-foreground">{section.text}</p>
          </section>
        ))}
      </div>
    </div>
  );
}