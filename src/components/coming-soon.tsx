import type { ComponentType, ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/lib/theme/theme-provider';
import { Card } from './ui/card';
import { Screen } from './ui/screen';
import { Heading, MutedText, Text } from './ui/text';

type Props = {
  title: string;
  icon: ComponentType<{ size?: number; color?: string }>;
  /** Roadmap phase that builds this screen (see mobile.md). */
  phase: string;
  features: string[];
  /** Extra content above the title (e.g. the logo on Home). */
  header?: ReactNode;
};

/** Placeholder for a screen that a later roadmap phase builds — keeps navigation testable. */
export function ComingSoon({ title, icon: Icon, phase, features, header }: Props) {
  const { colors } = useTheme();
  return (
    <Screen>
      {header}
      <Heading>{title}</Heading>
      <MutedText className="mt-1">This screen is built in {phase}.</MutedText>

      <Card className="mt-6 p-5">
        <View className="h-11 w-11 items-center justify-center rounded-xl bg-brand-soft">
          <Icon size={20} color={colors.brand} />
        </View>
        <Text className="mt-4 font-body-semibold text-[15px]">What will be here</Text>
        <View className="mt-3 gap-2.5">
          {features.map((f) => (
            <View key={f} className="flex-row gap-2.5">
              <View className="mt-[7px] h-1.5 w-1.5 rounded-full bg-brand" />
              <Text className="flex-1 text-sm leading-relaxed text-ink-muted">{f}</Text>
            </View>
          ))}
        </View>
      </Card>
    </Screen>
  );
}
