import { IMetadataService } from '../domain/services/IMetadataService';
import { UrlMetadata } from '../domain/value-objects/UrlMetadata';
import { URL } from '../domain/value-objects/URL';
import { Result, ok, err } from '../../../shared/core/Result';
import {
  mapCitoidUrlType,
  CitoidUrlTypes,
} from './mappers/CitoidUrlTypeMapper';
import { fetchWithTimeout } from 'src/modules/atproto/infrastructure/services/timeoutFetch';

interface CitoidCreator {
  firstName?: string;
  lastName?: string;
  creatorType?: string;
  name?: string; // For single-field names (organizations)
}

interface CitoidTag {
  tag: string;
  type?: number;
}

interface CitoidResponse {
  key?: string;
  version?: number;
  itemType?: string;
  creators?: CitoidCreator[];
  tags?: CitoidTag[];
  title?: string;
  date?: string;
  url?: string;
  abstractNote?: string;
  publicationTitle?: string;
  language?: string;
  libraryCatalog?: string;
  accessDate?: string;
  repository?: string;
  archiveID?: string;
  DOI?: string;
  extra?: string;
  websiteTitle?: string;
  blogTitle?: string;
  forumTitle?: string;
  websiteType?: string;
  medium?: string;
  artworkSize?: string;
  runningTime?: string;
  ISBN?: string;
  ISSN?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  edition?: string;
  series?: string;
  seriesNumber?: string;
  place?: string;
  publisher?: string;
  institution?: string;
  university?: string;
  conferenceName?: string;
  proceedingsTitle?: string;
  meetingName?: string;
  reportType?: string;
  reportNumber?: string;
  type?: string;
  // Additional fields from the schema
  numPages?: string;
  numberOfVolumes?: string;
  archive?: string;
  archiveLocation?: string;
  callNumber?: string;
  rights?: string;
  shortTitle?: string;
  artworkMedium?: string;
  audioRecordingFormat?: string;
  seriesTitle?: string;
  label?: string;
  videoRecordingFormat?: string;
  genre?: string;
  distributor?: string;
  studio?: string;
  network?: string;
  episodeNumber?: string;
  programTitle?: string;
  billNumber?: string;
  code?: string;
  codeVolume?: string;
  section?: string;
  codePages?: string;
  legislativeBody?: string;
  session?: string;
  history?: string;
  bookTitle?: string;
  caseName?: string;
  court?: string;
  dateDecided?: string;
  docketNumber?: string;
  reporter?: string;
  reporterVolume?: string;
  firstPage?: string;
  dictionaryTitle?: string;
  encyclopediaTitle?: string;
  subject?: string;
  letterType?: string;
  interviewMedium?: string;
  journalAbbreviation?: string;
  seriesText?: string;
  manuscriptType?: string;
  mapType?: string;
  scale?: string;
  postType?: string;
  committee?: string;
  documentNumber?: string;
  patentNumber?: string;
  filingDate?: string;
  applicationNumber?: string;
  priorityNumbers?: string;
  issueDate?: string;
  references?: string;
  legalStatus?: string;
  assignee?: string;
  issuingAuthority?: string;
  country?: string;
  presentationType?: string;
  thesisType?: string;
  identifier?: string;
  versionNumber?: string;
  repositoryLocation?: string;
  format?: string;
  citationKey?: string;
  audioFileType?: string;
  programmingLanguage?: string;
  system?: string;
  company?: string;
  status?: string;
  nameOfAct?: string;
  publicLawNumber?: string;
  codeNumber?: string;
  dateEnacted?: string;
  organization?: string;
  number?: string;
}

interface CitoidErrorResponse {
  Error: string;
}

export class CitoidMetadataService implements IMetadataService {
  private static readonly PUBLIC_BASE_URL =
    'https://en.wikipedia.org/api/rest_v1/data/citation/zotero/';
  private readonly headers = {
    accept: 'application/json; charset=utf-8;',
  };

  // The private Citoid endpoint is a Lambda behind API Gateway, which kills
  // hung integrations at ~29s (2026-12-29 Sentry: p75 ~2.9s, p95 up to 29s).
  // Bound well under that so a cold/hung invocation fails fast instead of
  // holding slow-mode metadata callers (card save, event handlers) open.
  private static readonly FETCH_TIMEOUT_MS = 10_000;

