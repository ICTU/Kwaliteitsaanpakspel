// De instructies voor elke ronde, verdeeld over pagina's. De spelleider en de teams zien ze voordat de ronde start; de
// spelleider start de ronde als iedereen de instructies kent.
//
// Iedereen kan zelf door de instructies bladeren. Bladert de spelleider, dan gaan alle teams mee naar die pagina. Zo
// lezen teams in dezelfde ruimte de instructies samen en kunnen teams op afstand ze in hun eigen tempo lezen.

import {renderBarChart} from "./charts.js";
import {formatNumber} from "./teams.js";

// Een pagina heeft een titel, inhoud en eventueel een afbeelding. De inhoud bestaat uit blokken: een kop
// ({heading}), een alinea ({paragraph}), een opsomming ({bullets: [regels]}), een genummerde lijst
// ({numbered: [regels]}), een lijst met per onderdeel een of meer regels ({items: [[label, regels]]}), de tabel of de
// grafiek van de velocity per aantal ontwikkelaars ({velocityTable: true} of {velocityChart: true}), afbeeldingen naast
// elkaar, elk op een kaart ({images: [{src, alt}], card: "risks"}), een kaart met eigen blokken
// ({card: "team", content: [blokken]}), even brede kaarten, twee naast elkaar als er ruimte is ({sections: [kaarten]})
// of namen in kolommen ({grid: [namen], from: "roles"}), aangevuld met de namen uit de stand van het spel, zoals de
// rollen. Een kaart heeft de kleur van een stap van de release, zoals op het teamscherm.
// Een getal of tekst uit de stand van het spel staat tussen accolades, bijvoorbeeld {start_budget} of
// {role_velocity.architect}; dat vult de pagina in. Naast de stand van het spel zijn er waarden die daaruit volgen,
// zoals de naam van een risico en van het risico waartegen een rol of maatregel beschermt (zie instructionValues).
export const INSTRUCTIONS = {
  1: [
    {
      title: "Software zonder zorgen: illusie of luchtkasteel?",
      image: {src: "/static/images/aerostaten.jpg", alt: "Oude gravure van luchtballonnen en luchtschepen"},
      content: [
        {heading: "De opdracht"},
        {items: [
          ["Opdrachtgever", ["Ministerie van Zwaarwegende Illusies"]],
          ["Opdrachtnemer", ["ICTU"]],
          ["Beheerpartij", ["Dienst Langetermijnverantwoording"]],
          ["Stuurgroep", ["jullie!"]],
          ["Doel", ["Software die het luchtankerproces borgt", "Minimaal {business_value_target} punten aan business waarde"]],
          ["Randvoorwaarden", [
            "Maximaal {bugs_target} bugs en {tech_debt_target} technische schuld items", "Budget {start_budget} €CTU",
          ]],
        ]},
      ],
    },
    {
      title: "Terminologie",
      image: {src: "/static/images/uss-akron.jpg", alt: "Bouwtekeningen van het luchtschip USS Akron, rond 1931"},
      content: [
        {items: [
          ["Business waarde", ["De mate waarin de software bijdraagt aan de doelstellingen van de organisatie"]],
          ["Technische schuld", ["Achterstallig onderhoud dat het lastiger maakt de software aan te passen"]],
          ["Bugs", ["Fouten in de software die zorgen dat deze niet werkt zoals bedoeld"]],
          ["Velocity", [
            "Hoeveelheid werk die het ontwikkelteam in een vaste periode (in dit spel: een release) oplevert",
          ]],
        ]},
      ],
    },
    {
      title: "Het spel",
      image: {src: "/static/images/luchtschiphangar.jpg", alt: "Het geraamte van een luchtschip in aanbouw in een hangar"},
      content: [
        {paragraph: "We spelen het spel twee keer:"},
        {items: [["Ronde 1", ["Zonder kwaliteitsmaatregelen"]], ["Ronde 2", ["Met kwaliteitsmaatregelen"]]]},
        {paragraph: "Je ontwikkelt de software in releases. Elke release:"},
        {numbered: [
          "Stel je een team samen",
          "Kies je kwaliteitsmaatregelen (alleen in ronde 2)",
          "Treden er risico’s op",
          "Bouwt en test het team een volgende versie van de software",
        ]},
        {paragraph: "De ronde is klaar als het geld op is, na {releases_per_round} releases, of zodra de doelen zijn bereikt!"},
      ],
    },
    {
      title: "Benodigdheden",
      image: {src: "/static/images/luchtschip-lana.jpg", alt: "Oude gravure van een vliegend schip met een zeil, gedragen door vier bollen"},
      content: [
        {items: [
          ["Softwarekaarten", [
            "Geschud en gesloten op tafel", "90 eisen met business waarde 1, 2 of 3", "30 bugs", "30 technische schuld",
          ]],
          ["Risicokaarten", ["Geschud en gesloten op tafel"]],
          ["Maatregelkaarten", ["Open op tafel, alleen in ronde 2"]],
        ]},
      ],
    },
    {
      title: "Release maken",
      image: {src: "/static/images/luchtschip-new-york.jpg", alt: "Een luchtschip vliegt boven Manhattan"},
      content: [
        {card: "team", content: [
          {heading: "Stel het team samen"},
          {items: [["👩🏻‍💻 Ontwikkelaars", ["0-{max_developers}"]], ["👩🏾‍🔧 Testers", ["0-{max_testers}"]]]},
        ]},
        {card: "risks", content: [
          {heading: "Adresseer opgetreden risico’s"},
          {paragraph: "Draai de bovenste risicokaart om en volg de instructies. Leg de kaart terug onder op de stapel."},
        ]},
        {card: "velocity", content: [
          {heading: "Verdeel de velocity"},
          {paragraph: "Ontwikkelaars ontwikkelen functionaliteit. Maar kunnen ook ingezet worden om bugs en/of " +
            "technische schuld op te lossen. Bepaal hoeveel velocity het team besteedt aan business waarde, bugs en " +
            "technische schuld."},
        ]},
        {card: "cards", content: [
          {heading: "Bouw en test de volgende versie van de software"},
          {paragraph: "Pak per velocity punt voor business waarde één kaartje van de stapel softwarekaarten."},
          {paragraph: "Testers lossen bugs op."},
        ]},
      ],
    },
    {
      title: "👫 Teamrollen",
      content: [
        {sections: [
          {card: "team", content: [
            {heading: "👩🏻‍💻 Ontwikkelaar"},
            {paragraph: "Ontwikkelt de software. Kan ook bugs en technische schuld oplossen."},
            {bullets: [
              "Kost {developer_cost} €CTU per ontwikkelaar per release.",
              "Maximaal {max_developers} ontwikkelaars per release.",
              "Het aantal ontwikkelaars bepaalt de velocity.",
            ]},
            {paragraph: "Velocity kan ingezet worden voor:"},
            {bullets: [
              "Functionaliteit ontwikkelen: pak per velocity punt één kaartje van de eisen stapel",
              "Het oplossen van bugs of technische schuld: leg per {velocity_per_fix} velocity punten één bug of " +
                "technische schuld kaartje weg",
            ]},
          ]},
          {card: "velocity", content: [{velocityTable: true}]},
          {card: "team", content: [
            {heading: "👩🏾‍🔧 Tester"},
            {paragraph: "Test de software zodat deze minder bugs bevat."},
            {bullets: [
              "Kost {tester_cost} €CTU per tester per release.",
              "Maximaal {max_testers} testers per release.",
              "Elke tester lost maximaal {bugs_per_tester} bugs per release op.",
            ]},
          ]},
          {card: "velocity", content: [{velocityChart: true}]},
        ]},
      ],
    },
    {
      title: "⚠️ Voorbeeld risico’s",
      content: [
        {card: "risks", images: [
          {
            src: "/static/images/risico-scope-uitbreiding.png",
            alt: "Risicokaart 👍 Scope uitbreiding: het gaat goed, er wordt geleverd! De belanghebbenden willen meer, de " +
              "opdrachtgever breidt de scope uit. Verhoog het target met 10% extra te realiseren business waarde. " +
              "Verhoog het budget met 300.",
          },
          {
            src: "/static/images/risico-beheerpartij.png",
            alt: "Risicokaart 🐌 Beheerpartij kan niet meekomen: de gerealiseerde software kan niet in productie worden " +
              "genomen en het ontwikkelteam heeft een lagere velocity. Verlaag de velocity met 3.",
          },
        ]},
      ],
    },
  ],
  2: [
    {
      title: "Release maken",
      image: {src: "/static/images/luchtschip-boven-stad.jpg", alt: "Een luchtschip vliegt laag boven een grote stad"},
      content: [
        {card: "team", content: [
          {heading: "Stel het team samen"},
          {grid: ["👩🏻‍💻 Ontwikkelaars", "👩🏾‍🔧 Testers"], from: "roles"},
        ]},
        {card: "measures", content: [
          {heading: "Kies kwaliteitsmaatregelen"},
          {grid: [], from: "measures"},
        ]},
        {card: "risks", content: [
          {heading: "Adresseer opgetreden risico’s"},
          {paragraph: "Draai de bovenste risicokaart om en volg de instructies. Leg de kaart terug onder op de stapel."},
        ]},
        {card: "velocity", content: [
          {heading: "Verdeel de velocity"},
          {paragraph: "Ontwikkelaars ontwikkelen functionaliteit. Maar kunnen ook ingezet worden om bugs en/of " +
            "technische schuld op te lossen. Bepaal hoeveel velocity het team besteedt aan business waarde, bugs en " +
            "technische schuld."},
        ]},
        {card: "cards", content: [
          {heading: "Bouw en test de volgende versie van de software"},
          {numbered: [
            "Pak per velocity punt voor business waarde één kaartje van de stapel softwarekaarten.",
            "Product owner (mits ingezet) prioriteert eisen, bugs en technische schuld.",
            "Testers lossen bugs op.",
            "Kwaliteitsmanager (mits ingezet) lost technische schuld items op.",
          ]},
        ]},
      ],
    },
    {
      title: "👫 Extra teamrollen",
      content: [
        {sections: [
          {card: "team", content: [
            {heading: "🧕🏻 Product owner"},
            {paragraph: "Prioriteert de eisen en wensen zodat het team werkt aan wat het belangrijkst is: meer business " +
              "waarde, minder bugs en/of minder technische schuld. Hierdoor levert het team met dezelfde velocity meer " +
              "waarde."},
            {bullets: [
              "Kost {role_cost} €CTU per release.",
              "Maximaal 1 product owner per release.",
              "Pak 4 kaartjes meer dan de velocity. Leg vervolgens 4 kaartjes naar keuze weg.",
              "Beschermt tegen het risico “{role_protection_labels.product_owner}”.",
            ]},
          ]},
          {card: "team", content: [
            {heading: "👨🏻‍💼 Architect"},
            {paragraph: "Laat het team efficiënter werken doordat er een duidelijke softwarearchitectuur is. Hierdoor is " +
              "het team productiever."},
            {bullets: [
              "Kost {role_cost} €CTU per release.",
              "Maximaal 1 architect per release.",
              "Verhoog de velocity met {role_velocity.architect}.",
              "Beschermt tegen het risico “{role_protection_labels.architect}”.",
            ]},
          ]},
          {card: "team", content: [
            {heading: "🕵🏻‍♀️ Kwaliteitsmanager"},
            {paragraph: "Monitort de kwaliteit zodat er beter zicht is op technische schuld en dit gericht kan worden " +
              "opgelost."},
            {bullets: [
              "Kost {role_cost} €CTU per release.",
              "Maximaal 1 kwaliteitsmanager per release.",
              "De kwaliteitsmanager lost maximaal {role_tech_debt_capacity.quality_manager} technische schuld kaartjes " +
                "op per release.",
              "Beschermt tegen het risico “{role_protection_labels.quality_manager}”.",
            ]},
          ]},
          {card: "team", content: [
            {heading: "👩🏽‍💼 Software delivery manager"},
            {paragraph: "Laat het team efficiënter werken door de teamdynamiek te bewaken. Hierdoor is het team " +
              "productiever."},
            {bullets: [
              "Kost {role_cost} €CTU per release.",
              "Maximaal 1 software delivery manager per release.",
              "Verhoog de velocity met {role_velocity.software_delivery_manager}.",
              "Beschermt tegen het risico “{role_protection_labels.software_delivery_manager}”.",
            ]},
          ]},
        ]},
      ],
    },
    {
      title: "📋 Kwaliteitsmaatregelen",
      content: [
        {sections: [
          {card: "measures", content: [
            {heading: "📐 Voorfase"},
            {paragraph: "Opdrachtgever en opdrachtnemer bereiden tijdens de eerste release samen de realisatie voor. Er " +
              "wordt nog geen software gerealiseerd. De voorfase levert een gedeeld en beter beeld van de eisen en " +
              "wensen, en de risico’s. De realisatiefase wordt zo efficiënter en effectiever. Deze maatregel is " +
              "inclusief een voorfaseteam, dus het apart inhuren van teamleden is niet nodig."},
            {bullets: [
              "Betaal {measure_costs.preliminary_phase} €CTU.",
              "Verlaag het business waarde target met {preliminary_phase_target_decrease}%.",
              "Verwijder “{risk_labels.release_not_accepted}” uit de risicostapel en schud de kaartjes.",
              "Tijdens de voorfase treden geen risico’s op.",
            ]},
          ]},
          {card: "measures", content: [
            {heading: "🔎 Securitytest"},
            {paragraph: "Laat een securitytest uitvoeren door een gespecialiseerd beveiligingsbedrijf. Dit bedrijf vindt " +
              "fouten in de software die je vervolgens oplost."},
            {bullets: [
              "Betaal {measure_costs.security_test} €CTU.",
              "Verlaag de velocity met {measure_velocity_decrease.security_test}.",
              "Verwijder maximaal {measure_bug_capacity.security_test} bugs.",
              "Je bent beschermd tegen het risico “{measure_protection_labels.security_test}” in deze release.",
            ]},
          ]},
          {card: "measures", content: [
            {heading: "🚧 Onderhoudbaarheidstoets"},
            {paragraph: "Laat een onderhoudbaarheidstoets uitvoeren door een gespecialiseerd onderzoeksbureau. Dit bureau " +
              "vindt technische schuld in de software die je vervolgens oplost."},
            {bullets: [
              "Betaal {measure_costs.maintainability_check} €CTU.",
              "Verlaag de velocity met {measure_velocity_decrease.maintainability_check}.",
              "Verwijder maximaal {measure_tech_debt_capacity.maintainability_check} technische schuld kaartjes.",
              "Je bent beschermd tegen het risico “{measure_protection_labels.maintainability_check}” in deze release.",
            ]},
          ]},
          {card: "measures", content: [
            {heading: "⚙️ Automatische regressietest"},
            {paragraph: "Het ontwikkelteam bouwt en onderhoudt een automatische regressietest. De testers vinden daardoor " +
              "meer bugs."},
            {bullets: [
              "Verlaag de velocity met {measure_velocity_decrease.automated_regression_test}.",
              "Elke tester vindt {bugs_per_tester_with_regression_test} in plaats van {bugs_per_tester} bugs per release.",
              "Je bent beschermd tegen het risico “{measure_protection_labels.automated_regression_test}” in deze " +
                "release.",
            ]},
          ]},
          {card: "measures", content: [
            {heading: "⭐️ Kwaliteitsmonitoring"},
            {paragraph: "Het ontwikkelteam richt geautomatiseerde kwaliteitsmonitoring in. De kwaliteitsmanager vindt " +
              "daardoor meer technische schuld."},
            {bullets: [
              "Verlaag de velocity met {measure_velocity_decrease.quality_monitoring}.",
              "De kwaliteitsmanager zorgt dat {quality_manager_tech_debt_capacity_with_monitoring} in plaats van " +
                "{role_tech_debt_capacity.quality_manager} technische schuld items per release opgelost worden.",
            ]},
          ]},
          {card: "measures", content: [
            {heading: "🛡 Risicomanagement"},
            {paragraph: "Opdrachtgever, belanghebbenden en ontwikkelteam houden samen een risicosessie om risico’s te " +
              "identificeren en maatregelen te treffen. Hierdoor lukt het een deel van de risico’s te ontwijken."},
            {bullets: [
              "Betaal {measure_costs.risk_management} €CTU.",
              "Bij het omdraaien van de risicokaarten mag je ervoor kiezen de omgedraaide kaart onderop de stapel terug " +
                "te leggen en een nieuwe kaart om te draaien.",
            ]},
          ]},
        ]},
      ],
    },
  ],
};

