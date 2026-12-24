import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';
import { CATEGORY_KEYS } from './lib/categories';
import { DATING_KEYS } from './lib/dating';
import { figureLoader } from './lib/figure-loader';
import { SYMBOL_KEYS } from './lib/symbols';

/** Jede Mythologie hat ihren eigenen Ordner mit Figuren, Quellen und Epochen. */
const GREEK = 'src/content/greek';

/** Verweis auf eine andere Figur oder Quelle über ihre ID (= Dateiname ohne .md). */
const id = z.string().regex(/^[a-z0-9-]+$/, 'IDs bestehen nur aus Kleinbuchstaben, Ziffern und Bindestrichen');

/** Antike Quellen, auf die sich Abstammungs- und Partnerangaben beziehen. */
const sources = defineCollection({
  loader: file(`${GREEK}/sources.yaml`),
  schema: z.object({
    author: z.string(),
    title: z.string(),
    date: z.string(),
    /** Ungefähres Jahr (negativ = v. Chr.), nur für die chronologische Sortierung. */
    year: z.number().int(),
  }),
});

/** Eine Figur pro Markdown-Datei, sortiert in Ordner je Gruppe (siehe figure-loader.ts). */
const figures = defineCollection({
  loader: figureLoader(`${GREEK}/figures`),
  schema: z.object({
    name: z.string(),
    greek: z.string().optional(),
    roman: z.string().optional(),
    aliases: z.array(z.string()).default([]),
    /** Kommt aus dem Ordnernamen, nicht aus der Datei. */
    category: z.enum(CATEGORY_KEYS),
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
        }),
      )
      .default([]),
  }),
});

/** Zeitstrahl: Epochen mit ihren Ereignissen in der Reihenfolge, in der sie auf der Seite stehen. */
const epochs = defineCollection({
  loader: file(`${GREEK}/epochs.yaml`),
  schema: z.object({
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
  }),
});

export const collections = { figures, sources, epochs };