  constructor(
    private readonly baseUrl: string,
    private readonly apiKey: string,
  ) {}

  private get usePublicFallback(): boolean {
    return !this.baseUrl || !this.apiKey;
  }

  async fetchMetadata(url: URL): Promise<Result<UrlMetadata>> {
    try {
      const response = this.usePublicFallback
        ? await fetchWithTimeout(
            CitoidMetadataService.PUBLIC_BASE_URL +
              encodeURIComponent(url.value),
            {
              method: 'GET',
              headers: this.headers,
            },
            CitoidMetadataService.FETCH_TIMEOUT_MS,
          )
        : await fetchWithTimeout(
            this.baseUrl,
            {
              method: 'POST',
              headers: {
                'x-api-key': this.apiKey,
                'Content-Type': 'text/plain',
              },
              body: url.value,
            },
            CitoidMetadataService.FETCH_TIMEOUT_MS,
          );

      if (!response.ok) {
        return err(
          new Error(
            `Citoid API request failed with status ${response.status} and message: ${response.statusText}`,
          ),
        );
      }

      const data = (await response.json()) as any;

      // Check if the response is an error
      if (data && typeof data === 'object' && 'Error' in data) {
        const errorResponse = data as CitoidErrorResponse;
        return err(new Error(`Citoid service error: ${errorResponse.Error}`));
      }

      // Check if it's an array response
      if (!Array.isArray(data) || data.length === 0) {
        return err(new Error('No metadata found for the given URL'));
      }

      // Use the first result
      const citoidData = data[0] as CitoidResponse;
      if (!citoidData || !citoidData.itemType) {
        return err(new Error('Invalid metadata format from Citoid'));
      }

      // Extract author from creators array - prioritize 'author' type creators
      const author = this.extractPrimaryAuthor(citoidData.creators);

      // Determine site name from various possible fields
      const siteName = this.determineSiteName(citoidData);

      // Parse published date - try specific date fields first based on item type
      const publishedDate = this.extractPublishedDate(citoidData);

      const metadataResult = UrlMetadata.create({
        url: url.value,
        title: citoidData.title,
        description: citoidData.abstractNote,
        author,
        publishedDate,
        siteName,
        type: mapCitoidUrlType(citoidData.itemType),
        doi: citoidData.DOI,
        isbn: citoidData.ISBN,
      });

      return metadataResult;
    } catch (error) {
      return err(
        new Error(
          `Failed to fetch metadata from Citoid: ${error instanceof Error ? error.message : 'Unknown error'}`,
        ),
      );
    }
  }

  async isAvailable(): Promise<boolean> {
    try {
      const base = this.usePublicFallback
        ? CitoidMetadataService.PUBLIC_BASE_URL
        : this.baseUrl;
      const testUrl = base + encodeURIComponent('https://example.com');
      const response = await fetch(testUrl, {
        method: 'HEAD',
        headers: this.headers,
      });

      // Service is available if we get any response (even 4xx errors are fine)
      return response.status < 500;
    } catch {
      return false;
    }
  }

  private extractPrimaryAuthor(creators?: CitoidCreator[]): string | undefined {
    if (!creators || creators.length === 0) {
      return undefined;
    }

    // First, try to find a creator with type 'author'
    const authorCreator = creators.find(
      (creator) => creator.creatorType === 'author',
    );

    if (authorCreator) {
      return this.formatAuthor(authorCreator);
    }

    // If no 'author' type, try other primary creator types in order of preference
    // Based on the Zotero schema, these are the most common primary creator types
    const primaryTypes = [
      'artist', // artwork
      'performer', // audioRecording
      'director', // film, tvBroadcast, radioBroadcast, videoRecording
      'podcaster', // podcast
      'cartographer', // map
      'programmer', // computerProgram
      'presenter', // presentation
      'sponsor', // bill
      'inventor', // patent
      'interviewee', // interview
      'bookAuthor', // bookSection
      'editor', // various types
      'contributor', // fallback for many types
    ];

    for (const type of primaryTypes) {
      const creator = creators.find((c) => c.creatorType === type);
      if (creator) {
        return this.formatAuthor(creator);
      }
    }

    // Fall back to the first creator
    return this.formatAuthor(creators[0]!);
  }

