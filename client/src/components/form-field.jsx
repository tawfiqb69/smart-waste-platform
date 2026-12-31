import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// A label, an input and its error message.
export default function FormField({ label, name, error, ...props }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} aria-invalid={!!error} {...props} />
      {error && (
  <p className="text-sm text-destructive" role="alert">
    {error.message}
  </p>
)}
    </div>
  );
}