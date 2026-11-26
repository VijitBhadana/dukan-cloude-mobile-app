import type { ComponentType } from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { useTheme } from '@/lib/theme/theme-provider';

export type TabDef = {
  name: string;
  title: string;
  icon: ComponentType<{ size?: number; color?: string }>;
};

/** Bottom tab bar in the website palette — shared by the buyer, seller and delivery sections. */
export function RoleTabs({ tabs }: { tabs: TabDef[] }) {
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors['ink-muted'],
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontFamily: 'Inter_500Medium', fontSize: 11 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      {tabs.map(({ name, title, icon: Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{ title, tabBarIcon: ({ color, size }) => <Icon color={String(color)} size={size - 2} /> }}
        />
      ))}
    </Tabs>
  );
}
