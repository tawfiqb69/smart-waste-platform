import { redirectIfLoggedIn } from "@/lib/guard";

export default async function LoginLayout({ children }) {
  await redirectIfLoggedIn();
  return children;
}