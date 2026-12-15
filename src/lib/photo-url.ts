/** Where a photo is served from; the time in the address makes a new photo replace the cached old one. */
export const photoUrl = (userId: string, updatedAt: string) => `/api/photo/${userId}?v=${Date.parse(updatedAt)}`;
