// SPDX-FileCopyrightText: 2026 Erik Michelson
// SPDX-License-Identifier: MIT

import type { MatchesAPIResponse, Match } from "./types.ts";

const BASE_URL = "https://api.fifa.com/api/v3/calendar/matches";
const DEFAULT_SEASON_ID = "285023";
const DEFAULT_MATCH_COUNT = 104;
const DEFAULT_CACHE_TTL_SECONDS = 120;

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

export interface FifaMatchesClientOptions {
  language?: SupportedLanguage;
  seasonId?: string;
  count?: number;
  cacheTTL?: number;
  autoFetch?: boolean;
}

interface CacheEntry {
  data: Match[];
  timestamp: number;
}

export class FifaMatchesClient {
  private readonly baseUrl: string;
  private readonly language: string;
  private readonly seasonId: string;
  private readonly count: number;
  private readonly cacheTTL: number;
  private cache: CacheEntry | null = null;
  private refreshPromise: Promise<void> | null = null;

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

  async ready(): Promise<void> {
    if (this.refreshPromise) {
      await this.refreshPromise;
    }
  }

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

  async getAllMatches(): Promise<Match[]> {
    return await this.ensureFreshCache();
  }

  async getMatch(matchId: string): Promise<Match | undefined> {
    const matches = await this.ensureFreshCache();
    return matches.find((m) => m.IdMatch === matchId);
  }

  async getMatchByNumber(matchNumber: number): Promise<Match | undefined> {
    const matches = await this.ensureFreshCache();
    return matches.find((m) => m.MatchNumber === matchNumber);
  }

  async getGroupMatches(groupName: string): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    return matches.filter((m) => m.GroupName.some((g) => g.Description === groupName));
  }

  async getKnockoutMatches(): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    return matches.filter((m) => m.IdGroup === null);
  }

  async getMatchesByStage(stageName: string): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    return matches.filter((m) => m.StageName.some((s) => s.Description === stageName));
  }

  async getTeamMatches(teamAbbreviation: string): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    return matches.filter(
      (m) => m.Home?.Abbreviation === teamAbbreviation || m.Away?.Abbreviation === teamAbbreviation,
    );
  }

  async getUpcomingMatches(): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    const now = new Date();
    return matches.filter((m) => new Date(m.Date) > now);
  }

  async getCompletedMatches(): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    const now = new Date();
    return matches.filter((m) => new Date(m.Date) <= now);
  }

  async getMatchesAtStadium(stadiumName: string): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    return matches.filter((m) =>
      m.Stadium.Name.some((n) => n.Description.toLowerCase().includes(stadiumName.toLowerCase())),
    );
  }

  async getMatchesInCity(cityName: string): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    return matches.filter((m) =>
      m.Stadium.CityName.some((n) => n.Description.toLowerCase().includes(cityName.toLowerCase())),
    );
  }

  async getMatchesInCountry(countryCode: string): Promise<Match[]> {
    const matches = await this.ensureFreshCache();
    return matches.filter((m) => m.Stadium.IdCountry === countryCode.toUpperCase());
  }

  getCacheTimestamp(): Date | null {
    return this.cache ? new Date(this.cache.timestamp) : null;
  }

  isCacheExpired(): boolean {
    return this.cache ? Date.now() - this.cache.timestamp > this.cacheTTL : true;
  }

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
