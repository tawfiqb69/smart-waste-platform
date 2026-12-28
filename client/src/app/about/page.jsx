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
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="mb-8 text-center text-3xl font-bold">About Us</h1>

      <div className="space-y-8">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="mb-2 text-xl font-semibold">{section.title}</h2>
            <p className="text-muted-foreground">{section.text}</p>
          </section>
        ))}
      </div>
    </div>
  );
}