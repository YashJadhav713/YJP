import type { UserSignupEvent, UserValidateEvent } from "@netlify/functions";
import { getAdminEmail } from "./_shared/auth.mts";

export default {
  userValidate(event: UserValidateEvent) {
    const adminEmail = getAdminEmail();
    const email = event.user.email?.trim().toLowerCase();
    // Only allow the configured admin email to complete signup
    if (email && email !== adminEmail) {
      return event.deny();
    }
  },
  userSignup(event: UserSignupEvent) {
    const adminEmail = getAdminEmail();
    const email = event.user.email?.trim().toLowerCase();
    if (email && email === adminEmail) {
      // Note: role changes take effect on the user's next login or token refresh, not immediately.
      const existingRoles = Array.isArray((event.user.appMetadata as Record<string, unknown> | undefined)?.roles)
        ? ((event.user.appMetadata as Record<string, unknown>).roles as string[])
        : [];
      const roles = Array.from(new Set([...existingRoles, "admin"]));
      return {
        user: {
          ...event.user,
          appMetadata: {
            ...event.user.appMetadata,
            roles,
          },
        },
      };
    }
  },
};
