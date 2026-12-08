# Mindnest design guide

This guide records the visual language of the Mindnest landing page so future pages feel like part of the same product. The current implementation is in `src/components/landing/`; shared landing values live in `landing-page.module.css`. Use those files as the source of truth when a value changes.

## Product and tone

Mindnest is a calm, private space for voice-first journaling and reflection. Pages should feel gentle, clear, personal, and trustworthy. Write short, direct copy. Give content room to breathe. Use nature-inspired details sparingly so they support the content.

## Typography

- **Landing font:** `"Segoe UI", Tahoma, Geneva, Verdana, sans-serif`. The landing wrapper sets this through `--landing-font`; controls and links inherit it. Use this stack on new public-facing pages.
- **App font today:** `src/app/layout.tsx` loads Manrope into `--font-sans` for the broader app. It is separate from the landing style; do not assume Manrope is the landing font.
- **Body:** 16px, weight 400, line-height 1.5. At widths of 700px or less, use 15px.
- **Section titles:** `clamp(32px, 3.2vw, 44px)`, weight 600, line-height about 1.15, letter-spacing `-0.035em`. Mobile: `clamp(28px, 7.5vw, 34px)`.
- **Hero title:** `clamp(30px, min(4.7vw, 6.9dvh), 72px)`, weight 600, line-height 1.04, letter-spacing `-0.035em`.
- **Lead text:** 18px desktop, 16px mobile, in muted charcoal.
- **Card titles:** 21px desktop, 19px mobile, generally weight 600. FAQ questions currently use weight 500.
- **Eyebrows:** 14px desktop, 12px mobile, weight 600, uppercase with about `0.18em` letter-spacing. Place them above section titles.
- **Primary button text:** 17px desktop, 16px mobile, weight 600.
- **Wordmark:** lowercase `mindnest` with a green period, heavy weight and tight tracking.

Keep the hierarchy consistent across pages. A page may scale a title for its layout, but should retain Segoe UI, moderate weight, and tight title tracking. Avoid oversized body text and mixed font families.

## Color palette

The palette is soft off-white, pale sage, and medium green, with dark neutral text. Use color by role rather than adding a new green to each component.

| Role                  | Current value                       | Use                                   |
| --------------------- | ----------------------------------- | ------------------------------------- |
| Light page surface    | `#fdfefd` / `#fcfdfb`               | Main content and CTA backgrounds      |
| Sage surface          | `#edf4ee`                           | FAQ, footer, soft section transitions |
| Secondary sage        | `#edf4e9` / `#e8f0e4`               | Privacy section and quiet accents     |
| Main heading ink      | `#113323` or `#14251d`              | Headings on light surfaces            |
| Neutral heading ink   | `#191b19`                           | Hero heading                          |
| Body ink              | `#454b4e` / `#4a5551`               | Descriptions and supporting copy      |
| Green label           | `#3e6142` / `#456c3d`               | Eyebrows and small accents            |
| Focus green           | `#668c59`                           | Visible keyboard focus                |
| Hairline border       | `#d7e0d9` / `#cdd9c8`               | Separators within content             |
| Primary button        | `#3d604c`                          | All primary CTAs                      |
| Primary button border | `#88a47c80`                         | All primary CTAs                      |

The hero uses a pale blue-gray photographic background (`#e8eff7` fallback) as a deliberate exception. Its floating glass cards use translucent white and restrained green. Keep later sections light and sage rather than turning them dark green.

## Page layout and spacing

- Center content within roughly 1020–1200px, depending on the section.
- Use `--landing-section-space`: **56px** vertical section padding on desktop, **36px** at 700px and below. Section-specific horizontal padding is roughly 18–40px.
- Keep top and bottom breathing room reasonably consistent between neighboring sections. Use a soft background change or shaped transition to distinguish sections.
- The hero, journal search preview, and FAQ currently target `100dvh`. Adapt content to shorter viewports; allow an inner panel to scroll when necessary rather than clipping controls.
- Stack multi-column layouts on small screens. Preserve gaps between cards, illustrations, and decorative paths.
- Prefer a 4/8/12/16/24/32/48/56px spacing rhythm where it fits.

## Surfaces and decoration

- Main sections alternate between near-white and pale sage. Subtle radial or linear gradients add depth while the overall page remains light.
- Content panels are translucent white or lightly tinted sage, with soft 1px borders. Large panels use around 24–30px radius; smaller rows use around 14px. Hero glass cards are a specific feature, not the default card style everywhere.
- Use diffuse, low-contrast shadows only where a panel needs separation.
- Rounded shapes, leaf details, and waves belong in broad background areas. Match adjoining wave and section colors exactly to avoid a straight seam beside the curve.
- Use Lucide React icons already in the project. Icons should clarify an action or feature.

## Buttons and controls

- **Primary action:** white semibold text, a solid `--landing-button-background`, `--landing-button-border`, and `--landing-button-radius: 100px`. Use the same visual treatment without inset highlights for navbar, hero, and final CTA actions, scaling only dimensions.
- **Secondary action:** white or translucent white fill, thin pale sage border, medium green text, and the same pill silhouette.
- **Filters:** compact rounded pills with a clear selected green state. They are controls, not primary CTAs.
- **Inputs:** light sage fill, soft green border, strong text contrast, and a visible green focus treatment. Provide a label or accessible name.
- Hover feedback can lift a button by about 2px and deepen its shadow. Use transitions around 150–200ms and respect `prefers-reduced-motion`.
- Keyboard focus must remain visible. Current landing patterns use a 2–3px green outline with an offset.

## Navigation and content patterns

- Keep the navbar compact and rounded, with the wordmark on the left, page links centered, and the journaling action on the right. On narrow screens, collapse page links into an accessible menu.
- Features, Blogs, and About begin directly with their main content. Do not add a separate introductory hero section above it.
- The shared marketing navbar currently links to Home, Blogs, and About. The Features page remains available but is not shown in the navbar for now. Use the same header on new public pages and highlight the current route. Links within a page may point to its own sections.
- Public sections generally use an uppercase eyebrow, semibold heading, and short lead paragraph before the main visual or interaction.
- FAQ rows use clear questions, generous click targets, restrained separators, and an obvious open state.
- The journal search preview uses example entries. Make sample content distinguishable from a user's real entries.
- Privacy language should describe protection the product actually provides. Add claims about encryption, storage, or data handling only when the implementation supports them.

## Implementation notes for new pages

The project uses Next.js, React, TypeScript, Tailwind CSS, CSS modules, shadcn/ui primitives, and Lucide React. The marketing page currently uses CSS modules for custom visual sections; the wider app uses tokens in `src/app/globals.css`. New public-facing pages should reuse the landing typography, palette, and button treatment. Reuse components and CSS variables where possible, and consolidate repeated values into shared tokens as more pages are added.

Before shipping a page, check desktop, a typical laptop, and mobile widths, plus a short viewport. Confirm headings, controls, cards, and decorative elements do not overlap or disappear, and that every button and link has a clear focus state.
