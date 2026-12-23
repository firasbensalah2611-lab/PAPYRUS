/** Public address of an uploaded photo or logo. Paths starting with "/" are files shipped with the site. */
export const mediaUrl = (path: string | null | undefined) => (!path ? null : path.startsWith("/") ? path : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${path}`);
