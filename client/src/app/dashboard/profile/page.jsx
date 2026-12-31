import ProfileForm from "@/components/profile-form";

export default function CustomerProfilePage() {
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-semibold">My profile</h1>
      <ProfileForm />
    </main>
  );
}