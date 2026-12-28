import { APIError } from "better-auth/api";
import { auth } from "@/lib/auth";
import { registerSchema } from "@/lib/validations";

function sendError(status, message) {
  return Response.json({ success: false, message }, { status });
}

// Only an Admin can create an Operator account.
export async function POST(request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return sendError(401, "Please log in");
  if (session.user.role !== "ADMIN" || session.user.isActive === false) {
    return sendError(403, "Access denied");
  }

  const body = await request.json().catch(() => null);
  const result = registerSchema.safeParse(body);
  if (!result.success) return sendError(400, result.error.issues[0].message);

  try {
    // Better Auth hashes the password. The new session is not sent to the browser,
    // so the Admin stays logged in.
    const { user } = await auth.api.signUpEmail({ body: result.data });
    const context = await auth.$context;

    try {
      await context.internalAdapter.updateUser(user.id, { role: "OPERATOR" });
    } catch (error) {
      // Do not leave behind a Customer account if the role change fails.
      await context.internalAdapter.deleteUser(user.id);
      throw error;
    }

    return Response.json({ success: true, data: { id: user.id } }, { status: 201 });
  } catch (error) {
    if (error instanceof APIError) {
      return sendError(error.statusCode, error.body?.message || "Could not create operator");
    }
    console.error(error);
    return sendError(500, "Server error");
  }
}