/** Names shown for community spaces. "Hobbies" is the client's own name for that space; the id underneath, and the rule that keeps it off accounts under 18, never change. */
const RENAMED: Record<string, string> = { 'sex-pleasure': 'Hobbies' };
const KNOWN: Record<string, string> = {
  menstruation: 'Menstruation', taboo: 'Taboo', 'pcos-hormones': 'PCOS & hormones', 'mental-health': 'Mental health & feelings', relationships: 'Relationships',
  'pregnancy-postpartum': 'Pregnancy & postpartum', 'body-image': 'Body image & self-care', random: 'Random / off-topic',
};
export const tagLabel = (id: string, fallback?: string) => RENAMED[id] ?? fallback ?? KNOWN[id] ?? id;

/** Spaces about periods, pregnancy and hormones are not shown to someone they cannot apply to. */
const CYCLES = ['menstruation', 'pregnancy-postpartum', 'pcos-hormones'];
export const tagsFor = <T extends { id: string }>(tags: T[], cycles: boolean) => (cycles ? tags : tags.filter((t) => !CYCLES.includes(t.id)));
export const postFits = (post: { tags: string[]; isMine?: boolean }, cycles: boolean) => cycles || !!post.isMine || !post.tags.some((t) => CYCLES.includes(t));
