import PageHeader from "@/components/page-header";

export const metadata = {
  title: "About Us | EcoCollect",
};

const SECTIONS = [
  {
    title: "Who we are",
    text: "EcoCollect is a waste collection and recycling platform for households and businesses.",
  },
  {
    title: "Our mission",
    text: "To make waste collection easy, encourage recycling and reduce improper disposal.",
  },
  {
    title: "How we work",
    text: "You request a pickup, an operator collects and weighs your waste, you pay the fee, and the waste is sorted for recycling.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader title="About Us" />

      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
        {SECTIONS.map((section) => (
          <section key={section.title} className="border-t-2 border-primary/30 pt-5">
            <h2 className="mb-2 text-xl font-semibold">{section.title}</h2>
            <p className="text-muted-foreground">{section.text}</p>
          </section>
        ))}
      </div>
    </>
  );
}