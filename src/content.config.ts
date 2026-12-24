import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { CATEGORY_KEYS } from './lib/categories';
import { SYMBOL_KEYS } from './lib/symbols';

/** Verweis auf eine andere Figur oder Quelle über ihre ID (= Dateiname ohne .md). */
const id = z.string().regex(/^[a-z0-9-]+$/, 'IDs bestehen nur aus Kleinbuchstaben, Ziffern und Bindestrichen');

/** Antike Quellen, auf die sich Abstammungs- und Partnerangaben beziehen. */
const sources = defineCollection({
  loader: file('src/content/sources.yaml'),
  schema: z.object({
    author: z.string(),
    title: z.string(),
    date: z.string(),
    /** Ungefähres Jahr (negativ = v. Chr.), nur für die chronologische Sortierung. */
    year: z.number().int(),
  }),
});

/** Eine Figur pro Markdown-Datei in src/content/figures/. */
const figures = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/figures' }),
  schema: z.object({
    name: z.string(),
    greek: z.string().optional(),
    roman: z.string().optional(),
    aliases: z.array(z.string()).default([]),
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

export const collections = { figures, sources };
