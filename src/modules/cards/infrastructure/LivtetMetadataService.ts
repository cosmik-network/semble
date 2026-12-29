import { IMetadataService } from '../domain/services/IMetadataService';
import { UrlMetadata } from '../domain/value-objects/UrlMetadata';
import { URL } from '../domain/value-objects/URL';
import { Result, ok, err } from '../../../shared/core/Result';
import { fetchWithTimeout } from 'src/modules/atproto/infrastructure/services/timeoutFetch';

/**
 * Metadata for livtet.com URLs, fetched directly from the page HTML.
 *
 * Livtet (a bookmark-manager app integrating the public API) polls semble
 * with its own book/library URLs. Sending those through iframely produced
 * the majority of a billing period's iframely calls and errors — their
 * origin even rate-limited iframely's fetches (2026-12-29 analytics: 43K+
 * calls, ~56% error ratio, quota blown to 249%). Their pages are readable
 * HTML as far as title/meta tags go, so we fetch them ourselves under a
 * strict sub-second budget and never spend iframely/citoid quota on them
 * (wired as an `exclusive` override in the composite).
 *
 * A page with no extractable title AND no description counts as a failure —
 * callers negative-cache it, so an SPA-only page stops being re-fetched.
 */
export class LivtetMetadataService implements IMetadataService {
  // Sub-second by design: this service sits on request paths whose overall
  // metadata budget is 1s (SearchService.fetchQueryMetadata).
  private static readonly FETCH_TIMEOUT_MS = 900;
  // Titles and meta tags live in <head>; anything past this is ignored.
  private static readonly MAX_HTML_BYTES = 200_000;

  /** True for livtet.com and any *.livtet.com host. */
  static canHandle(urlValue: string): boolean {
    try {
      const host = new globalThis.URL(urlValue).hostname.toLowerCase();
      return host === 'livtet.com' || host.endsWith('.livtet.com');
    } catch {
      return false;
    }
  }

  async fetchMetadata(url: URL): Promise<Result<UrlMetadata>> {
    try {
      const response = await fetchWithTimeout(
        url.value,
        {
          method: 'GET',
          headers: { accept: 'text/html,application/xhtml+xml' },
          redirect: 'follow',
        },
        LivtetMetadataService.FETCH_TIMEOUT_MS,
      );

      if (!response.ok) {
        return err(
          new Error(
            `Livtet page fetch failed with status ${response.status}`,
          ),
        );
      }

      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('html')) {
        return err(
          new Error(
            `Livtet page returned non-HTML content-type: ${contentType || 'unknown'}`,
          ),
        );
      }

      const html = (await response.text()).slice(
        0,
        LivtetMetadataService.MAX_HTML_BYTES,
      );

      const title =
        LivtetMetadataService.extractTag(html, 'title') ??
        LivtetMetadataService.extractMeta(html, 'property', 'og:title');
      const description =
        LivtetMetadataService.extractMeta(html, 'name', 'description') ??
        LivtetMetadataService.extractMeta(html, 'property', 'og:description');
      const imageUrl = LivtetMetadataService.extractMeta(
        html,
        'property',
        'og:image',
      );

      if (!title && !description) {
        return err(
          new Error(
            'Livtet page has no extractable title or description (client-rendered?)',
          ),
        );
      }

      const metadataResult = UrlMetadata.create({
        url: url.value,
        title,
        description,
        imageUrl,
        siteName: 'Livtet',
        retrievedAt: new Date(),
      });
      if (metadataResult.isErr()) {
        return err(metadataResult.error);
      }
      return ok(metadataResult.value);
    } catch (error) {
      return err(
        new Error(
          `Livtet page fetch error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        ),
      );
    }
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }

  /** Inner text of the first <tag>…</tag> pair, entities decoded. */
  private static extractTag(
    html: string,
    tag: string,
  ): string | undefined {
    const match = html.match(
      new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'),
    );
    if (!match) return undefined;
    const text = LivtetMetadataService.decodeEntities(match[1]!.trim());
    return text.length > 0 ? text.slice(0, 500) : undefined;
  }

  /**
   * Content attribute of the first <meta> tag whose `key` attribute
   * (name= or property=) equals `value`, in either attribute order.
   */
  private static extractMeta(
    html: string,
    key: 'name' | 'property',
    value: string,
  ): string | undefined {
    const tagRe = /<meta\b[^>]*>/gi;
    const keyRe = new RegExp(`${key}\\s*=\\s*["']([^"']*)["']`, 'i');
    const contentRe = /content\s*=\s*["']([^"']*)["']/i;
    let tag: RegExpExecArray | null;
    while ((tag = tagRe.exec(html)) !== null) {
      const keyMatch = tag[0]!.match(keyRe);
      if (!keyMatch || keyMatch[1]!.toLowerCase() !== value.toLowerCase()) {
        continue;
      }
      const contentMatch = tag[0]!.match(contentRe);
      if (contentMatch?.[1]) {
        const text = LivtetMetadataService.decodeEntities(
          contentMatch[1].trim(),
        );
        if (text.length > 0) return text.slice(0, 500);
      }
    }
    return undefined;
  }

  private static decodeEntities(text: string): string {
    return text
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
  }
}
