import ProfileForm from "@/components/profile-form";

export default function OperatorProfilePage() {
  return (
    <main className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">My profile</h1>
        <p className="text-sm text-muted-foreground">Update your name, phone number and photo.</p>
      </div>
      <ProfileForm />
    </main>
  );
}