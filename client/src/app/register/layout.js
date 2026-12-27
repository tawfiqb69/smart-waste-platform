import { redirectIfLoggedIn } from "@/lib/guard";

export default async function RegisterLayout({ children }) {
  await redirectIfLoggedIn();
  return children;
}