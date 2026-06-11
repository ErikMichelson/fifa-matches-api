// SPDX-FileCopyrightText: 2026 Erik Michelson
// SPDX-License-Identifier: MIT

import type { MatchesAPIResponse, Match } from "./types.ts";

const BASE_URL = "https://api.fifa.com/api/v3/calendar/matches";
const DEFAULT_SEASON_ID = "285023";
const DEFAULT_MATCH_COUNT = 104;
const DEFAULT_CACHE_TTL_SECONDS = 120;

/**
 * Supported language codes for API responses.
 */
export type SupportedLanguage =
  | "en"
  | "fr"
  | "es"
  | "de"
  | "pt"
  | "it"
  | "ar"
  | "zh"
  | "ja"
  | "ko"
  | "ru";

/**
 * Configuration options for the FifaMatchesClient constructor.
 */
export interface FifaMatchesClientOptions {
  /** Language code for API responses (default: "en") */
  language?: SupportedLanguage;
  /** FIFA season ID (default: "285023" for World Cup 2026) */
  seasonId?: string;
  /** Maximum number of matches to fetch per request (default: 104) */
  count?: number;
  /** Cache time-to-live in seconds (default: 120) */
  cacheTTL?: number;
  /** Whether to fetch data automatically on instantiation (default: true) */
  autoFetch?: boolean;
}

interface CacheEntry {
  data: Match[];
  timestamp: number;
}

/**
 * Client for fetching and caching FIFA World Cup match data.
 *
 * Provides methods to retrieve matches by various filters (group, team, stage, etc.)
 * with automatic caching and cache refresh based on TTL.
 *
 * @example
 * ```typescript
 * const client = new FifaMatchesClient({ language: 'en', cacheTTL: 120 });
 * await client.ready();
 * const matches = await client.getAllMatches();
 * ```
 */
export class FifaMatchesClient {
  private readonly baseUrl: string;
  private readonly language: string;
  private readonly seasonId: string;
  private readonly count: number;
  private readonly cacheTTL: number;
  private cache: CacheEntry | null = null;
  private refreshPromise: Promise<void> | null = null;

  /**
   * Creates a new FifaMatchesClient instance.
   *
   * @param options - Configuration options for the client
   * @throws {Error} If count is less than 1
   * @throws {Error} If cacheTTL is negative
   *
   * @example
   * ```typescript
   * // Default options - fetches immediately
   * const client = new FifaMatchesClient();
   *
   * // Custom options
   * const client = new FifaMatchesClient({
   *   language: 'es',
   *   cacheTTL: 300,
   *   autoFetch: false
   * });
   * ```
   */
  constructor(options: FifaMatchesClientOptions = {}) {
    this.baseUrl = BASE_URL;
    this.language = options.language ?? "en";
    this.seasonId = options.seasonId ?? DEFAULT_SEASON_ID;
    this.count = options.count ?? DEFAULT_MATCH_COUNT;
    this.cacheTTL = (options.cacheTTL ?? DEFAULT_CACHE_TTL_SECONDS) * 1000;

    if (this.count < 1) {
      throw new Error("count needs to be at least 1");
    }
    if (this.cacheTTL < 0) {
      throw new Error("cacheTTL needs to be positive");
    }

    const autoFetch = options.autoFetch ?? true;
    if (autoFetch) {
      this.refreshPromise = this.refresh();
    }
  }

  /**
   * Waits for the initial data fetch to complete.
   *
   * Call this after creating the client to ensure data is available before
   * calling other methods. Only needed when autoFetch is true (default).
   *
   * @returns Promise that resolves when initial data is loaded
   */
  async ready(): Promise<void> {
    if (this.refreshPromise) {
      await this.refreshPromise;
    }
  }

