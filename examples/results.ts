// SPDX-FileCopyrightText: 2026 Erik Michelson
// SPDX-License-Identifier: MIT

import { FifaMatchesClient } from "../dist/index.mjs";

async function main() {
  const client = new FifaMatchesClient({ language: "en" });
  await client.ready();

  const completed = await client.getCompletedMatches();
  completed.sort((a, b) => new Date(b.Date).getTime() - new Date(a.Date).getTime());

  if (completed.length === 0) {
    console.log("No completed matches yet.");
    return;
  }

  console.log("Match Results\n");
  console.log("=============\n");

  for (const match of completed) {
    const homeTeam = match.Home
      ? FifaMatchesClient.getLocalizedValue(match.Home.TeamName)
      : match.PlaceHolderA;
    const awayTeam = match.Away
      ? FifaMatchesClient.getLocalizedValue(match.Away.TeamName)
      : match.PlaceHolderB;

    const homeScore = match.HomeTeamScore ?? "-";
    const awayScore = match.AwayTeamScore ?? "-";

    const matchDate = new Date(match.Date);
    const dateStr = matchDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });

    const stage = FifaMatchesClient.getLocalizedValue(match.StageName);
    const group = FifaMatchesClient.getLocalizedValue(match.GroupName);
    const city = FifaMatchesClient.getLocalizedValue(match.Stadium.CityName);

    const stageGroup = group ? `${stage} - ${group}` : stage;

    console.log(`[${dateStr}] ${stageGroup}`);
    console.log(`  ${homeTeam} ${homeScore} - ${awayScore} ${awayTeam}`);
    console.log(`  ${city}`);
    console.log();
  }

  console.log(`Total: ${completed.length} match(es) completed`);
}

main().catch(console.error);
