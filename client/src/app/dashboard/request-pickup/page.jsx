import PickupForm from "@/components/pickup-form";

export const metadata = { title: "Request pickup" };

export default function RequestPickupPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Request waste pickup</h1>
        <p className="text-sm text-muted-foreground">Four short steps to book a collection.</p>
      </div>
      <PickupForm />
    </div>
  );
}