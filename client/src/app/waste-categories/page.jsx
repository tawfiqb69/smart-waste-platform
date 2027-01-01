import CategoryBrowser from "@/components/category-browser";
import PageHeader from "@/components/page-header";

export const metadata = {
  title: "Waste Categories | EcoCollect",
};

export default function WasteCategoriesPage() {
  return (
    <>
      <PageHeader title="Waste Categories" text="See what we collect and what it costs." />

      <section className="mx-auto w-full max-w-6xl px-4 py-12">
        <CategoryBrowser />
      </section>
    </>
  );
}