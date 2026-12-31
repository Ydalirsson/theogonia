import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { DATING_KEYS } from './lib/dating';
import { figureLoader } from './lib/figure-loader';
import { MYTHOLOGY_KEYS } from './lib/mythologies';
import { SYMBOL_KEYS } from './lib/symbols';

/** Jede Mythologie hat hier ihren eigenen Ordner mit Figuren, Quellen und Epochen (siehe src/lib/mythologies.ts). */
const CONTENT = 'src/content';

/** Eine YAML-Datei je Mythologie; die ID des Eintrags ist der Ordner, z. B. `greek`. */
const perMythology = (name: string) =>
  glob({ pattern: `*/${name}.yaml`, base: CONTENT, generateId: ({ entry }) => entry.split('/')[0]! });

/** Verweis auf eine andere Figur oder Quelle über ihre ID (= Dateiname ohne .md). */
const id = z.string().regex(/^[a-z0-9-]+$/, 'IDs bestehen nur aus Kleinbuchstaben, Ziffern und Bindestrichen');

/** Antike Quellen, auf die sich Abstammungs- und Partnerangaben beziehen. */
const sources = defineCollection({
  loader: perMythology('sources'),
  schema: z.record(
    id,
    z.object({
      /** Fehlt bei Texten, deren Verfasser niemand kennt. */
      author: z.string().optional(),
      /** Kurzname an den Linien des Stammbaums; ohne Angabe steht dort der Autor oder der Titel. */
      label: z.string().optional(),
      title: z.string(),
      date: z.string(),
      /** Ungefähres Jahr (negativ = v. Chr.), nur für die chronologische Sortierung. */
      year: z.number().int(),
    }),
  ),
});

/** Eine Figur pro Markdown-Datei, sortiert in Ordner je Mythologie und Gruppe (siehe figure-loader.ts). */
const figures = defineCollection({
  loader: figureLoader(CONTENT),
  schema: z.object({
    name: z.string(),
    /** Name in der Originalsprache und -schrift, z. B. Ἀφροδίτη. */
    original: z.string().optional(),
    /** Römische Entsprechung, nur bei griechischen Figuren. */
    roman: z.string().optional(),
    /** Deutsche Form des Namens, nur bei nordischen Figuren und nur, wenn sie anders lautet, z. B. Wotan für Odin. */
    german: z.string().optional(),
    /** Woher die deutsche Form kommt, z. B. „im Nibelungenlied“. */
    germanNote: z.string().optional(),
    /** Wortlaut, den die deutsche Form im Fließtext ersetzt, falls nicht einfach der Name: `Wolf Fenrir`. */
    germanReplaces: z.string().optional(),
    aliases: z.array(z.string()).default([]),
    /** Mythologie und Gruppe kommen aus den Ordnernamen, nicht aus der Datei. */
    mythology: z.enum(MYTHOLOGY_KEYS),
    category: z.string(),
    /** Name in Hieroglyphen, für die Zierschrift auf der Figurenseite. */
    glyphs: z.string().optional(),
    /**
     * Orte, z. B. `asgard` oder `[theben, kom-ombo]`, der wichtigste zuerst; ohne Angabe der Ort der Gruppe.
     * Siehe `places` in src/lib/mythologies.ts. Eine einzelne Angabe macht figure-loader.ts zur Liste.
     */
    place: z.array(z.string()).optional(),
    /** Was am Ort besonders oder unsicher ist, z. B. „lebt in Asgard“. */
    placeNote: z.string().optional(),
    /** Zeichen hinter dem Namen, siehe src/lib/symbols.ts. */
    icon: z.enum(SYMBOL_KEYS).optional(),
    domains: z.array(z.string()).default([]),
    symbols: z.array(z.string()).default([]),
    /** Für Gruppen wie die Musen: die einzelnen Mitglieder (werden nicht als eigene Knoten gezeigt). */
    members: z.array(z.string()).default([]),
    /**
     * Abstammung. Mehrere Einträge = widersprüchliche Überlieferungen.
     * Ein Eintrag mit nur einem Elternteil ist erlaubt (z. B. Hephaistos bei Hesiod).
     */
    parentage: z
      .array(
        z.object({
          parents: z.array(id).min(1).max(2),
          /**
           * Zweiter Elternteil ohne eigenen Eintrag, z. B. `Memphis`, oder `ungenannt`, wenn die
           * Quelle keinen nennt. Fehlt die Angabe, gilt ein einzelner Elternteil als allein (z. B. Nyx).
           */
          otherParent: z.string().optional(),
          source: id,
          ref: z.string().optional(),
          note: z.string().optional(),
          /** Nur an diesem Ort erzählt man es so; die Stammbäume anderer Orte lassen die Angabe weg. */
          place: z.string().optional(),
        }),
      )
      .default([]),
    /** Partnerschaften ohne gemeinsame Kinder (Paare mit Kindern ergeben sich aus `parentage`). */
    partners: z
      .array(
        z.object({
          id,
          source: id,
          ref: z.string().optional(),
          place: z.string().optional(),
        }),
      )
      .default([]),
  }).refine(({ german, name, original, aliases }) => !german || ![name, original, ...aliases].includes(german), {
    path: ['german'],
    message: 'Die deutsche Form steht schon unter name, original oder aliases und wäre doppelt',
  }),
});

/** Zeitstrahl: Epochen mit ihren Ereignissen in der Reihenfolge, in der sie auf der Seite stehen. */
const epochs = defineCollection({
  loader: perMythology('epochs'),
  schema: z.record(id, z.object({
    order: z.number().int(),
    title: z.string(),
    /** Kurzer Name für die Sprungmarken. */
    short: z.string(),
    /** Zeitraum in Worten, z. B. `ohne Jahreszahlen`. */
    span: z.string(),
    text: z.string(),
    events: z
      .array(
        z.object({
          title: z.string(),
          text: z.string(),
          /** Antike Datierungen, die wichtigste zuerst. `year` ist das Jahr v. Chr., in dem das attische Jahr begann. */
          dates: z
            .array(
              z.object({
                year: z.number().int().positive(),
                by: z.enum(DATING_KEYS),
                /** Runde Angabe wie „rund 900 Jahre vor meiner Zeit“. */
                approx: z.boolean().default(false),
                /** Zahl auf dem Stein beschädigt oder ergänzt. */
                uncertain: z.boolean().default(false),
              }),
            )
            .default([]),
          /** Zeitangabe in Worten: Dauer oder Abstand zu einem anderen Ereignis. */
          when: z.string().optional(),
          /** Kurzer Name auf der maßstäblichen Übersicht; ohne Angabe erscheint das Ereignis dort nicht. */
          label: z.string().optional(),
          figures: z.array(id).default([]),
          source: z.string(),
        }),
      )
      .min(1),
  })),
});

export const collections = { figures, sources, epochs };
