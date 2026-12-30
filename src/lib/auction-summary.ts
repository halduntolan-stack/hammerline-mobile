/**
 * One readable sentence or two for the auction card, taken from the house's own description.
 * Headings on their own line ("Auction Highlights") and blank lines are skipped, and a paragraph that
 * introduces the sale is preferred to a term such as "Shipping Quoted by Destination: ...".
 * Nothing is rewritten: the text shown is the house's text.
 */
export function auctionSummary(description?: string | null): string {
  const lines = String(description ?? '')
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const isHeading = (line: string) => line.length <= 48 && !/[.!?…]$/.test(line);
  const isTerm = (line: string) => /^[^.!?:]{1,70}:(\s|$)/.test(line);
  const text = lines.filter((line) => !isHeading(line));
  return text.find((line) => line.length >= 60 && !isTerm(line)) ?? text.find((line) => !isTerm(line)) ?? text[0] ?? lines.join(' ');
}
