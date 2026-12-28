/**
 * Inside CrazyGames, whose players are 13 and older and which turns down
 * children's content, the game leaves out Toddler Mode. It is the same build.
 */
export const isPortal = (host: string, referrer = ''): boolean => {
  const known = /(^|\.)crazygames\.[a-z.]+$/;
  if (known.test(host)) return true;
  try {
    return known.test(new URL(referrer).hostname);
  } catch {
    return false;
  }
};
