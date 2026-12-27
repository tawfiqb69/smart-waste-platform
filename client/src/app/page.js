import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// Temporary test page. We will replace it with the real home page later.
export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Smart Waste Platform</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p>Setup is working.</p>
          <Button className="w-full">Test button</Button>
        </CardContent>
      </Card>
    </main>
  );
}