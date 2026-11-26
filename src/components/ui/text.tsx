import { Text as RNText, type TextProps } from 'react-native';
import { cn } from '@/lib/cn';

type Props = TextProps & { className?: string };

/** Body text — Inter in the theme's ink colour, like the website's `font-body text-ink`. */
export function Text({ className, ...props }: Props) {
  return <RNText className={cn('font-body text-ink', className)} {...props} />;
}

/** Headings — Manrope extrabold with tight tracking, like the website's `font-display`. */
export function Heading({ className, ...props }: Props) {
  return (
    <RNText
      accessibilityRole="header"
      className={cn('font-display-extrabold text-2xl tracking-tight text-ink', className)}
      {...props}
    />
  );
}

export function MutedText({ className, ...props }: Props) {
  return <RNText className={cn('font-body text-sm leading-relaxed text-ink-muted', className)} {...props} />;
}
