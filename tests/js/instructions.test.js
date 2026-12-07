import assert from "node:assert/strict";
import {describe, test} from "node:test";

import {
  INSTRUCTIONS, fillIn, instructionValues, lastInstructionsPage, renderInstructions,
} from "../../src/kwaliteitsaanpakspel/static/instructions.js";
import {FakeElement, fakeBrowser, gameState} from "./fakes.js";

// De risico's waartegen de rollen en maatregelen beschermen; de nepstand van het spel heeft maar een paar risico's.
const PROTECTED_RISKS = [
  {key: "release_not_accepted", label: "👎 Release niet geaccepteerd"}, {key: "data_loss", label: "🔥 Dataloss in productie"},
  {key: "developer_resignation", label: "👩🏻‍💻 Ontslag ontwikkelaar"}, {key: "major_update", label: "🚚 Grote update"},
  {key: "target_architecture_changes", label: "🏛️ Doelarchitectuur wijzigt"}, {key: "external_audit", label: "☑️ Externe audit"},
  {key: "no_test_capacity", label: "🤷🏻‍♂️ Geen testcapaciteit"}, {key: "no_time_at_client", label: "⏳ Geen tijd bij opdrachtgever"},
];

// De stand van het spel terwijl de instructies voor een ronde op de schermen staan.
function instructionsGame(round) {
  return {...gameState(round, false, true), risks: PROTECTED_RISKS};
}

// De blokken, met de blokken in onderdelen en kaarten op de plek van de onderdelen en kaarten.
function flatten(blocks) {
  return blocks.flatMap(block => {
    if (block.className === "instructions-sections") return block.children.flatMap(section => flatten(section.children));
    if (block.className?.startsWith("card ")) return flatten(block.children);
    return [block];
  });
}

// De titel, de blokken, de afbeelding en de navigatie (vorige, pagina, volgende) van de getoonde instructies.
function shown(container, navigation) {
  const [body] = container.children;
  const [text, image = null] = body.children;
  const [heading, ...blocks] = flatten(text.children);
  const [previous, counter, next] = navigation.children;
  return {heading: heading.textContent, blocks, image, previous, counter: counter.textContent, next};
}

describe("INSTRUCTIONS", () => {
  test("elke ronde heeft instructies met minimaal één pagina", () => {
    assert.deepEqual(Object.keys(INSTRUCTIONS), ["1", "2"]);
    for (const pages of Object.values(INSTRUCTIONS)) assert.ok(pages.length > 0);
  });

  test("elk getal en elke tekst in de instructies staat in de stand van het spel", () => {
    const placeholders = JSON.stringify(INSTRUCTIONS).match(/\{[\w.]+\}/g).map(text => text.slice(1, -1));
    assert.ok(placeholders.length > 0);
    const values = instructionValues(instructionsGame(1));
    for (const path of placeholders) {
      const value = path.split(".").reduce((object, key) => object?.[key], values);
      assert.ok(["number", "string"].includes(typeof value), path);
    }
  });
});

describe("lastInstructionsPage", () => {
  test("alleen de laatste pagina van de instructies voor een ronde is de laatste pagina", () => {
    const last = INSTRUCTIONS[1].length - 1;
    assert.equal(lastInstructionsPage(gameState(1, false, true, last)), true);
    assert.equal(lastInstructionsPage(gameState(1, false, true, last - 1)), false);
    assert.equal(lastInstructionsPage(gameState(2, false, true, INSTRUCTIONS[2].length - 1)), true);
  });
});

describe("instructionValues", () => {
  test("de stand van het spel krijgt de namen van de risico's waartegen de rollen en maatregelen beschermen", () => {
    const values = instructionValues(instructionsGame(2));
    assert.equal(values.risk_labels.release_not_accepted, "👎 Release niet geaccepteerd");
    assert.equal(values.role_protection_labels.architect, "🏛️ Doelarchitectuur wijzigt");
    assert.equal(values.role_protection_labels.product_owner, "⏳ Geen tijd bij opdrachtgever");
    assert.equal(values.measure_protection_labels.security_test, "🔥 Dataloss in productie");
    assert.equal(values.round, 2);
  });

  test("de velocity die een maatregel kost, is een positief getal", () => {
    assert.equal(instructionValues(instructionsGame(2)).measure_velocity_decrease.security_test, 1);
  });

  test("met de maatregel die daarbij helpt, lost een tester meer bugs en een kwaliteitsmanager meer technische schuld op", () => {
    const values = instructionValues({...instructionsGame(2), bugs_per_tester: 4, regression_test_bugs_per_tester: 2});
    assert.equal(values.bugs_per_tester_with_regression_test, 6);
    assert.equal(values.quality_manager_tech_debt_capacity_with_monitoring, 5);
  });
});