function textElement(tagName, text) {
  const result = document.createElement(tagName);
  result.textContent = text;
  return result;
}

// Vul de getallen en teksten uit de stand van het spel in een tekst in.
export function fillIn(text, game) {
  return text.replace(/\{([\w.]+)\}/g, (_, path) => {
    const value = path.split(".").reduce((object, key) => object[key], game);
    return typeof value === "number" ? formatNumber(value) : value;
  });
}

// De stand van het spel, aangevuld met waarden die daaruit volgen: de namen van de risico's, de risico's waartegen de
// rollen en maatregelen beschermen, de velocity die een maatregel kost (als positief getal) en hoeveel bugs een tester
// en hoeveel technische schuld een kwaliteitsmanager oplost met de maatregel die daarbij helpt.
export function instructionValues(game) {
  const riskLabels = Object.fromEntries(game.risks.map(({key, label}) => [key, label]));
  const protectionLabels = protections => Object.fromEntries(
    Object.entries(protections).map(([key, risk]) => [key, riskLabels[risk]]),
  );
  return {
    ...game,
    risk_labels: riskLabels,
    role_protection_labels: protectionLabels(game.role_protections),
    measure_protection_labels: protectionLabels(game.measure_protections),
    measure_velocity_decrease: Object.fromEntries(
      Object.entries(game.measure_velocity).map(([measure, velocity]) => [measure, -velocity]),
    ),
    bugs_per_tester_with_regression_test: game.bugs_per_tester + game.regression_test_bugs_per_tester,
    quality_manager_tech_debt_capacity_with_monitoring:
      game.role_tech_debt_capacity.quality_manager + game.quality_monitoring_tech_debt_capacity,
  };
}

