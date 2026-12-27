import "next-auth";
import type { UserRole } from "@prisma/client";

declare module "next-auth" {
  interface User {
    role: UserRole;
    accessLevel: number;
  }
  interface Session {
    user: {
      id: string;
      role: UserRole;
      accessLevel: number;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    role?: UserRole;
    accessLevel?: number;
  }
}