describe("fillIn", () => {
  test("de getallen uit de stand van het spel worden ingevuld", () => {
    const game = {...gameState(1), start_budget: 2500, bugs_target: 3};
    assert.equal(fillIn("Budget {start_budget} €CTU, maximaal {bugs_target} bugs", game), "Budget 2.500 €CTU, maximaal 3 bugs");
  });

  test("getallen en teksten in de stand van het spel kunnen ook dieper liggen", () => {
    const game = {...gameState(2), role_velocity: {architect: 3}, labels: {architect: "👨🏻‍💼 Architect"}};
    assert.equal(fillIn("{labels.architect}: velocity +{role_velocity.architect}", game), "👨🏻‍💼 Architect: velocity +3");
  });

  test("tekst zonder getallen blijft hetzelfde", () => {
    assert.equal(fillIn("De opdracht", gameState(1)), "De opdracht");
  });
});

describe("renderInstructions", () => {
  test("de eerste pagina heeft geen vorige pagina", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    renderInstructions(container, navigation, gameState(1, false, true), 0, () => {});
    const {heading, previous, counter, next} = shown(container, navigation);
    assert.equal(heading, "Software zonder zorgen: illusie of luchtkasteel?");
    assert.equal(counter, `Pagina 1 van ${INSTRUCTIONS[1].length}`);
    assert.deepEqual([previous.disabled, next.disabled], [true, false]);
  });

  test("een pagina toont koppen en lijsten met per onderdeel een of meer regels, met een afbeelding", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    renderInstructions(container, navigation, gameState(1, false, true), 0, () => {});
    const {blocks: [heading, list], image} = shown(container, navigation);
    assert.deepEqual([heading.tagName, heading.textContent], ["H3", "De opdracht"]);
    const entries = list.children.map(child => [child.tagName, child.textContent]);
    assert.deepEqual(entries.slice(0, 2), [["DT", "Opdrachtgever"], ["DD", "Ministerie van Zwaarwegende Illusies"]]);
    assert.deepEqual(entries.slice(-3), [["DT", "Randvoorwaarden"], ["DD", "Maximaal 4 bugs en 4 technische schuld items"], ["DD", "Budget 2.000 €CTU"]]);
    assert.equal(image.src, "/static/images/aerostaten.jpg");
    assert.ok(image.alt);
  });

  test("de tweede pagina van ronde 1 legt de terminologie uit", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    renderInstructions(container, navigation, gameState(1, false, true), 1, () => {});
    const {heading, blocks: [list], image} = shown(container, navigation);
    assert.equal(heading, "Terminologie");
    const terms = list.children.filter(child => child.tagName === "DT").map(child => child.textContent);
    assert.deepEqual(terms, ["Business waarde", "Technische schuld", "Bugs", "Velocity"]);
    assert.equal(image.src, "/static/images/uss-akron.jpg");
  });

  test("de derde pagina van ronde 1 geeft een overzicht van het spel, met de stappen van een release", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    renderInstructions(container, navigation, gameState(1, false, true), 2, () => {});
    const {heading, blocks, image} = shown(container, navigation);
    assert.equal(heading, "Het spel");
    assert.deepEqual(blocks.map(block => block.tagName), ["P", "DL", "P", "OL", "P"]);
    assert.deepEqual(blocks[3].children.map(item => [item.tagName, item.textContent]).slice(0, 2), [
      ["LI", "Stel je een team samen"], ["LI", "Kies je kwaliteitsmaatregelen (alleen in ronde 2)"],
    ]);
    assert.match(blocks[4].textContent, /na 4 releases/);
    assert.equal(image.src, "/static/images/luchtschiphangar.jpg");
  });

  test("de vierde pagina van ronde 1 noemt de benodigdheden", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    renderInstructions(container, navigation, gameState(1, false, true), 3, () => {});
    const {heading, blocks: [list], image} = shown(container, navigation);
    assert.equal(heading, "Benodigdheden");
    const cards = list.children.filter(child => child.tagName === "DT").map(child => child.textContent);
    assert.deepEqual(cards, ["Softwarekaarten", "Risicokaarten", "Maatregelkaarten"]);
    assert.equal(image.src, "/static/images/luchtschip-lana.jpg");
  });

  test("de vijfde pagina van ronde 1 legt uit hoe een release wordt gemaakt", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    renderInstructions(container, navigation, gameState(1, false, true), 4, () => {});
    const {heading, blocks, image} = shown(container, navigation);
    assert.equal(heading, "Release maken");
    assert.deepEqual(blocks.filter(block => block.tagName === "H3").map(block => block.textContent), [
      "Stel het team samen", "Adresseer opgetreden risico’s", "Verdeel de velocity",
      "Bouw en test de volgende versie van de software",
    ]);
    assert.deepEqual(blocks[1].children.map(child => child.textContent), ["👩🏻‍💻 Ontwikkelaars", "0-10", "👩🏾‍🔧 Testers", "0-5"]);
    // Elke stap van de release staat op een kaart in de kleur van die stap.
    const cards = container.children[0].children[0].children.filter(child => child.className?.startsWith("card "));
    assert.deepEqual(cards.map(card => [card.className, card.children[0].textContent]), [
      ["card team", "Stel het team samen"], ["card risks", "Adresseer opgetreden risico’s"],
      ["card velocity", "Verdeel de velocity"], ["card cards", "Bouw en test de volgende versie van de software"],
    ]);
    assert.equal(image.src, "/static/images/luchtschip-new-york.jpg");
  });

  test("de zesde pagina van ronde 1 legt de teamrollen uit, met de velocity per aantal ontwikkelaars", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    renderInstructions(container, navigation, gameState(1, false, true), 5, () => {});
    const {heading, blocks, image} = shown(container, navigation);
    assert.equal(heading, "👫 Teamrollen");
    assert.equal(image, null);
    assert.deepEqual(blocks.filter(block => block.tagName === "H3").map(block => block.textContent), ["👩🏻‍💻 Ontwikkelaar", "👩🏾‍🔧 Tester"]);
    // Linksboven de ontwikkelaar, rechtsboven de tabel, linksonder de tester en rechtsonder de grafiek van de velocity.
    const sections = container.children[0].children[0].children[1];
    assert.deepEqual(sections.children.map(section => section.children[0].className || section.children[0].textContent), [
      "👩🏻‍💻 Ontwikkelaar", "velocity-table", "👩🏾‍🔧 Tester", "velocity-chart",
    ]);
    // De teamleden staan op een kaart in de kleur van de stap team van de release, de tabel en de grafiek op een kaart in
    // de kleur van de stap velocity.
    assert.deepEqual(sections.children.map(section => section.className), [
      "card team", "card velocity", "card team", "card velocity",
    ]);
    const bullets = blocks.filter(block => block.tagName === "UL").flatMap(block => block.children.map(item => item.textContent));
    assert.ok(bullets.includes("Kost 100 €CTU per ontwikkelaar per release."));
    assert.ok(bullets.some(text => text.includes("leg per 2 velocity punten")));
    assert.ok(bullets.includes("Elke tester lost maximaal 4 bugs per release op."));
    const [table, chart] = ["velocity-table", "velocity-chart"].map(name => blocks.find(block => block.className === name));
    const [head, body] = table.children;
    assert.deepEqual(head.children[0].children.map(cell => cell.textContent), ["Aantal", "Velocity", "Delta", "Gemiddeld"]);
    const rows = body.children.map(row => row.children.map(cell => cell.textContent));
    assert.equal(rows.length, 10);
    assert.deepEqual(rows.slice(0, 3), [["1", "4", "+4", "4,0"], ["2", "8", "+4", "4,0"], ["3", "13", "+5", "4,3"]]);
    assert.deepEqual(rows.at(-1), ["10", "32", "+1", "3,2"]);
    const [caption, svg] = chart.children;
    assert.equal(caption.textContent, "Gemiddelde velocity per ontwikkelaar");
    const bars = svg.children.filter(child => child.getAttribute("class") === "chart-bar");
    assert.deepEqual(bars.map(bar => bar.children[0].textContent).slice(0, 2), ["4,0 · 1 ontwikkelaars", "4,0 · 2 ontwikkelaars"]);
  });

  test("de zevende pagina van ronde 1 toont twee voorbeelden van risicokaarten", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    renderInstructions(container, navigation, gameState(1, false, true), 6, () => {});
    const {heading, blocks: [images]} = shown(container, navigation);
    assert.equal(heading, "⚠️ Voorbeeld risico’s");
    // Elk voorbeeld staat op een kaart in de kleur van de stap risico's van de release.
    assert.ok(images.children.every(card => card.className === "card risks"));
    const pictures = images.children.map(card => card.children[0]);
    assert.deepEqual(pictures.map(image => image.src), [
      "/static/images/risico-scope-uitbreiding.png", "/static/images/risico-beheerpartij.png",
    ]);
    assert.ok(pictures.every(image => image.alt.startsWith("Risicokaart")));
  });

  test("de eerste pagina van ronde 2 legt uit hoe een release wordt gemaakt, met de rollen en maatregelen", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    renderInstructions(container, navigation, gameState(2, false, true), 0, () => {});
    const {heading, blocks, image} = shown(container, navigation);
    assert.equal(heading, "Release maken");
    assert.deepEqual(blocks.filter(block => block.tagName === "H3").map(block => block.textContent), [
      "Stel het team samen", "Kies kwaliteitsmaatregelen", "Adresseer opgetreden risico’s", "Verdeel de velocity",
      "Bouw en test de volgende versie van de software",
    ]);
    const [roles, measures] = blocks.filter(block => block.className === "instructions-grid");
    const game = gameState(2);
    assert.deepEqual(roles.children.map(item => item.textContent), [
      "👩🏻‍💻 Ontwikkelaars", "👩🏾‍🔧 Testers", ...game.roles.map(({label}) => label),
    ]);
    assert.deepEqual(measures.children.map(item => item.textContent), game.measures.map(({label}) => label));
    assert.equal(blocks.find(block => block.tagName === "OL").children.length, 4);
    // Elke stap van de release staat op een kaart in de kleur van die stap.
    const cards = container.children[0].children[0].children.filter(child => child.className?.startsWith("card "));
    assert.deepEqual(cards.map(card => [card.className, card.children[0].textContent]), [
      ["card team", "Stel het team samen"], ["card measures", "Kies kwaliteitsmaatregelen"],
      ["card risks", "Adresseer opgetreden risico’s"], ["card velocity", "Verdeel de velocity"],
      ["card cards", "Bouw en test de volgende versie van de software"],
    ]);
    assert.equal(image.src, "/static/images/luchtschip-boven-stad.jpg");
  });

  test("de tweede pagina van ronde 2 legt de extra teamrollen uit, twee naast elkaar", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    renderInstructions(container, navigation, instructionsGame(2), 1, () => {});
    const {heading, blocks} = shown(container, navigation);
    assert.equal(heading, "👫 Extra teamrollen");
    const sections = container.children[0].children[0].children[1];
    assert.equal(sections.className, "instructions-sections");
    assert.deepEqual(sections.children.map(section => section.children[0].textContent), [
      "🧕🏻 Product owner", "👨🏻‍💼 Architect", "🕵🏻‍♀️ Kwaliteitsmanager", "👩🏽‍💼 Software delivery manager",
    ]);
    assert.ok(sections.children.every(section => section.className === "card team"));
    const bullets = blocks.filter(block => block.tagName === "UL").flatMap(block => block.children.map(item => item.textContent));
    assert.ok(bullets.includes("Kost 30 €CTU per release."));
    assert.ok(bullets.includes("Verhoog de velocity met 2."));
    assert.ok(bullets.includes("De kwaliteitsmanager lost maximaal 4 technische schuld kaartjes op per release."));
    assert.ok(bullets.includes("Beschermt tegen het risico “🏛️ Doelarchitectuur wijzigt”."));
    assert.ok(bullets.includes("Beschermt tegen het risico “⏳ Geen tijd bij opdrachtgever”."));
  });

  test("dezelfde pagina wordt niet opnieuw opgebouwd, zodat het scherm niet flikkert", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    renderInstructions(container, navigation, gameState(1, false, true), 0, () => {});
    const [body] = container.children;
    renderInstructions(container, navigation, gameState(1, false, true), 0, () => {});
    assert.equal(container.children[0], body);
    renderInstructions(container, navigation, gameState(1, false, true), 1, () => {});
    assert.notEqual(container.children[0], body);
    renderInstructions(container, navigation, gameState(2, false, true), 1, () => {});
    assert.equal(shown(container, navigation).heading, INSTRUCTIONS[2][1].title);
  });

  test("de derde pagina van ronde 2 legt de kwaliteitsmaatregelen uit", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    renderInstructions(container, navigation, instructionsGame(2), 2, () => {});
    const {heading, blocks} = shown(container, navigation);
    assert.equal(heading, "📋 Kwaliteitsmaatregelen");
    assert.deepEqual(blocks.filter(block => block.tagName === "H3").map(block => block.textContent), [
      "📐 Voorfase", "🔎 Securitytest", "🚧 Onderhoudbaarheidstoets", "⚙️ Automatische regressietest",
      "⭐️ Kwaliteitsmonitoring", "🛡 Risicomanagement",
    ]);
    // Elke maatregel staat op een kaart in de kleur van de stap maatregelen van de release.
    const sections = container.children[0].children[0].children[1];
    assert.ok(sections.children.every(section => section.className === "card measures"));
    const bullets = blocks.filter(block => block.tagName === "UL").flatMap(block => block.children.map(item => item.textContent));
    for (const text of [
      "Betaal 250 €CTU.", "Verlaag het business waarde target met 25%.",
      "Verwijder “👎 Release niet geaccepteerd” uit de risicostapel en schud de kaartjes.", "Betaal 60 €CTU.",
      "Verlaag de velocity met 1.", "Verwijder maximaal 3 bugs.", "Verwijder maximaal 3 technische schuld kaartjes.",
      "Je bent beschermd tegen het risico “🔥 Dataloss in productie” in deze release.",
      "Je bent beschermd tegen het risico “🚚 Grote update” in deze release.",
      "Je bent beschermd tegen het risico “🤷🏻‍♂️ Geen testcapaciteit” in deze release.",
      "Elke tester vindt 5 in plaats van 4 bugs per release.",
      "De kwaliteitsmanager zorgt dat 5 in plaats van 4 technische schuld items per release opgelost worden.",
      "Betaal 30 €CTU.",
    ]) {
      assert.ok(bullets.includes(text), text);
    }
  });

  test("als de velocity daalt met een extra ontwikkelaar, is de delta negatief", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    renderInstructions(container, navigation, {...gameState(1, false, true), velocity: [0, 4, 3]}, 5, () => {});
    const table = shown(container, navigation).blocks.find(block => block.className === "velocity-table");
    assert.deepEqual(table.children[1].children.map(row => row.children[2].textContent), ["+4", "−1"]);
  });

  test("een pagina zonder afbeelding heeft alleen tekst", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    renderInstructions(container, navigation, instructionsGame(2), 1, () => {});
    assert.equal(shown(container, navigation).image, null);
  });

  test("de laatste pagina heeft geen volgende pagina", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    const last = INSTRUCTIONS[2].length - 1;
    renderInstructions(container, navigation, gameState(2, false, true), last, () => {});
    const {heading, previous, next} = shown(container, navigation);
    assert.equal(heading, INSTRUCTIONS[2][last].title);
    assert.deepEqual([previous.disabled, next.disabled], [false, true]);
  });

  test("de knoppen bladeren naar de vorige en de volgende pagina", t => {
    fakeBrowser(t, {});
    const [container, navigation] = [new FakeElement(), new FakeElement()];
    const turned = [];
    renderInstructions(container, navigation, gameState(1, false, true), 1, page => turned.push(page));
    const {previous, next} = shown(container, navigation);
    previous.dispatch("click");
    next.dispatch("click");
    assert.deepEqual(turned, [0, 2]);
  });
});
