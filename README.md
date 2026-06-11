<!--
SPDX-FileCopyrightText: 2026 Erik Michelson
SPDX-License-Identifier: MIT
-->

# FIFA Matches API

TypeScript wrapper and JSONSchema definition for the FIFA matches API with built-in caching and type safety.
Fetches live match data, allows filtering by groups, teams, stages, and more.
Includes default values for the 2026 FIFA World Cup.

## Installation

```bash
npm install fifa-matches-api
```

## Browser

Use via CDN with a `<script>` tag. The library is exposed as the global `FifaWorldCup`.

```html
<script src="https://cdn.jsdelivr.net/npm/fifa-matches-api/dist/index.iife.js"></script>
<script>
  const { FifaMatchesClient } = FifaMatchesApi;
  const client = new FifaWorldCupClient();
</script>
```

## Usage

```ts
import { FifaMatchesClient } from "fifa-matches-api";

// Create client with default options
const client = new FifaMatchesClient();

// Wait for initial data fetch
await client.ready();

// Get all matches
const matches = await client.getAllMatches();

// Get upcoming matches
const upcoming = await client.getUpcomingMatches();

// Get matches by team
const mexicoMatches = await client.getTeamMatches("MEX");

// Get matches by group
const groupA = await client.getGroupMatches("Group A");

// Get matches by stage
const final = await client.getMatchesByStage("Final");

// Get a specific match
const match = await client.getMatch("400123456");
```

## API

### Constructor Options

```ts
new FifaMatchesClient({
  language?: string,      // Language code (default: "en")
  seasonId?: string,      // Season ID (default: "285023" for WC 2026)
  count?: number,         // Max matches to fetch (default: 104)
  cacheTTL?: number,      // Cache time-to-live in seconds (default: 120)
  autoFetch?: boolean,    // Fetch data on instantiation (default: true)
});
```

### Methods

All data retrieval methods are async and automatically refresh the cache if it's expired.

| Method                      | Description                                        |
| --------------------------- | -------------------------------------------------- |
| `ready()`                   | Wait for initial data fetch to complete            |
| `refresh()`                 | Manually refresh the cache                         |
| `getAllMatches()`           | Get all matches                                    |
| `getMatch(id)`              | Get a specific match by ID                         |
| `getMatchByNumber(num)`     | Get a specific match by match number (1-104)       |
| `getGroupMatches(name)`     | Get matches in a group (e.g., "Group A")           |
| `getKnockoutMatches()`      | Get all knockout stage matches                     |
| `getMatchesByStage(name)`   | Get matches by stage (e.g., "Final", "Semi-final") |
| `getTeamMatches(abbrev)`    | Get matches for a team by abbreviation             |
| `getUpcomingMatches()`      | Get matches that haven't started yet               |
| `getCompletedMatches()`     | Get matches that have finished                     |
| `getMatchesAtStadium(name)` | Get matches at a specific stadium                  |
| `getMatchesInCity(name)`    | Get matches in a specific city                     |
| `getMatchesInCountry(code)` | Get matches in a specific country (ISO code)       |
| `getCacheTimestamp()`       | Get when the cache was last updated                |
| `isCacheExpired()`          | Check if the cache has expired                     |

### Static Methods

```ts
// Get localized value from an array of localized strings
const name = FifaMatchesClient.getLocalizedValue(match.Home.TeamName, "en");
```

## Examples

The repository includes several examples demonstrating different use cases in the `examples` directory:

- **Overview Example** (`overview.ts`): Shows all available query methods and cache information
- **Upcoming Matches** (`upcoming.ts`): Displays the next 3 upcoming matches with teams, date, time, and venue
- **Results** (`results.ts`): Shows completed matches with scores

## Caching

The client automatically caches API responses in memory. By default, the cache is valid for 120 seconds.
When you call any data retrieval method, the client checks if the cache is still valid and refreshes it automatically if needed.

You can customize the cache behavior:

```ts
// Disable auto-fetch and manage caching manually
const client = new FifaMatchesClient({
  autoFetch: false,
  cacheTTL: 300, // 5 minutes
});

// Manually fetch data
await client.refresh();

// Check cache status
console.log(client.getCacheTimestamp());
console.log(client.isCacheExpired());
```

## License

MIT