// Een getal met één decimaal, zoals de gemiddelde velocity per ontwikkelaar.
function formatDecimal(number) {
  return number.toLocaleString("nl-NL", {minimumFractionDigits: 1, maximumFractionDigits: 1});
}

function list(tagName, lines, game) {
  const result = document.createElement(tagName);
  result.append(...lines.map(line => textElement("li", fillIn(line, game))));
  return result;
}

function row(cellTagName, values) {
  const result = document.createElement("tr");
  result.append(...values.map(value => textElement(cellTagName, value)));
  return result;
}

// Het aantal ontwikkelaars (vanaf 1) en de gemiddelde velocity per ontwikkelaar bij dat aantal.
function velocityPerDeveloper(game) {
  const developers = game.velocity.map((_, count) => count).slice(1);
  return {developers, averages: developers.map(count => game.velocity[count] / count)};
}

// Een tabel met per aantal ontwikkelaars de velocity, hoeveel die stijgt met de laatste ontwikkelaar en het gemiddelde
// per ontwikkelaar.
function velocityTableBlock(game) {
  const {developers, averages} = velocityPerDeveloper(game);
  const table = document.createElement("table");
  table.className = "velocity-table";
  const head = document.createElement("thead");
  head.append(row("th", ["Aantal", "Velocity", "Delta", "Gemiddeld"]));
  const body = document.createElement("tbody");
  body.append(...developers.map((count, index) => {
    const delta = game.velocity[count] - game.velocity[count - 1];
    return row("td", [
      String(count), formatNumber(game.velocity[count]), `${delta < 0 ? "" : "+"}${formatNumber(delta)}`,
      formatDecimal(averages[index]),
    ]);
  }));
  table.append(head, body);
  return table;
}

