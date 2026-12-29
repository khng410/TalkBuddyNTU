/** A block that is still running. The database's own copy of these two rules is usable(). */
export const isBlocked = (until: string | null | undefined): until is string => !!until && Date.parse(until) > Date.now();

/** May this account be used: not switched off by an admin, and not blocked now. */
export const isUsable = (p: { is_active: boolean; blocked_until: string | null }) => p.is_active && !isBlocked(p.blocked_until);
