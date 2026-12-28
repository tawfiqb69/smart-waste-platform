import PickupForm from "@/components/pickup-form";

export const metadata = { title: "Request pickup" };

export default function RequestPickupPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Request waste pickup</h1>
      <PickupForm />
    </div>
  );
}