  private formatAuthor(creator: CitoidCreator): string {
    const { firstName, lastName, name } = creator;

    // Handle single-field names (typically organizations)
    if (name) {
      return name;
    }

    // Handle two-field names
    if (firstName && lastName) {
      return `${firstName} ${lastName}`;
    } else if (lastName) {
      return lastName;
    } else if (firstName) {
      return firstName;
    }

    return '';
  }

  private determineSiteName(data: CitoidResponse): string | undefined {
    // Determine site name based on item type for better accuracy
    const itemType = data.itemType;

    // Type-specific site name logic based on Zotero schema
    switch (itemType) {
      case CitoidUrlTypes.JOURNAL_ARTICLE:
      case CitoidUrlTypes.MAGAZINE_ARTICLE:
      case CitoidUrlTypes.NEWSPAPER_ARTICLE:
        return data.publicationTitle || data.publisher;

      case CitoidUrlTypes.BLOG_POST:
        return data.blogTitle || data.websiteTitle;

      case CitoidUrlTypes.FORUM_POST:
        return data.forumTitle;

      case CitoidUrlTypes.WEBPAGE:
        return data.websiteTitle;

      case CitoidUrlTypes.BOOK:
      case CitoidUrlTypes.BOOK_SECTION:
        return data.publisher || data.series;

      case CitoidUrlTypes.CONFERENCE_PAPER:
        return data.proceedingsTitle || data.conferenceName || data.publisher;

      case CitoidUrlTypes.THESIS:
        return data.university || data.institution;

      case CitoidUrlTypes.REPORT:
        return data.institution || data.publisher;

      case CitoidUrlTypes.DATASET:
      case CitoidUrlTypes.PREPRINT:
        return data.repository || data.institution;

      case CitoidUrlTypes.PODCAST:
        return data.seriesTitle || data.network;

      case CitoidUrlTypes.TV_BROADCAST:
      case CitoidUrlTypes.RADIO_BROADCAST:
        return data.network || data.programTitle;

      case CitoidUrlTypes.FILM:
      case CitoidUrlTypes.VIDEO_RECORDING:
        return data.distributor || data.studio;

      case CitoidUrlTypes.AUDIO_RECORDING:
        return data.label || data.publisher;

      default:
        // Fallback to general logic for other types
        return (
          data.publicationTitle ||
          data.websiteTitle ||
          data.blogTitle ||
          data.forumTitle ||
          data.repository ||
          data.libraryCatalog ||
          data.institution ||
          data.university ||
          data.publisher
        );
    }
  }

  private extractPublishedDate(data: CitoidResponse): Date | undefined {
    // Try type-specific date fields first, then fall back to general 'date' field
    const itemType = data.itemType;

    let dateString: string | undefined;

    switch (itemType) {
      case CitoidUrlTypes.CASE:
        dateString = data.dateDecided || data.date;
        break;
      case CitoidUrlTypes.STATUTE:
        dateString = data.dateEnacted || data.date;
        break;
      case CitoidUrlTypes.PATENT:
        dateString = data.issueDate || data.filingDate || data.date;
        break;
      default:
        dateString = data.date;
        break;
    }

    return dateString ? this.parseDate(dateString) : undefined;
  }

  private parseDate(dateString: string): Date | undefined {
    try {
      // Handle various date formats common in Citoid responses

      // ISO date format (YYYY-MM-DD)
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        const parsed = new Date(dateString + 'T00:00:00.000Z');
        if (!isNaN(parsed.getTime())) {
          return parsed;
        }
      }

      // ISO datetime format (YYYY-MM-DDTHH:mm:ss.sssZ)
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(dateString)) {
        const parsed = new Date(dateString);
        if (!isNaN(parsed.getTime())) {
          return parsed;
        }
      }

      // Year only (YYYY)
      if (/^\d{4}$/.test(dateString)) {
        const parsed = new Date(`${dateString}-01-01T00:00:00.000Z`);
        if (!isNaN(parsed.getTime())) {
          return parsed;
        }
      }

      // Month and year (YYYY-MM)
      if (/^\d{4}-\d{2}$/.test(dateString)) {
        const parsed = new Date(`${dateString}-01T00:00:00.000Z`);
        if (!isNaN(parsed.getTime())) {
          return parsed;
        }
      }

      // Try to parse the date string as-is for other formats
      const parsed = new Date(dateString);

      // Check if the date is valid
      if (isNaN(parsed.getTime())) {
        return undefined;
      }

      return parsed;
    } catch {
      return undefined;
    }
  }
}
