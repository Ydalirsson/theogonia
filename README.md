# Theogonia

Eine Info-Website über die Götter und Gestalten der griechischen, nordischen und ägyptischen Mythologie. Herzstück ist ein
interaktiver Stammbaum, der Verwandtschaften als **Graph** darstellt – inklusive widersprüchlicher Überlieferungen
mit Belegstellen aus den antiken Quellen.

## Tech-Stack

| Bereich         | Technologie                                                                          |
| --------------- | ------------------------------------------------------------------------------------ |
| Framework       | [Astro](https://astro.build) (statische Seiten, interaktive Teile als React-Islands) |
| Inhalte         | Astro Content Collections – eine Markdown-Datei pro Figur, Schema mit Zod            |
| Graph-Ansicht   | [React Flow](https://reactflow.dev) (`@xyflow/react`)                                |
| Graph-Layout    | [ELK](https://eclipse.dev/elk/) (`elkjs`, Algorithmus „layered“)                     |
| Styling         | Tailwind CSS 4 + Typography-Plugin                                                   |
| CI              | GitHub Actions (Typprüfung + Build; Veröffentlichung auf GitHub Pages optional)      |

## Schnellstart

Voraussetzung: Node.js 22 (siehe `.nvmrc`).

```bash
npm install
npm run dev       # Entwicklungsserver auf http://localhost:4321
npm run check     # Typprüfung
npm run build     # statische Seite nach dist/
npm run preview   # gebaute Seite lokal ansehen
```

`npm run dev` ist nur zum Entwickeln gedacht. Die fertige Seite entsteht mit `npm run build` und liegt danach in `dist/`.
Sie braucht keinen Node-Server, jeder Webserver für statische Dateien genügt. Zum Veröffentlichen die Adresse mitgeben,
damit die Seiten ihre kanonische URL kennen:

```bash
SITE_URL=https://example.org npm run build
SITE_URL=https://example.org BASE_PATH=/unterordner npm run build   # falls die Seite nicht unter / liegt
```

## Projektstruktur

```
├── .github/workflows/ci.yml       Typprüfung und Build (GitHub Pages optional)
├── public/                        statische Dateien (Favicon, später Bilder)
└── src/
    ├── content.config.ts          Schema der Content Collections
    ├── content/
    │   ├── egyptian/              ägyptische Mythologie, aufgebaut wie greek/
    │   ├── norse/                 nordische Mythologie, aufgebaut wie greek/
    │   └── greek/                 griechische Mythologie
    │       ├── figures/           Figuren, ein Ordner je Gruppe
    │       │   ├── olympian/      eine Datei pro Figur, z. B. zeus.md (Dateiname = ID)
    │       │   └── …
    │       ├── epochs.yaml        Epochen und Ereignisse des Zeitstrahls
    │       └── sources.yaml       antike Quellen (Hesiod, Homer, …)
    ├── lib/
    │   ├── family.ts              Graph-Modell: Aufbau, Prüfung, Filter, Fokus-Ausschnitt
    │   ├── data.ts                lädt die Collections und baut das Graph-Modell
    │   ├── figure-loader.ts       liest die Figuren; Ordner = Mythologie und Gruppe, Dateiname = ID
    │   ├── mythologies.ts         alle Mythologien: Adresse, Gruppen, Farben und Bereiche
    │   ├── dating.ts              antike Zeitrechnungen und Jahreszahlen des Zeitstrahls
    │   ├── names.ts               skandinavische und deutsche Namensform, auch im Fließtext
    │   ├── naming.client.ts       Stellung des Namensschalters im Browser
    │   ├── scripts.ts             Namen in griechischen Großbuchstaben und Runen (älteres Futhark), nur als Gestaltung
    │   ├── symbols.ts             Zeichen hinter den Namen (Planetenzeichen, Attribute) als SVG
    │   ├── site.ts                Titel und Beschreibung der Seite
    │   └── url.ts                 Links innerhalb einer Mythologie, mit Basis-Pfad
    ├── components/
    │   ├── GroupMenu.astro        Gruppen als Speisekarte
    │   ├── NameSwitch.astro       Schalter für deutsche Namen im Seitenkopf
    │   ├── Name.astro             ein Name in beiden Formen (NamedText.astro: ein ganzer Text)
    │   ├── homes.ts               Startseite und Erkennungszeichen je Mythologie
    │   ├── graph/                 interaktiver Stammbaum, gilt für alle Mythologien
    │   │   ├── FullscreenGraph.astro  Einbettung über den ganzen Bildschirm
    │   │   ├── FamilyGraph.tsx    React-Island mit Auswahl, Filter und Legende
    │   │   ├── elements.tsx       Knoten- und Kantentypen
    │   │   ├── layout.ts          automatisches Layout mit ELK
    │   │   └── layout.client.ts   Layout im Browser: vorberechnet laden oder live berechnen
    │   ├── greek/                 nur griechisch: Startseite, Amphore, Inschrift, antike Jahreszahlen
    │   ├── norse/                 nur nordisch: Startseite, Runenstein und Yggdrasil
    │   ├── egyptian/              nur ägyptisch: Startseite, Sarg und Nilkarte
    │   └── ribbon.ts              Bänder entlang von Kurven, für Schlangen, Äste und den Nil
    ├── layouts/
    │   ├── Document.astro         Grundgerüst mit Kopfdaten
    │   └── BaseLayout.astro       Kopfleiste, Navigation und Fußzeile innerhalb einer Mythologie
    ├── pages/
    │   ├── index.astro            Startseite mit der Auswahl der Mythologie
    │   ├── 404.astro              Fehlerseite für unbekannte Adressen
    │   └── [mythology]/           dieselben Seiten je Mythologie, z. B. /griechisch/…
    │       ├── index.astro        Startseite der Mythologie
    │       ├── figuren/           Übersicht und Detailseite je Figur
    │       ├── stammbaum/         Vollbild-Stammbaum (?fokus=zeus&tiefe=2) oder Karte mit einem Baum je Ort
    │       ├── zeitstrahl.astro   Zeitstrahl mit Epochen und Ereignissen
    │       └── data/              Graph-Daten und fertiges Layout als statisches JSON
    └── styles/global.css
```

## Eine Figur hinzufügen

Neue Datei `src/content/greek/figures/<gruppe>/<id>.md` anlegen. Die ID ist der Dateiname und wird für Verweise genutzt
(nur Kleinbuchstaben, Ziffern, Bindestriche). Sie muss über alle Ordner hinweg eindeutig sein.

Der Ordner bestimmt die Gruppe. Um eine Figur umzusortieren, verschiebt man nur die Datei, Verweise bleiben gültig:

| Ordner       | Gruppe              | Ordner     | Gruppe              |
| ------------ | ------------------- | ---------- | ------------------- |
| `primordial` | Urgottheiten        | `nymph`    | Nymphen             |
| `titan`      | Titanen             | `creature` | Riesen & Fabelwesen |
| `olympian`   | Olympier            | `hero`     | Halbgötter & Heroen |
| `deity`      | Weitere Gottheiten  | `mortal`   | Sterbliche          |

Große Gruppen lassen sich bei Bedarf weiter unterteilen, z. B. `hero/troja/hektor.md`. Es zählt der oberste Ordner.

```markdown
---
name: Aphrodite
original: Ἀφροδίτη # Name in der Originalsprache
roman: Venus # nur griechische Figuren
aliases: [Kypris, Kythereia]
icon: venus # optional, Zeichen hinter dem Namen aus src/lib/symbols.ts
domains: [Liebe, Schönheit]
symbols: [Taube, Myrte]
parentage: # mehrere Einträge = abweichende Überlieferungen
  - parents: [uranos] # ein Elternteil ist erlaubt
    source: hesiod-theogonie # ID aus sources.yaml
    ref: "188–200" # Belegstelle (optional)
    note: aus dem Meeresschaum geboren # optional
  - parents: [dione, zeus]
    source: homer-ilias
    ref: "5.370–371"
partners: # nur für Paare ohne gemeinsame Kinder
  - id: hephaistos
    source: homer-odyssee
members: [] # nur für Gruppen wie die Musen: die einzelnen Namen
---

Fließtext über die Figur (Markdown).
```

Paare mit Kindern ergeben sich automatisch aus `parentage` und müssen nicht unter `partners` stehen.

Hat ein Elternteil keinen eigenen Eintrag, steht sein Name in `otherParent`. Nennt die Quelle ihn nicht, lautet der
Wert `ungenannt`. Ohne die Angabe gilt ein einzelner Elternteil als allein (z. B. Hera und Hephaistos bei Hesiod):

```yaml
parentage:
  - parents: [epaphos]
    otherParent: Memphis
    source: apollodor-bibliotheke
    ref: "2.1.4"
```

Verweist eine Angabe auf eine unbekannte Figur oder Quelle, liegt eine Datei im falschen Ordner oder gibt es eine ID
doppelt, **bricht der Build mit einer Fehlermeldung ab**.

## Ein Ereignis im Zeitstrahl ergänzen

Epochen und Ereignisse stehen in `src/content/greek/epochs.yaml`, in der Reihenfolge, in der sie erscheinen:

```yaml
- title: Kadmos gründet Theben
  text: Er sucht seine Schwester Europa …
  dates: # nur Jahreszahlen, die ein antiker Autor nennt
    - { year: 1518, by: paros } # Jahr v. Chr. und Zeitrechnung aus src/lib/dating.ts
  label: Theben gegründet # optional: Eintrag auf der maßstäblichen Übersicht
  figures: [kadmos, europa] # IDs, der Build prüft sie
  source: Parische Chronik 7; Pseudo-Apollodor, Bibliotheke 3.4.1–2
```

Ohne antike Jahreszahl steht statt `dates` eine Angabe in Worten: `when: zwei Generationen vor Troja`. Der Abstand zu
heute und zu Trojas Fall wird beim Build berechnet.

## Eine Mythologie hinzufügen

1. In `src/lib/mythologies.ts` einen Eintrag anlegen, z. B. `celtic`: Adresse (`keltisch`), Gruppen mit ihrem
   Aussehen, Startfigur des Stammbaums, Texte und Zierschrift. `norse` ist ein gutes Vorbild.
2. Den Ordner `src/content/celtic/` anlegen, aufgebaut wie `greek`: `figures/<gruppe>/<id>.md`, `sources.yaml` und
   `epochs.yaml`. Verweise gelten nur innerhalb einer Mythologie, gleiche IDs in verschiedenen sind erlaubt.
3. Eine Startseite und ein Erkennungszeichen gestalten, z. B. `src/components/celtic/Home.astro`, und in
   `src/components/homes.ts` eintragen.
4. In `src/styles/global.css` unter `[data-mythology='celtic']` Farben, Schriften, Hintergrund und Zierband
   festlegen. Was dort fehlt, sieht aus wie im griechischen Teil.

Figurenliste, Detailseiten, Stammbaum und Zeitstrahl entstehen dann von selbst, und die Mythologie erscheint im
Seitenkopf und auf der Startseite zur Auswahl.

## Datenmodell des Graphen

Eltern werden nicht direkt mit ihren Kindern verbunden. Jede Verbindung (ein oder zwei Elternteile) ist ein eigener
kleiner Knoten:

```
Zeus ──┐
       ├──(●)──┬──> Ares
Hera ──┘       └──> Hephaistos   (laut Homer)

Hera ────(○)─────> Hephaistos    (laut Hesiod, ohne Vater)
```

Damit lassen sich Geburten mit nur einem Elternteil, viele Partner und widersprüchliche Quellen einheitlich
abbilden. Hat ein Kind mehrere Abstammungen, zeigt der Graph die Kanten gestrichelt und mit dem Namen der Quelle an.
Jede Quelle lässt sich in der Legende ein- und ausblenden.

## Darstellung des Stammbaums

Die Generationen stehen als Spalten von links nach rechts. Damit der Baum mit wachsender Figurenzahl lesbar bleibt,
vereinfacht `layout.ts` ihn vor der Berechnung:

- **Startansicht:** Alle Figuren, das Fenster steht in Lesegröße bei Zeus (`center` in `mythologies.ts`). Ihr Layout
  entsteht schon beim Build (`/griechisch/data/overview.json`), weil die Berechnung mehrere Sekunden dauert. Jede andere Auswahl
  berechnet der Browser selbst.
- **Lesegröße:** Passt eine Auswahl nicht lesbar ins Bild, startet sie bei Zeus oder, falls er fehlt, bei der Figur mit
  den meisten Verbindungen. Der Knopf unten links zeigt alles auf einmal.
- **Bereiche und Gruppen:** Unter „Ansicht“ stehen fertige Bereiche wie
  „Nur Titanen“ (`?bereich=titanen`, siehe `mythologies.ts`), in der Legende lässt sich jede Gruppe einzeln ein- und
  ausblenden (`?gruppen=titan,nymph`). Ausgeblendete Eltern bleiben als Markierung wie „mit Zeus“ stehen.
- **Markierung statt Linie:** Wer an mindestens fünf sichtbaren Verbindungen beteiligt ist (vor allem Zeus), behält
  nur die kinderreichste als Linie. An den übrigen steht „mit Zeus“. Steht die Figur selbst im Fokus, bleiben alle
  Linien und beginnen als gemeinsamer Strang.
- **Geschwisterkarten:** In Übersichten und ab 30 Figuren teilen sich Geschwister ohne eigene Verbindungen eine Karte.
- **Hervorhebung:** Beim Überfahren oder Ansteuern per Tastatur bleiben nur Eltern, Partner und Kinder hell. Ein Klick
  fixiert das (Lösen: erneuter Klick, Klick ins Leere oder Escape), ein Doppelklick öffnet den Eintrag.

Die Berechnung läuft in einem Web Worker. Kartengrößen stehen in `layout.ts` **und** `global.css` und müssen
zusammenpassen.

## Orte

Eine Mythologie kann ihre Figuren auf Orte verteilen, die nordische auf die neun Welten, die ägyptische auf die
Götterstädte am Nil. Dann beginnt der Stammbaum mit einer Karte (`Yggdrasil.astro`, `NileMap.astro`), und jeder Ort hat
einen eigenen Stammbaum, z. B. `/nordisch/stammbaum/asgard/`. Alles zusammen gibt es unter `/stammbaum/alles/`.

- Die Orte stehen unter `places` in `mythologies.ts`, die Karte ist in `src/components/homes.ts` eingetragen.
- Jede Gruppe hat einen Standardort. In der Figurendatei lässt er sich überschreiben, mit einem Vermerk für alles, was
  besonders oder unsicher ist: `place: joetunheim` und `placeNote: lebt bei den Asen in Asgard`.
- Eine Figur kann an mehreren Orten zu Hause sein, der wichtigste steht vorn: `place: [theben, kom-ombo]`.
- Erzählt man eine Verwandtschaft nur an einem Ort so, bekommt die einzelne Angabe unter `parentage` oder `partners`
  ebenfalls ein `place`. Die Stammbäume anderer Orte lassen sie weg, der gemeinsame zeigt alles. So ist Chons in Theben
  das Kind von Amun und Mut, in Kom Ombo das von Sobek und Hathor.
- In der nordischen Mythologie zählt die Herkunft, außer eine Quelle weist der Figur einen eigenen Platz zu (Hel,
  Midgardschlange).
- Verwandte an anderen Orten stehen als Markierung an der Linie und führen in den Stammbaum dort. Figuren ohne
  Verwandtschaft sammelt die Liste „Außerdem hier“.

## Deutsche Namen

Im nordischen Teil stellt ein Schalter im Seitenkopf die Namen um, von Odin, Thor und Sigurd auf Wotan, Donar und
Siegfried. Er wirkt auf Listen, Texte, Zeitstrahl, Karte und Stammbaum, und der Browser merkt sich die Wahl.

```yaml
name: Freyr
original: Freyr
german: Froh # nur, wenn es wirklich eine andere deutsche Form gibt
germanNote: bei Richard Wagner # optional: woher sie stammt
```

- Ohne `german` steht der Name in beiden Stellungen gleich da. Bloße Umschriften wie „Widar“ gehören nicht hinein. Steht
  die deutsche Form schon unter `name`, `original` oder `aliases`, bricht der Build ab, damit nichts doppelt erscheint.
- In Texten steht immer die skandinavische Form, auch im Genitiv (Odins). Die deutsche setzt der Build daneben, und
  `global.css` blendet eine der beiden aus. Zitate in „…“ bleiben unverändert, das hilft auch bei Sätzen über einen Namen.
- Passt die deutsche Form nicht einfach an die Stelle des Namens, nennt `germanReplaces` den Wortlaut: Aus „der Wolf
  Fenrir“ wird „der Fenriswolf“, ein einzelnes „Fenrir“ bleibt.
- Eine andere Mythologie bekommt den Schalter mit `germanNames: true` in `mythologies.ts`.

## Hieroglyphen

Ägyptische Figuren können unter `glyphs` ihren Namen in Hieroglyphen haben. Geladen wird zuerst eine kleine Schriftdatei
mit den Zeichen, die in den Figurendateien vorkommen. Fehlt darin eines, holt der Browser den vollen Satz nach, neue
Zeichen funktionieren also ohne weiteres Zutun. Wer die kleine Datei erneuern will, braucht `fonttools` (`pyftsubset` mit
`--unicodes`) und trägt die Zeichen in `global.css` bei `unicode-range` nach.

## Gruppen

Göttergruppen wie Musen, Horen, Moiren und Chariten sind jeweils **ein** Knoten (z. B. `musen.md`), die einzelnen
Namen stehen in `members`. So bleibt der Stammbaum lesbar. Bei Bedarf lässt sich jede Gruppe später in einzelne
Figuren aufteilen.

## GitHub Actions und GitHub Pages (optional)

Der Workflow `.github/workflows/ci.yml` prüft und baut die Seite bei jedem Push und Pull Request.
Veröffentlicht wird nur, wenn du es ausdrücklich einschaltest:

1. Unter **Settings → Secrets and variables → Actions → Variables** die Repository-Variable
   `DEPLOY_PAGES` mit dem Wert `true` anlegen.
2. Unter **Settings → Pages → Build and deployment** als Quelle **GitHub Actions** wählen.

Danach veröffentlicht jeder Push auf `main` die Seite. URL und Unterpfad (`/<repo-name>/`) ermittelt der Workflow
automatisch; lokal läuft die Seite unter `/`.

## Mögliche nächste Schritte

- Weitere Figuren und Quellen ergänzen (z. B. Daidalos, Atalante, Meleagros, die Nachkommen des Herakles; Quellen wie
  Pindar, die Tragiker oder Hyginus).
- Grunddaten aus [Wikidata](https://www.wikidata.org) importieren (Eigenschaften P22 Vater, P25 Mutter,
  P26 Ehepartner, P40 Kind; Lizenz CC0) und anschließend redaktionell prüfen.
- Volltextsuche mit [Pagefind](https://pagefind.app) (statisch, ohne Server).
- Bilder von [Wikimedia Commons](https://commons.wikimedia.org) (Vasenmalerei, Statuen – Lizenz pro Bild prüfen).
- Suche nach Verwandtschaftspfaden („Wie sind Herakles und Achilleus verwandt?“), z. B. mit `graphology`.
