// SPDX-FileCopyrightText: 2026 Erik Michelson
// SPDX-License-Identifier: MIT

import { FifaMatchesClient } from "../dist/index.mjs";

async function main() {
  const client = new FifaMatchesClient({
    language: "en",
    cacheTTL: 60,
  });

  await client.ready();

  const allMatches = await client.getAllMatches();
  console.log(`Total matches: ${allMatches.length}`);

  const firstMatch = allMatches[0];
  console.log("\nFirst match:");
  console.log(`  Match #${firstMatch.MatchNumber}`);
  console.log(`  Stage: ${FifaMatchesClient.getLocalizedValue(firstMatch.StageName)}`);
  console.log(`  Group: ${FifaMatchesClient.getLocalizedValue(firstMatch.GroupName)}`);
  console.log(`  Date: ${firstMatch.Date}`);
  console.log(
    `  Home: ${firstMatch.Home ? FifaMatchesClient.getLocalizedValue(firstMatch.Home.TeamName) : firstMatch.PlaceHolderA}`,
  );
  console.log(
    `  Away: ${firstMatch.Away ? FifaMatchesClient.getLocalizedValue(firstMatch.Away.TeamName) : firstMatch.PlaceHolderB}`,
  );

  const groupA = await client.getGroupMatches("Group A");
  console.log(`\nGroup A matches: ${groupA.length}`);

  const knockout = await client.getKnockoutMatches();
  console.log(`Knockout matches: ${knockout.length}`);

  const final = await client.getMatchesByStage("Final");
  console.log(`Final matches: ${final.length}`);

  const mexico = await client.getTeamMatches("MEX");
  console.log(`Mexico matches: ${mexico.length}`);

  const upcoming = await client.getUpcomingMatches();
  console.log(`Upcoming matches: ${upcoming.length}`);

  console.log(`\nCache timestamp: ${client.getCacheTimestamp()?.toISOString()}`);
  console.log(`Cache expired: ${client.isCacheExpired()}`);
}

main().catch(console.error);
