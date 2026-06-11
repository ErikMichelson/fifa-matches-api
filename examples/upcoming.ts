// SPDX-FileCopyrightText: 2026 Erik Michelson
// SPDX-License-Identifier: MIT

import { FifaMatchesClient } from "../dist/index.mjs";

async function main() {
  const client = new FifaMatchesClient({ language: "en" });
  await client.ready();

  const upcoming = await client.getUpcomingMatches();
  upcoming.sort((a, b) => new Date(a.Date).getTime() - new Date(b.Date).getTime());

  const next3 = upcoming.slice(0, 3);

  console.log("Next 3 Upcoming Matches\n");
  console.log("=======================\n");

  for (const match of next3) {
    const homeTeam = match.Home
      ? FifaMatchesClient.getLocalizedValue(match.Home.TeamName)
      : match.PlaceHolderA;
    const awayTeam = match.Away
      ? FifaMatchesClient.getLocalizedValue(match.Away.TeamName)
      : match.PlaceHolderB;

    const matchDate = new Date(match.Date);
    const dateStr = matchDate.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const timeStr = matchDate.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    });

    const stadium = FifaMatchesClient.getLocalizedValue(match.Stadium.Name);
    const city = FifaMatchesClient.getLocalizedValue(match.Stadium.CityName);
    const stage = FifaMatchesClient.getLocalizedValue(match.StageName);
    const group = FifaMatchesClient.getLocalizedValue(match.GroupName);

    console.log(`Match #${match.MatchNumber} - ${stage}`);
    if (group) {
      console.log(`  ${group}`);
    }
    console.log(`  ${homeTeam} vs ${awayTeam}`);
    console.log(`  ${dateStr}`);
    console.log(`  ${timeStr}`);
    console.log(`  ${stadium}, ${city}`);
    console.log();
  }
}

main().catch(console.error);
