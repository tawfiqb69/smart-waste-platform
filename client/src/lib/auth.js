import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { jwt } from "better-auth/plugins";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { MongoClient } from "mongodb";
import { profileSchema, registerSchema } from "@/lib/validations";

// Reuse one connection, so reloading in development does not open many.
const client = globalThis.mongoClient || new MongoClient(process.env.MONGODB_URI);
globalThis.mongoClient = client;

const db = client.db(process.env.DB_NAME);

export const auth = betterAuth({
  database: mongodbAdapter(db, { client }),

  // Limits repeated login and signup attempts. The counts are saved in MongoDB.
  rateLimit: {
    enabled: true,
    storage: "database",
  },

  plugins: [
    jwt({
      jwt: {
        // Put only the user id in the token. Express reads the rest from the database.
        definePayload: ({ user }) => ({ id: user.id }),
      },
    }),
  ],

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    },
  },

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },

  user: {
    additionalFields: {
      // input: false means the user can never send or change this value.
      role: {
        type: "string",
        required: false,
        defaultValue: "CUSTOMER",
        input: false,
      },
      isActive: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: false,
      },
      // Not required here, because Google users have no phone at first.
      phone: {
        type: "string",
        required: false,
      },
    },
  },

    hooks: {
    // The real validation. Someone can skip the form and call the API directly.
    before: createAuthMiddleware(async (ctx) => {
      let result;

      if (ctx.path === "/sign-up/email") {
        // Signup has no photo field, so reject any image sent directly.
        if (ctx.body?.image) {
          throw new APIError("BAD_REQUEST", { message: "Image is not allowed at signup" });
        }
        result = registerSchema.safeParse(ctx.body);
      } else if (ctx.path === "/update-user") {
        const session = await getSessionFromCtx(ctx);
        if (session?.user.isActive === false) {
          throw new APIError("FORBIDDEN", { message: "Your account is deactivated" });
        }

        // A new photo must come from our own Cloudinary account.
        const image = ctx.body?.image;
        const prefix = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`;
        if (image !== undefined && !(typeof image === "string" && image.startsWith(prefix))) {
          throw new APIError("BAD_REQUEST", { message: "Invalid image" });
        }

        // partial(): only the fields that were sent are checked.
        result = profileSchema.partial().safeParse(ctx.body);
      }

      if (result && !result.success) {
        throw new APIError("BAD_REQUEST", {
          message: result.error.issues[0].message,
        });
      }
    }),
  },
});