// Een grafiek met per aantal ontwikkelaars de gemiddelde velocity per ontwikkelaar.
function velocityChartBlock(game) {
  const {developers, averages} = velocityPerDeveloper(game);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Gemiddelde velocity per ontwikkelaar, per aantal ontwikkelaars");
  renderBarChart(svg, {
    values: averages, labels: developers.map(String), axisLabel: "ontwikkelaars", format: formatDecimal, width: 360,
    height: 200,
  });
  const chart = document.createElement("figure");
  chart.className = "velocity-chart";
  chart.append(textElement("figcaption", "Gemiddelde velocity per ontwikkelaar"), svg);
  return chart;
}

// Een kaart in de kleur van een stap van de release, zoals "team" of "risks".
function cardElement(card, children) {
  const result = document.createElement("div");
  result.className = `card ${card}`;
  result.append(...children);
  return result;
}

// Een blok van de inhoud van een pagina.
function block(
  {heading, paragraph, bullets, numbered, items, velocityTable, velocityChart, images, card, content, sections, grid, from},
  game,
) {
  if (heading) return textElement("h3", fillIn(heading, game));
  if (paragraph) return textElement("p", fillIn(paragraph, game));
  if (bullets) return list("ul", bullets, game);
  if (numbered) return list("ol", numbered, game);
  if (velocityTable) return velocityTableBlock(game);
  if (velocityChart) return velocityChartBlock(game);
  if (grid) {
    const result = list("ul", [...grid, ...game[from].map(({label}) => label)], game);
    result.className = "instructions-grid";
    return result;
  }
  if (images) {
    const result = document.createElement("div");
    result.className = "instructions-images";
    result.append(...images.map(({src, alt}) => {
      const picture = document.createElement("img");
      picture.src = src;
      picture.alt = alt;
      return cardElement(card, [picture]);
    }));
    return result;
  }
  if (content) return cardElement(card, content.map(item => block(item, game)));
  if (sections) {
    const result = document.createElement("div");
    result.className = "instructions-sections";
    result.append(...sections.map(section => block(section, game)));
    return result;
  }
  const result = document.createElement("dl");
  for (const [label, lines] of items) {
    result.append(textElement("dt", fillIn(label, game)), ...lines.map(line => textElement("dd", fillIn(line, game))));
  }
  return result;
}

