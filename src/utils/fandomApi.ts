import { Article, ArticleSection } from '../types';

/** Which wiki backend to use when building API URLs. */
export type WikiSourceType = 'fandom' | 'wikipedia';

/**
 * Build the MediaWiki API base URL for the given domain and source type.
 * - Fandom: https://<domain>/api.php
 * - Wikipedia: https://<domain>/w/api.php
 */
function apiBase(domain: string, sourceType: WikiSourceType): string {
  return sourceType === 'wikipedia'
    ? `https://${domain}/w/api.php`
    : `https://${domain}/api.php`;
}

/**
 * Fetch and sanitize an article from a Fandom wiki or Wikipedia by title,
 * or pick a random page when no title is given.
 */
export async function fetchWikiArticle(
  title?: string,
  domain = 'avatar.fandom.com',
  sourceType: WikiSourceType = 'fandom',
  signal?: AbortSignal
): Promise<Article> {
  let targetTitle = title;
  let pageId = 'LIVE';
  const base = apiBase(domain, sourceType);

  // Step 1: If no title is specified, query a random page from namespace 0
  if (!targetTitle) {
    const randUrl = `${base}?action=query&list=random&rnnamespace=0&rnlimit=1&format=json&origin=*`;
    const randRes = await fetch(randUrl, { signal });
    if (!randRes.ok) throw new Error(`Failed to query ${domain}`);
    const randData = await randRes.json();
    const randomPage = randData.query?.random?.[0];

    if (!randomPage || !randomPage.title) {
      throw new Error("No page returned from random wiki query");
    }
    targetTitle = randomPage.title;
    pageId = String(randomPage.id || 'LIVE');
  }

  if (!targetTitle) {
    throw new Error("Article title is missing");
  }

  // Step 2: Fetch parsed HTML for target article
  const parseUrl = `${base}?action=parse&page=${encodeURIComponent(targetTitle)}&prop=text&redirects=1&format=json&origin=*`;
  const parseRes = await fetch(parseUrl, { signal });
  if (!parseRes.ok) throw new Error(`Failed to fetch article content for ${targetTitle}`);
  const parseData = await parseRes.json();

  if (parseData.error) {
    throw new Error(parseData.error.info || `Could not find article "${targetTitle}"`);
  }

  if (parseData.parse?.title) {
    targetTitle = parseData.parse.title;
  }

  const rawHtml = parseData.parse?.text?.['*'];
  if (!rawHtml) throw new Error("Article content was empty");

  // Step 3: DOM Parser & Sanitization
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');

  // Extract main article hero image before stripping infoboxes.
  // Wikipedia uses .infobox-image/.infobox img; Fandom uses .portable-infobox.
  let imageUrl: string | undefined = undefined;
  if (sourceType === 'wikipedia') {
    const imgCandidate = doc.querySelector<HTMLImageElement>('.infobox-image img, .infobox img, .thumb img');
    if (imgCandidate) {
      const src = imgCandidate.getAttribute('data-src') || imgCandidate.getAttribute('src') || '';
      if (src && !src.startsWith('data:')) imageUrl = src;
    }
  } else {
    // Fandom: prefer images explicitly marked data-relevant="1" (the article's actual portrait),
    // then fall back to any infobox image. This avoids picking up generic icon/badge images
    // (data-relevant="0") that appear first in wikis like Dragon Age.
    const fandomSelectors = [
      '.portable-infobox img[data-relevant="1"]',
      '.portable-infobox .pi-image-thumbnail',
      '.portable-infobox figure.pi-image img',
      '.portable-infobox img',
      '.infobox img',
      'figure.thumb img',
      '.thumbimage',
    ];
    let imgCandidate: HTMLImageElement | null = null;
    for (const sel of fandomSelectors) {
      imgCandidate = doc.querySelector<HTMLImageElement>(sel);
      // Skip base64 placeholders (lazy-load stubs)
      if (imgCandidate) {
        const candidateSrc = imgCandidate.getAttribute('src') || '';
        if (candidateSrc.startsWith('data:')) {
          imgCandidate = null;
          continue;
        }
        break;
      }
    }
    if (imgCandidate) {
      // Prefer src (already resolved) over data-src for Fandom article images
      const src = imgCandidate.getAttribute('src') || imgCandidate.getAttribute('data-src') || '';
      if (src && !src.startsWith('data:')) {
        imageUrl = src.replace(/\/scale-to-width-down\/\d+/, '/scale-to-width-down/600');
      }
    }
  }

  // Strip unwanted elements — Wikipedia adds a few extra noisy ones
  const stripSelectors = [
    '.portable-infobox', 'aside', '.navbox', '.toc', '#toc', '.mw-editsection',
    '.reference', 'figure', '.gallery', '.audio', 'table', 'script', 'style',
    '.license-description', '.page-footer', '.wds-dropdown', '.category-page__header',
    '.infobox', '.thumb', '.messagebox', '#icons', '.mw-empty-elt',
    // Wikipedia-specific noise
    '.hatnote', '.mw-references-wrap', '.refbegin', '.reflist',
    '.sistersitebox', '.noprint', '.mbox-small', '.ambox', '.tmbox',
    '.cmbox', '.ombox', '.fmbox', '.dmbox'
  ];
  stripSelectors.forEach(sel => doc.querySelectorAll(sel).forEach(el => el.remove()));

  const root = doc.querySelector('.mw-parser-output') || doc.body;

  // Extract sections & paragraphs (properly handling lead paragraphs rendered as loose inline nodes)
  const extractedSections: ArticleSection[] = [];
  let currentHeading: string | null = null;
  let currentParas: string[] = [];
  let inlineBuffer = '';

  const flushInlineBuffer = () => {
    const clean = inlineBuffer.trim().replace(/\s+/g, ' ');
    if (clean.length > 25) {
      currentParas.push(clean);
    }
    inlineBuffer = '';
  };

  const isInlineNode = (node: Node): boolean => {
    if (node.nodeType === Node.TEXT_NODE) return true;
    if (node.nodeType === Node.ELEMENT_NODE) {
      const tag = (node as Element).tagName.toUpperCase();
      return ['B', 'I', 'EM', 'STRONG', 'A', 'SPAN', 'SUB', 'SUP', 'SMALL', 'MARK', 'FONT', 'CODE'].includes(tag);
    }
    return false;
  };

  const isDiscardHeading = (heading: string): boolean => {
    return /^(references|see also|external links|site navigation|gallery|notes|contents)$/i.test(heading);
  };

  let skippingSection = false;
  const childNodes = Array.from(root.childNodes);

  for (const node of childNodes) {
    if (isInlineNode(node)) {
      if (!skippingSection) {
        inlineBuffer += (node.textContent || '') + ' ';
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      const tag = el.tagName.toUpperCase();

      if (tag === 'H2' || tag === 'H3') {
        if (!skippingSection) {
          flushInlineBuffer();
        } else {
          inlineBuffer = '';
        }
        const headingText = el.textContent?.replace(/\[edit\]/gi, '').trim() || '';

        if (isDiscardHeading(headingText)) {
          if (currentParas.length > 0) {
            extractedSections.push({ heading: currentHeading, paragraphs: [...currentParas] });
            currentParas = [];
          }
          currentHeading = null;
          skippingSection = true;
          continue;
        }

        skippingSection = false;
        if (currentParas.length > 0) {
          extractedSections.push({ heading: currentHeading, paragraphs: [...currentParas] });
          currentParas = [];
        }
        currentHeading = headingText;
      } else if (tag === 'P' || tag === 'BLOCKQUOTE') {
        if (skippingSection) continue;
        flushInlineBuffer();
        const cleanP = el.textContent?.trim().replace(/\s+/g, ' ') || '';
        if (cleanP.length > 25) {
          currentParas.push(cleanP);
        }
      } else if (tag === 'UL' || tag === 'OL') {
        if (skippingSection) continue;
        flushInlineBuffer();
        const lis = Array.from(el.children).filter(c => c.tagName.toUpperCase() === 'LI');
        lis.forEach(li => {
          const cleanLi = li.textContent?.trim().replace(/\s+/g, ' ') || '';
          if (cleanLi.length > 2) {
            currentParas.push('• ' + cleanLi);
          }
        });
      } else if (tag === 'DL') {
        if (skippingSection) continue;
        flushInlineBuffer();
        const dds = Array.from(el.children).filter(c => ['DD', 'DT'].includes(c.tagName.toUpperCase()));
        dds.forEach(dd => {
          const cleanDd = dd.textContent?.trim().replace(/\s+/g, ' ') || '';
          if (cleanDd.length > 3) {
            currentParas.push('• ' + cleanDd);
          }
        });
      } else if (tag === 'DIV' || tag === 'SECTION') {
        // If there's an inline buffer before this container, flush it when not skipping
        if (!skippingSection) {
          flushInlineBuffer();
        } else {
          inlineBuffer = '';
        }

        // Check if container has internal paragraphs, headings, or lists
        const internalNodes = el.querySelectorAll('p, h2, h3, ul, ol, dl, blockquote');
        if (internalNodes.length > 0) {
          internalNodes.forEach(inner => {
            const inTag = inner.tagName.toUpperCase();
            if (inTag === 'H2' || inTag === 'H3') {
              const hText = inner.textContent?.replace(/\[edit\]/gi, '').trim() || '';
              if (isDiscardHeading(hText)) {
                if (currentParas.length > 0) {
                  extractedSections.push({ heading: currentHeading, paragraphs: [...currentParas] });
                  currentParas = [];
                }
                currentHeading = null;
                skippingSection = true;
              } else {
                skippingSection = false;
                if (currentParas.length > 0) {
                  extractedSections.push({ heading: currentHeading, paragraphs: [...currentParas] });
                  currentParas = [];
                }
                currentHeading = hText;
              }
            } else if (skippingSection) {
              return;
            } else if (inTag === 'P' || inTag === 'BLOCKQUOTE') {
              const cleanP = inner.textContent?.trim().replace(/\s+/g, ' ') || '';
              if (cleanP.length > 20) {
                currentParas.push(cleanP);
              }
            } else if (inTag === 'UL' || inTag === 'OL') {
              // Avoid duplicate parsing if nested inside another list
              if (inner.parentElement?.closest('ul, ol')) return;
              const lis = Array.from(inner.children).filter(c => c.tagName.toUpperCase() === 'LI');
              lis.forEach(li => {
                const cleanLi = li.textContent?.trim().replace(/\s+/g, ' ') || '';
                if (cleanLi.length > 2) {
                  currentParas.push('• ' + cleanLi);
                }
              });
            } else if (inTag === 'DL') {
              const dds = Array.from(inner.children).filter(c => ['DD', 'DT'].includes(c.tagName.toUpperCase()));
              dds.forEach(dd => {
                const cleanDd = dd.textContent?.trim().replace(/\s+/g, ' ') || '';
                if (cleanDd.length > 3) {
                  currentParas.push('• ' + cleanDd);
                }
              });
            }
          });
        } else if (!skippingSection) {
          const cleanDiv = el.textContent?.trim().replace(/\s+/g, ' ') || '';
          if (cleanDiv.length > 35) {
            currentParas.push(cleanDiv);
          }
        }
      }
    }
  }

  // Flush any remaining inline text
  if (!skippingSection) {
    flushInlineBuffer();
  }

  if (currentParas.length > 0) {
    extractedSections.push({ heading: currentHeading, paragraphs: [...currentParas] });
  }

  if (extractedSections.length === 0 || extractedSections.flatMap(s => s.paragraphs).length === 0) {
    throw new Error("Article too short or contains no readable text");
  }

  // Clean title: remove only trailing parenthetical disambiguations like "(character)" or "(location)"
  const finalTitle = parseData.parse?.title?.replace(/\s*\([^)]*\)\s*$/, '').trim() || targetTitle;
  const uniquePageId = String(parseData.parse?.pageid || finalTitle.toLowerCase().replace(/[^a-z0-9]/g, '_'));

  return {
    id: `${domain}_${uniquePageId}`,
    title: finalTitle,
    sections: extractedSections,
    imageUrl
  };
}

/** Backward-compatible alias: fetch a random article from a Fandom or Wikipedia domain. */
export const fetchRandomWikiArticle = (domain?: string, sourceType?: WikiSourceType, signal?: AbortSignal) =>
  fetchWikiArticle(undefined, domain, sourceType, signal);
