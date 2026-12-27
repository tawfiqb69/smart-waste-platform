import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "../config/env.js";
import User from "../models/User.js";

// The client's public keys. jose downloads and caches them.
const JWKS = createRemoteJWKSet(new URL(`${env.CLIENT_URL}/api/auth/jwks`));

// These mean our key server failed, not that the token is bad.
const SERVER_ERRORS = ["ERR_JWKS_TIMEOUT", "ERR_JWKS_INVALID", "ERR_JOSE_GENERIC"];

function sendError(res, status, message) {
  res.status(status).json({ success: false, message });
}

export async function requireAuth(req, res, next) {
  const [type, token] = (req.headers.authorization || "").split(" ");

  if (type !== "Bearer" || !token) {
    return sendError(res, 401, "Please log in");
  }

  let payload;
  try {
    // Checks the signature, expiry, issuer and audience.
    ({ payload } = await jwtVerify(token, JWKS, {
      issuer: env.CLIENT_URL,
      audience: env.CLIENT_URL,
    }));
  } catch (error) {
    const isBadToken =
      error.code?.startsWith("ERR_J") && !SERVER_ERRORS.includes(error.code);

    if (isBadToken) return sendError(res, 401, "Invalid or expired token");
    return next(error);
  }

  // Always read the latest role and status from the database.
  const user = await User.findById(payload.sub);

  if (!user) return sendError(res, 401, "Please log in");
  if (!user.isActive) return sendError(res, 403, "Your account is deactivated");

  req.user = user;
  next();
}

// Use after requireAuth. Example: requireRole("ADMIN", "OPERATOR")
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return sendError(res, 403, "Access denied");
    }
    next();
  };
}

// Checks that a record belongs to the logged-in user.
export function isOwner(ownerId, user) {
  return String(ownerId) === user.id;
}