function button(text, label, disabled, onClick) {
  const result = document.createElement("button");
  result.type = "button";
  result.className = "secondary";
  result.textContent = text;
  result.setAttribute("aria-label", label);
  result.disabled = disabled;
  result.addEventListener("click", onClick);
  return result;
}

// Geef aan of de laatste pagina van de instructies voor de ronde van het spel op het scherm staat.
export function lastInstructionsPage(game) {
  return game.instructions_page === INSTRUCTIONS[game.round].length - 1;
}

// Toon een pagina (0 is de eerste) van de instructies voor de ronde van het spel in de container en de knoppen om te
// bladeren in de navigatie. Een klik op een knop roept onTurn aan met de nieuwe pagina.
export function renderInstructions(container, navigation, game, page, onTurn) {
  const key = `${game.round} ${page}`;
  if (container.dataKey === key) return;  // Dezelfde pagina: laat die staan, zodat het scherm niet flikkert.
  container.dataKey = key;
  const pages = INSTRUCTIONS[game.round];
  const values = instructionValues(game);
  const {title, content, image} = pages[page];
  const text = document.createElement("div");
  text.className = "instructions-text";
  text.append(textElement("h2", fillIn(title, values)), ...content.map(item => block(item, values)));
  const body = document.createElement("div");
  body.className = "instructions-body";
  body.append(text);
  if (image) {
    const picture = document.createElement("img");
    picture.src = image.src;
    picture.alt = image.alt;
    body.append(picture);
  }
  navigation.replaceChildren(
    button("◀ Vorige", "Vorige pagina", page === 0, () => onTurn(page - 1)),
    textElement("span", `Pagina ${page + 1} van ${pages.length}`),
    button("Volgende ▶", "Volgende pagina", page === pages.length - 1, () => onTurn(page + 1)),
  );
  container.replaceChildren(body);
}
