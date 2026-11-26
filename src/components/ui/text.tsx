import { Text as RNText, type TextProps } from 'react-native';
import { cn } from '@/lib/cn';

type Props = TextProps & { className?: string };

// `cn` only joins classes, so a default like `text-ink` would fight a `text-brand` passed
// in (NativeWind picks by stylesheet order, not by who came last). Defaults are added only
// when the caller didn't choose a colour / font family of their own.
const TEXT_COLOR = /(^|\s)text-(ink|ink-muted|brand|brand-ink|accent|bg|surface|white|black)(\/\d+)?(?=\s|$)/;
const FONT_FAMILY = /(^|\s)font-(body|display)(-[a-z]+)?(?=\s|$)/;

const TEXT_SIZE = /(^|\s)text-(xs|sm|base|lg|xl|\dxl|\[\d+px\])(?=\s|$)/;

function withDefaults(className: string | undefined, font: string, color: string, size?: string) {
  const c = className ?? '';
  return cn(!FONT_FAMILY.test(c) && font, !TEXT_COLOR.test(c) && color, size && !TEXT_SIZE.test(c) && size, className);
}

/** Body text — Inter in the theme's ink colour, like the website's `font-body text-ink`. */
export function Text({ className, ...props }: Props) {
  return <RNText className={withDefaults(className, 'font-body', 'text-ink')} {...props} />;
}

/** Headings — Manrope extrabold with tight tracking, like the website's `font-display`. */
export function Heading({ className, ...props }: Props) {
  return (
    <RNText
      accessibilityRole="header"
      className={cn('tracking-tight', withDefaults(className, 'font-display-extrabold', 'text-ink', 'text-2xl'))}
      {...props}
    />
  );
}

export function MutedText({ className, ...props }: Props) {
  return <RNText className={cn('leading-relaxed', withDefaults(className, 'font-body', 'text-ink-muted', 'text-sm'))} {...props} />;
}
