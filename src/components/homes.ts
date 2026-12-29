/** Was jede Mythologie an eigenen Bausteinen mitbringt. Eine neue muss hier eingetragen werden, sonst meldet es die Typprüfung. */
import type { MythologyKey } from '../lib/mythologies';
import Coffin from './egyptian/Coffin.astro';
import EgyptianHome from './egyptian/Home.astro';
import NileMap from './egyptian/NileMap.astro';
import Amphora from './greek/Amphora.astro';
import GreekHome from './greek/Home.astro';
import NorseHome from './norse/Home.astro';
import Runestone from './norse/Runestone.astro';
import Yggdrasil from './norse/Yggdrasil.astro';

type Component = typeof GreekHome;

/** Startseite, z. B. /griechisch/. */
export const HOMES: Record<MythologyKey, Component> = { greek: GreekHome, norse: NorseHome, egyptian: EgyptianHome };

/** Erkennungszeichen in der Auswahl auf „/“, hochkant im Verhältnis der Amphore (440 × 744). */
export const EMBLEMS: Record<MythologyKey, Component> = { greek: Amphora, norse: Runestone, egyptian: Coffin };

/** Karte am Anfang des Stammbaums, für Mythologien mit Orten (`places` in mythologies.ts). */
export const MAPS: Partial<Record<MythologyKey, Component>> = { norse: Yggdrasil, egyptian: NileMap };
