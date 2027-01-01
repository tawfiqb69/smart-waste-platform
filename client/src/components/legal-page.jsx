import PageHeader from "@/components/page-header";

export default function LegalPage({ title, sections }) {
  return (
    <>
      <PageHeader title={title} />

      <div className="mx-auto w-full max-w-6xl px-4 py-12">
        <div className="max-w-4xl divide-y border-y">
          {sections.map((section) => (
            <section key={section.title} className="grid gap-2 py-6 md:grid-cols-3 md:gap-8">
              <h2 className="text-lg font-semibold">{section.title}</h2>
              <p className="text-muted-foreground md:col-span-2">{section.text}</p>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}