  /**
   * Manually refreshes the cached match data from the API.
   *
   * Use this to force an immediate update of the cache, regardless of TTL.
   *
   * @returns Promise that resolves when the cache is updated
   * @throws {Error} If the API request fails
   */
  async refresh(): Promise<void> {
    const data = await this.fetchAllMatches();
    this.cache = {
      data,
      timestamp: Date.now(),
    };
    this.refreshPromise = null;
  }

  private async ensureFreshCache(): Promise<Match[]> {
    await this.ready();
    if (!this.cache || Date.now() - this.cache.timestamp > this.cacheTTL) {
      await this.refresh();
    }
    return this.cache!.data;
  }

  private async fetchAllMatches(): Promise<Match[]> {
    const allMatches: Match[] = [];
    let continuationToken: string | null = null;

    do {
      const url = new URL(this.baseUrl);
      url.searchParams.set("language", this.language);
      url.searchParams.set("count", String(this.count));
      url.searchParams.set("idSeason", this.seasonId);
      if (continuationToken) {
        url.searchParams.set("continuationToken", continuationToken);
      }

      const response = await fetch(url.toString(), {
        headers: {
          Accept: "application/json",
          "User-Agent":
            "fifa-matches-api/1.0.0 (+https://github.com/ErikMichelson/fifa-matches-api)",
        },
      });

      if (!response.ok) {
        throw new Error(`FIFA API request failed: ${response.status} ${response.statusText}`);
      }

      const data = (await response.json()) as MatchesAPIResponse;
      allMatches.push(...data.Results);
      continuationToken = data.ContinuationToken;
    } while (continuationToken);

    return allMatches;
  }

  /**
   * Retrieves all matches from the cache.
   *
   * Automatically refreshes the cache if it has expired based on the TTL.
   *
   * @returns Promise resolving to an array of all matches
   * @throws {Error} If the API request fails during cache refresh
   */
  async getAllMatches(): Promise<Match[]> {
    return await this.ensureFreshCache();
  }

  /**
   * Retrieves a specific match by its unique ID.
   *
   * @param matchId - The unique match identifier (e.g., "400123456")
   * @returns Promise resolving to the match, or undefined if not found
   * @throws {Error} If the API request fails during cache refresh
   */
  async getMatch(matchId: string): Promise<Match | undefined> {
    const matches = await this.ensureFreshCache();
    return matches.find((m) => m.IdMatch === matchId);
  }

  /**
   * Retrieves a specific match by its sequential match number.
   *
   * @param matchNumber - The match number (1-104 for World Cup 2026)
   * @returns Promise resolving to the match, or undefined if not found
   * @throws {Error} If the API request fails during cache refresh
   */
  async getMatchByNumber(matchNumber: number): Promise<Match | undefined> {
    const matches = await this.ensureFreshCache();
    return matches.find((m) => m.MatchNumber === matchNumber);
  }

