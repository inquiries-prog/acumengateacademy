/**
 * Prepares a post's sanitised HTML (renderPostHtml) for the article page:
 * headings get ids so the contents list can link to them, and lists where
 * every point starts with a bold label ("Total vacancies: 25") are marked as
 * facts, so they can be set out as a neat table of details.
 */
export interface PostHeading {
  id: string;
  text: string;
}

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };
const plain = (html: string) =>
  html.replace(/<[^>]*>/g, "").replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (e) => ENTITIES[e]).trim();

const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0;

export function layoutPost(html: string): { html: string; headings: PostHeading[] } {
  const headings: PostHeading[] = [];
  const withIds = html.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/g, (whole, attrs: string, inner: string) => {
    const text = plain(inner);
    if (!text) return whole;
    const id = `part-${headings.length + 1}`;
    headings.push({ id, text });
    return `<h2 id="${id}"${attrs}>${inner}</h2>`;
  });

  const laidOut = withIds.replace(/<ul>((?:(?!<\/?[uo]l)[\s\S])*)<\/ul>/g, (whole, inner: string, at: number) => {
    const before = withIds.slice(0, at);
    const nested = count(before, /<li>/g) !== count(before, /<\/li>/g);
    const points = count(inner, /<li>/g);
    const labelled = count(inner, /<li>\s*(?:<p[^>]*>)?\s*<strong>[^<]{2,60}(?::\s*<\/strong>|<\/strong>\s*:)/g);
    return !nested && points >= 2 && labelled === points ? `<ul class="facts">${inner}</ul>` : whole;
  });
  return { html: laidOut, headings };
}
