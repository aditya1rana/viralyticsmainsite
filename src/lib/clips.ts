/** The most clip links one paste can hold, the same as the Discord bot's submit box. */
export const MAX_CLIPS_PER_PASTE = 100;

/** The links in a pasted block: one per line (spaces and commas between links work too). */
export const splitLinks = (text: string) => text.split(/[\s,]+/).filter((s) => s.length > 0);

/** What a clip submission reports back: how many went in, and each link that didn't with its reason. */
export type SubmitClipsData = { submitted: number; failed: { url: string; error: string }[] };