  /**
   * Retrieves all matches in a specific group.
   *
   * @param groupName - The group name (e.g., "Group A", "Group B")
   * @returns Promise resolving to an array of matches in the group
   * @throws {Error} If the API request fails during cache refresh
   */
  async getGroupMatches(groupName: string): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    return matches.filter((m) => m.GroupName.some((g) => g.Description === groupName));
  }

  /**
   * Retrieves all knockout stage matches (Round of 32, Round of 16, Quarter-finals, etc.).
   *
   * @returns Promise resolving to an array of knockout matches
   * @throws {Error} If the API request fails during cache refresh
   */
  async getKnockoutMatches(): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    return matches.filter((m) => m.IdGroup === null);
  }

  /**
   * Retrieves all matches in a specific stage.
   *
   * @param stageName - The stage name (e.g., "First Stage", "Round of 16", "Final")
   * @returns Promise resolving to an array of matches in the stage
   * @throws {Error} If the API request fails during cache refresh
   */
  async getMatchesByStage(stageName: string): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    return matches.filter((m) => m.StageName.some((s) => s.Description === stageName));
  }

  /**
   * Retrieves all matches involving a specific team.
   *
   * @param teamAbbreviation - The team's 3-letter FIFA abbreviation (e.g., "MEX", "USA", "BRA")
   * @returns Promise resolving to an array of matches for the team
   * @throws {Error} If the API request fails during cache refresh
   */
  async getTeamMatches(teamAbbreviation: string): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    return matches.filter(
      (m) => m.Home?.Abbreviation === teamAbbreviation || m.Away?.Abbreviation === teamAbbreviation,
    );
  }

  /**
   * Retrieves all matches that have not yet started.
   *
   * @returns Promise resolving to an array of upcoming matches
   * @throws {Error} If the API request fails during cache refresh
   */
  async getUpcomingMatches(): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    const now = new Date();
    return matches.filter((m) => new Date(m.Date) > now);
  }

  /**
   * Retrieves all matches that have already finished.
   *
   * @returns Promise resolving to an array of completed matches
   * @throws {Error} If the API request fails during cache refresh
   */
  async getCompletedMatches(): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    const now = new Date();
    return matches.filter((m) => new Date(m.Date) <= now);
  }

  /**
   * Retrieves all matches at a specific stadium.
   *
   * @param stadiumName - The stadium name (case-insensitive partial match)
   * @returns Promise resolving to an array of matches at the stadium
   * @throws {Error} If the API request fails during cache refresh
   */
  async getMatchesAtStadium(stadiumName: string): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    return matches.filter((m) =>
      m.Stadium.Name.some((n) => n.Description.toLowerCase().includes(stadiumName.toLowerCase())),
    );
  }

  /**
   * Retrieves all matches in a specific city.
   *
   * @param cityName - The city name (case-insensitive partial match)
   * @returns Promise resolving to an array of matches in the city
   * @throws {Error} If the API request fails during cache refresh
   */
  async getMatchesInCity(cityName: string): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    return matches.filter((m) =>
      m.Stadium.CityName.some((n) => n.Description.toLowerCase().includes(cityName.toLowerCase())),
    );
  }

  /**
   * Retrieves all matches in a specific country.
   *
   * @param countryCode - The 3-letter FIFA country code (e.g., "USA", "MEX", "CAN")
   * @returns Promise resolving to an array of matches in the country
   * @throws {Error} If the API request fails during cache refresh
   */
  async getMatchesInCountry(countryCode: string): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    return matches.filter((m) => m.Stadium.IdCountry === countryCode.toUpperCase());
  }

  /**
   * Gets the timestamp of when the cache was last updated.
   *
   * @returns The cache timestamp, or null if no data has been fetched yet
   */
  getCacheTimestamp(): Date | null {
    return this.cache ? new Date(this.cache.timestamp) : null;
  }

  /**
   * Checks whether the cache has expired based on the TTL.
   *
   * @returns true if the cache is expired or no data has been fetched, false otherwise
   */
  isCacheExpired(): boolean {
    return this.cache ? Date.now() - this.cache.timestamp > this.cacheTTL : true;
  }

  /**
   * Extracts a localized string value from an array of localized strings.
   *
   * @param localizedStrings - Array of localized string objects with Locale and Description
   * @param locale - Optional locale to match (e.g., "en", "en-GB"). Falls back to first entry if not found.
   * @returns The localized string value, or empty string if the array is empty
   *
   * @example
   * ```typescript
   * const teamName = FifaMatchesClient.getLocalizedValue(match.Home.TeamName);
   * const spanishName = FifaMatchesClient.getLocalizedValue(match.Home.TeamName, "es");
   * ```
   */
  static getLocalizedValue(
    localizedStrings: { Locale: string; Description: string }[],
    locale?: string,
  ): string {
    if (localizedStrings.length === 0) return "";
    if (locale) {
      const match = localizedStrings.find((l) => l.Locale === locale);
      if (match) return match.Description;
    }
    return localizedStrings[0].Description;
  }
}
