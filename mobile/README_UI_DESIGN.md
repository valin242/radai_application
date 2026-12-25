# RadiAi UI Design System

## Overview
RadiAi features a modern, premium mobile UI designed for an AI-powered personalized news radio app. The design emphasizes intelligence, calm, trustworthiness, and editorial credibility.

## Design Philosophy
- **Intelligent**: Clean, purposeful design decisions
- **Calm**: Generous spacing, subtle animations
- **Trustworthy**: News-grade credibility, professional aesthetics
- **Minimal**: Focus on content, not decoration
- **Editorial**: Bloomberg Terminal minimalism meets Apple Podcasts clarity

## Color System

White pages, white cards lifted by a soft shadow, and navy accents. The tokens are in `src/theme/colors.ts`; screens never
use hex values directly.

| Token | Value | Use |
| --- | --- | --- |
| `background.primary` | `#FFFFFF` | Pages |
| `background.card` | `#FFFFFF` | Cards, always with `shadows.card` |
| `background.field` | `#F3F6FC` | Inputs, chips and other controls inside cards |
| `background.selected` | `#E8EEFC` | Picked cards |
| `accent.primary` | `#1E3A8A` | Main buttons, selected states, the feature card |
| `accent.soft` | `#475D9F` | The player, which fills the whole screen. It is `accent.primary` at 82% over white. |
| `accent.glow` | `#5B86EE` | Bright spot in the gradient behind the story cards |
| `onAccent.card` | White at 82% | See-through cards on the player, with the usual dark text |
| `text.primary` | `#0B1736` | Text |
| `text.secondary` | `#55617D` | Supporting text |
| `onAccent.*` | white, `#C9D6F7` | Anything drawn on navy |
| `border` | `#E2E8F3` | Field outlines and dividers |

## Bento Grid

- Every screen is built from `BentoGrid`, `BentoItem` and `Card`: 2 columns on phones, 4 from 768px.
- `BentoItem` takes `span` (of 2) and `wideSpan` (of 4). Cards in a row share one height.
- All cards have the same corner radius (24px), padding (20px), shadow and gap (16px), set in
  `src/theme/spacing.ts` and `src/theme/shadows.ts`. Only a selected card has an outline.
- Use at most one navy card (`tone="navy"`) per screen, for the most important thing on it.
- The player is the exception to the grid: it is navy edge to edge. Swiping up brings in the
  stories as see-through cards, while the waves and the play button move into a bar at the top.

## Typography

### Font Family
- Inter, SF Pro, or system default
- Clean, modern sans-serif

### Hierarchy
```typescript
h1 (page title): 30px, bold
h2 (section title): 22px, bold
h3 (card title): 17px, semibold
stat (numbers in stat cards): 28px, bold, fixed-width digits
body: 16px, regular
caption: 14px, medium
small: 13px, regular
```

## Spacing System
```typescript
xs: 4px
sm: 8px
md: 16px
lg: 24px
xl: 32px
xxl: 48px
```

## Border Radius
```typescript
sm: 8px
md: 12px
lg: 24px (cards)
full: 9999px (chips)
```

## Components

| Component | Use |
| --- | --- |
| `Screen`, `ScreenHeader` | Scrolling page with shared margins, safe area and title |
| `BentoGrid`, `BentoItem`, `Card` | Layout, see above. A `Card` with `onPress` is a button. |
| `StatCard` | Icon, number and label |
| `OptionCard` | A card to pick, such as a topic or feed |
| `StoryList` | Headlines in a briefing |
| `EmptyState` | Shown when there is nothing to list yet |
| `Notice` | Inline error or success. Use it instead of `Alert`, which does nothing on the web. |
| `TextField`, `Button`, `IconButton` | Form controls, 48px high |
| `PlayButton`, `ProgressBar`, `SpeedButton` | Player controls, for a navy background. `SpeedButton` shows the current speed and opens the others in place. |
| `Waveform` | Flowing waves that fill their parent, in white for a navy background. Set `compact` for a small space. Decorative: they do not follow the audio. |
| `StoryBackdrop` | Blue gradient behind the story cards. It stays put, so the cards change tint as they scroll. |
| `StoryCard` | One story on the player: source, time, headline and summary. Pressing it opens a long summary. |
| `AuthLayout`, `Logo` | Login and signup |

## Interaction Design

### Animations
- Subtle fade transitions
- Smooth card expansion
- Flowing waves that swell while playing and settle when paused (still when the device asks for reduced motion)
- No bouncy or playful effects

### Micro-interactions
- Precise button feedback
- Intentional state changes
- Professional feel

## What to Avoid
- Bright gradients
- Overuse of icons
- Social feed layouts
- Comment-thread UI
- Overly colorful tags
- News ticker visuals
- Neon colors
- Gamified design

## Emotional Target
User should feel: "I'm informed, calm, and ahead of the day."
Not: "Overstimulated by headlines."

## Implementation

All components are located in:
- `mobile/src/components/` - Reusable UI components
- `mobile/src/theme/` - Design tokens (colors, typography, spacing)
- `mobile/src/screens/` - Screen implementations

### Usage Example
```typescript
import { BentoGrid, BentoItem, Card, StatCard } from '../components';
import { colors, typography } from '../theme';

<BentoGrid>
  <BentoItem span={2}>
    <Card tone="navy" onPress={openBriefing}>
      <Text style={{ ...typography.h2, color: colors.onAccent.primary }}>Today's briefing</Text>
    </Card>
  </BentoItem>
  <BentoItem>
    <StatCard icon="time-outline" value="6 min" label="Listening time" />
  </BentoItem>
</BentoGrid>
```

## Future Enhancements
- Dark mode
- Custom font loading (Inter)
- Haptic feedback
- Advanced waveform visualization
- AI question modal (Pro feature)
