// De spelleiderpagina.

import {lastInstructionsPage, renderInstructions} from "./instructions.js";
import {REFRESH_INTERVAL, fetchState, phase, renderResults, resultsTable, resultsTitle} from "./teams.js";

// Voor elke ronde toont de spelleider eerst de instructies en start daarna de ronde. Na het einde start de spelleider een nieuw spel; dat wist de teams en hun resultaten, dus eerst vraagt de pagina of
// de spelleider het zeker weet.
export function nextAction(game) {
  if (game.finished) {
    return {
      path: "restart", label: "Start nieuw spel",
      confirmation: "Een nieuw spel wist alle teams en resultaten; de teams melden zich opnieuw aan. Doorgaan?",
    };
  }
  if (game.round === null) return {path: "show-instructions", label: "Toon instructies ronde 1"};
  if (game.showing_instructions) return {path: "start-round", label: `Start ronde ${game.round}`};
  if (game.round_finished) return {path: "show-instructions", label: `Toon instructies ronde ${game.round + 1}`};
  return {path: "finish-round", label: `Stop ronde ${game.round}`};
}

// De status in het kruimelpad, achter "Spelleider".
export function statusText(game) {
  return {
    waiting: "Teams aanmelden", instructions: `Instructies ronde ${game.round}`, playing: `Ronde ${game.round}`,
    results: resultsTitle(game),
  }[phase(game)];
}

function teamNames(teams) {
  return teams.map(team => {
    const item = document.createElement("li");
    item.textContent = team.name;
    return item;
  });
}

// Per team een knop die de link kopieert waarmee het team weer in het spel komt.
function reconnectItems(links) {
  return links.map(({name, url}) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "secondary";
    button.textContent = "📋 Kopieer link";
    button.addEventListener("click", async () => {
      await navigator.clipboard.writeText(url);
      button.textContent = "✅ Gekopieerd";
    });
    item.append(name, button);
    return item;
  });
}

export function main() {
  const element = id => document.getElementById(id);
  let action = null;

  // Toon de links om teams opnieuw te verbinden; alleen opnieuw opbouwen als de teams zijn veranderd, zodat een
  // "Gekopieerd" blijft staan. Als het spel is afgelopen, hoeft geen team meer opnieuw te verbinden.
  async function showReconnectLinks(teams, finished) {
    const hidden = teams.length === 0 || finished;
    element("reconnect").hidden = hidden;
    const key = teams.map(team => team.name).join("\n");
    if (hidden || element("reconnect-links").dataKey === key) return;
    const links = await (await fetch("/api/teams/links")).json();
    element("reconnect-links").replaceChildren(...reconnectItems(links));
    element("reconnect-links").dataKey = key;
  }

  async function refresh() {
    const {teams, game} = await fetchState();
    const currentPhase = phase(game);
    const status = statusText(game);
    action = nextAction(game);
    for (const name of ["waiting", "instructions", "playing", "results"]) {
      element(name).hidden = name !== currentPhase;
    }
    element("instructions-navigation").hidden = currentPhase !== "instructions";
    element("status").textContent = status;
    element("action").disabled = teams.length === 0;
    // De spelleider start de ronde pas als de laatste pagina van de instructies op het scherm staat. Tot die tijd houdt
    // de knop zijn plek, zodat de pagina niet verspringt als de knop verschijnt.
    const waitForLastPage = currentPhase === "instructions" && !lastInstructionsPage(game);
    element("action").style.visibility = waitForLastPage ? "hidden" : "visible";
    element("action").textContent = action.label;
    element("no-teams").hidden = teams.length > 0;
    element("team-names").replaceChildren(...teamNames(teams));
    await showReconnectLinks(teams, game.finished);
    if (currentPhase === "instructions") {
      renderInstructions(
        element("instructions"), element("instructions-navigation"), game, game.instructions_page, turnInstructionsPage,
      );
    }
    if (currentPhase === "playing") {
      // Tijdens de ronde ziet de spelleider ook bij welke stap van de release elk team is.
      const stepLabels = Object.fromEntries(game.steps.map(({key, label}) => [key, label]));
      element("scores").replaceChildren(resultsTable(teams, game.round - 1, null, stepLabels));
    }
    if (currentPhase === "results") {
      renderResults(element("results-tables"), teams, game.round);
    }
  }

  // Voer een actie van de spelleider uit en toon de nieuwe stand, of de foutmelding als de actie mislukt.
  async function gameMasterAction(path, options) {
    const response = await fetch(`/api/game/${path}`, options);
    const body = await response.json();
    element("error").textContent = response.ok ? "" : body.detail;
    await refresh();
  }

  // Bladert de spelleider door de instructies, dan gaan de teams mee naar dezelfde pagina.
  function turnInstructionsPage(page) {
    return gameMasterAction("instructions-page", {
      method: "PUT",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({page}),
    });
  }

  element("action").addEventListener("click", async () => {
    if (action.confirmation && !confirm(action.confirmation)) return;
    await gameMasterAction(action.path, {method: "POST"});
  });

  setInterval(refresh, REFRESH_INTERVAL);
  return refresh();
}
