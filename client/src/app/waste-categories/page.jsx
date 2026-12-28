import CategoryBrowser from "@/components/category-browser";

export const metadata = {
  title: "Waste Categories | EcoCollect",
};

export default function WasteCategoriesPage() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold">Waste Categories</h1>
        <p className="mt-2 text-muted-foreground">
          See what we collect and what it costs.
        </p>
      </div>

      <CategoryBrowser />
    </section>
  );
}