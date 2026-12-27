import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";

// Used in the browser to register, log in, log out and read the session.
export const authClient = createAuthClient({
  plugins: [jwtClient()],
});