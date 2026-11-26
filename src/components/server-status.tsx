import { useQuery } from '@tanstack/react-query';
import { View } from 'react-native';
import { api } from '@/lib/api/endpoints';
import { API_URL } from '@/lib/config';
import { cn } from '@/lib/cn';
import { Text } from './ui/text';

/**
 * Week 0 test helper: shows whether the phone can reach the backend, and which URL it uses.
 * Handy when testing over Wi-Fi — if this is red, check the PC's IP / firewall / backend.
 */
export function ServerStatus() {
  const { isSuccess, isError, isFetching, refetch } = useQuery({
    queryKey: ['health'],
    queryFn: api.health,
    retry: 0,
    staleTime: 0,
  });

  const state = isFetching ? 'checking' : isSuccess ? 'ok' : isError ? 'down' : 'checking';
  const label = { checking: 'Checking server…', ok: 'Server connected', down: 'Server not reachable' }[state];

  return (
    <View className="rounded-xl border border-border bg-surface px-4 py-3">
      <View className="flex-row items-center gap-2">
        <View
          className={cn(
            'h-2.5 w-2.5 rounded-full',
            state === 'ok' ? 'bg-green-500' : state === 'down' ? 'bg-accent' : 'bg-ink-muted',
          )}
        />
        <Text className="font-body-semibold text-[13px]" onPress={() => refetch()}>
          {label}
        </Text>
        {state === 'down' ? (
          <Text className="ml-auto text-xs text-brand" onPress={() => refetch()}>
            Retry
          </Text>
        ) : null}
      </View>
      <Text className="mt-1 text-xs text-ink-muted" selectable>
        {API_URL}
      </Text>
    </View>
  );
}
