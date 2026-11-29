// The live Cloude catalogue — same rules as the website's frontend/lib/cloudes-catalogue.ts:
// the built-in catalogue (cloudes-data.ts) with the admin's changes from GET /cloudes on top.
//
// - Built-in Cloudes keep their name, icon and groups; categories the admin deleted drop out,
//   renamed ones take the new name, new ones join the Cloude's loose ("other") categories.
// - Cloudes the admin added come after the built-in ones.
// - If the server can't be reached, the built-in catalogue is used unchanged.

import { useQuery } from '@tanstack/react-query';
import { api } from '../api/endpoints';
import type { RemoteCloude } from '../api/types';
import { cloudes as builtInCloudes, type Cloude, type CloudeCategory } from './cloudes-data';

// The seed still creates the old "Jobs Cloude"; Jobs & Freelancing lives under 'software'.
const RETIRED_CLOUDE_SLUGS = new Set(['jobs']);
const builtInSlugs = new Set(builtInCloudes.map((c) => c.slug));

function withRemote(cloude: Cloude, remote: RemoteCloude): Cloude {
  const names = new Map(remote.categories.map((c) => [c.slug, c.name]));
  const known = new Set(cloude.categories.map((c) => c.slug));
  const added = remote.categories.filter((c) => !known.has(c.slug)).map((c) => ({ name: c.name, slug: c.slug }));
  const unchanged = added.length === 0 && cloude.categories.every((c) => names.get(c.slug) === c.name);
  if (unchanged) return cloude;

  const live = (items: CloudeCategory[]) =>
    items.filter((c) => names.has(c.slug)).map((c) => ({ ...c, name: names.get(c.slug)! }));

  const categories = live(cloude.categories);
  // New categories go before a trailing "Other Services / Products", which stays last.
  if (categories.at(-1)?.slug.startsWith('other')) categories.splice(categories.length - 1, 0, ...added);
  else categories.push(...added);

  const groups = cloude.groups?.map((g) => ({ ...g, items: live(g.items) })).filter((g) => g.items.length > 0);
  return { ...cloude, categories, groups };
}

function customCloude(remote: RemoteCloude): Cloude {
  return {
    name: remote.name,
    slug: remote.slug,
    description: remote.description ?? '',
    icon: remote.icon || 'Layers',
    categories: remote.categories.map((c) => ({ name: c.name, slug: c.slug })),
    sidebarBrowse: true,
  };
}

export function mergeCatalogue(remote: RemoteCloude[] | null | undefined): Cloude[] {
  if (!Array.isArray(remote) || remote.length === 0) return builtInCloudes;
  const bySlug = new Map(remote.map((r) => [r.slug, r]));
  const builtIn = builtInCloudes.flatMap((c) => {
    const r = bySlug.get(c.slug);
    return r ? [withRemote(c, r)] : [];
  });
  const custom = remote
    .filter((r) => !builtInSlugs.has(r.slug) && !RETIRED_CLOUDE_SLUGS.has(r.slug))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(customCloude);
  return [...builtIn, ...custom];
}

/** The live catalogue. Shows the built-in one straight away and swaps in the admin's version. */
export function useCatalogue(): Cloude[] {
  const { data } = useQuery({
    queryKey: ['cloudes'],
    queryFn: api.cloudes.list,
    staleTime: 5 * 60_000,
    select: mergeCatalogue,
  });
  return data ?? builtInCloudes;
}

export function useCloude(slug: string | undefined): Cloude | undefined {
  const catalogue = useCatalogue();
  return slug ? catalogue.find((c) => c.slug === slug) : undefined;
}

/** A category's group icon within its Cloude ("Layers" for loose ones). */
export function categoryIcon(cloude: Cloude | undefined, categorySlug: string): string {
  return cloude?.groups?.find((g) => g.items.some((it) => it.slug === categorySlug))?.icon ?? 'Layers';
}

export type { Cloude, CloudeCategory };
