/**
 * Who may still use the system: admins, and employees whose file is active.
 * An archived or deleted employee keeps a Supabase login, so every entry point
 * (pages, actions, export, Telegram) has to check this.
 */
export function isAccountActive(user: {
  role: string;
  employeeProfile: { status: string } | null;
}): boolean {
  return user.role === "admin" || user.employeeProfile?.status === "active";
}

/** The same rule as a Prisma filter on `User`. */
export const ACTIVE_ACCOUNT_WHERE = {
  OR: [{ role: "admin" }, { employeeProfile: { status: "active" as const } }],
};
