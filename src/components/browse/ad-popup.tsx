import { useQuery } from '@tanstack/react-query';
import * as Linking from 'expo-linking';
import { router, type Href } from 'expo-router';
import { ArrowUpRight, ChevronLeft, ChevronRight, Sparkles, Store, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { api } from '@/lib/api/endpoints';
import type { Advertisement } from '@/lib/api/types';
import { useAuth } from '@/lib/auth/store';
import { SITE_URL } from '@/lib/config';
import { cn } from '@/lib/cn';
import { openWebsite } from '@/lib/share';
import { useTheme } from '@/lib/theme/theme-provider';
import { MutedText, Text } from '../ui/text';
import { Photo } from './photo';

const KIND = {
  SHOP: { label: 'Featured shop', cta: 'Visit shop', icon: Store },
  SERVICE: { label: 'Featured service', cta: 'View service', icon: Sparkles },
} as const;

/** Website paths the app has its own screens for — those links stay in the app. */
const APP_PATHS = /^\/(listing|cloudes|jobs)\//;

function openAdLink(link: string) {
  const path = link.startsWith(SITE_URL) ? link.slice(SITE_URL.length) : link;
  if (path.startsWith('/') && APP_PATHS.test(path)) router.push(path as Href);
  else if (path.startsWith('/')) openWebsite(`${SITE_URL}${path}`);
  else void Linking.openURL(link);
}

/**
 * The admin's advertisements (website: advertisement-popup.tsx). Pops up for a signed-in
 * buyer or seller; an ad keeps coming back until they've seen it and closed the pop-up.
 */
export function AdPopup() {
  const { colors } = useTheme();
  const user = useAuth((s) => s.user);
  const eligible = user?.role === 'BUYER' || user?.role === 'SELLER';
  const [dismissed, setDismissed] = useState(false);
  const [index, setIndex] = useState(0);
  const viewed = useRef(new Set<string>());

  const { data: ads = [] } = useQuery({
    queryKey: ['advertisements', 'pending', user?.id],
    queryFn: api.advertisements.pending,
    enabled: eligible,
    staleTime: Infinity,
  });

  const open = eligible && !dismissed && ads.length > 0;
  const ad: Advertisement | undefined = open ? ads[Math.min(index, ads.length - 1)] : undefined;

  useEffect(() => {
    if (ad) viewed.current.add(ad.id);
  }, [ad]);

  function close() {
    setDismissed(true);
    const ids = [...viewed.current];
    if (ids.length) api.advertisements.markSeen(ids).catch(() => {});
  }

  if (!ad) return null;
  const meta = KIND[ad.kind] ?? KIND.SHOP;
  const go = (step: number) => setIndex((i) => (i + step + ads.length) % ads.length);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View className="flex-1 items-center justify-center bg-black/70 px-6">
        <View className="w-full max-w-[420px] overflow-hidden rounded-[28px] bg-surface">
          <View className="aspect-[3/2]">
            <Photo uri={ad.imageUrl} width={900} shade="full" label={ad.name} />
            <View className="absolute left-4 top-4 rounded-full bg-black/45 px-2.5 py-1">
              <Text className="font-body-bold text-[10px] uppercase tracking-wider text-white">Sponsored</Text>
            </View>
            <Pressable
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel="Close advertisement"
              hitSlop={8}
              className="absolute right-3.5 top-3.5 h-9 w-9 items-center justify-center rounded-full bg-black/50"
            >
              <X size={18} color="#fff" strokeWidth={2.5} />
            </Pressable>
            <View className="absolute bottom-3.5 left-4 flex-row items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1">
              <meta.icon size={12} color="#fff" />
              <Text className="font-body-bold text-[10px] uppercase tracking-wider text-white">{meta.label}</Text>
            </View>
          </View>
          <View className="px-5 pb-5 pt-4">
            <Text className="font-display-extrabold text-2xl leading-tight">{ad.name}</Text>
            {ad.description ? (
              <MutedText className="mt-2" numberOfLines={3}>
                {ad.description}
              </MutedText>
            ) : null}
            <View className="mt-4 flex-row items-center justify-between gap-3">
              <MutedText className="text-[11px]">Promoted on DukanCloude</MutedText>
              {ad.linkUrl ? (
                <Pressable
                  onPress={() => {
                    const link = ad.linkUrl!;
                    close();
                    openAdLink(link);
                  }}
                  accessibilityRole="button"
                  className="h-10 flex-row items-center gap-1.5 rounded-full bg-brand px-4"
                >
                  <Text className="font-body-semibold text-sm text-brand-ink">{meta.cta}</Text>
                  <ArrowUpRight size={15} color={colors['brand-ink']} />
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>

        {ads.length > 1 ? (
          <View className="mt-5 flex-row items-center gap-4">
            <Pressable onPress={() => go(-1)} accessibilityLabel="Previous advertisement" className="h-9 w-9 items-center justify-center rounded-full bg-white/15">
              <ChevronLeft size={18} color="#fff" />
            </Pressable>
            <View className="flex-row items-center gap-1.5">
              {ads.map((a, i) => (
                <View key={a.id} className={cn('h-2 rounded-full', i === index ? 'w-6 bg-white' : 'w-2 bg-white/40')} />
              ))}
            </View>
            <Pressable onPress={() => go(1)} accessibilityLabel="Next advertisement" className="h-9 w-9 items-center justify-center rounded-full bg-white/15">
              <ChevronRight size={18} color="#fff" />
            </Pressable>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}
