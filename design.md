# Design System

## Product Description

We are creating an AI chatbot which can be used to chat with AI.

## 1. Design Philosophy

The interface should feel intentional, human, and product-specific.

Prioritize:

1. Clarity
2. Strong visual hierarchy
3. Usability
4. Consistency
5. Personality

Decoration should support the product rather than compete with it.

When in doubt, choose the simpler solution.

---

## 2. Brand Personality

The product should feel:

- Confident
- Modern
- Thoughtful
- Human

It should not feel:

- Generic
- Corporate
- Futuristic for the sake of being futuristic
- Visually noisy
- AI-generated

---

## 3. Visual Direction

The visual identity should come primarily from:

- Typography
- Spacing
- Alignment
- Surface contrast
- Borders
- A restrained accent color

Avoid relying on gradients, illustrations, shadows, or decorative effects to create visual interest.

---

## 4. Color

Colors should be defined by semantic role rather than used arbitrarily.

### Rules

- Use one primary brand color.
- Use neutral colors for most of the interface.
- Semantic colors should only communicate actual states.
- Do not introduce additional accent colors without a clear purpose.
- Do not use gradients unless explicitly specified.

---

## 5. Typography

Typography should establish hierarchy clearly without relying on excessively large text.

### Rules

- Use a consistent type scale.
- Keep body text highly readable.
- Use font weight to establish hierarchy.
- Avoid excessive font-size variation.
- Avoid oversized headings when they do not serve the content.

---

## 6. Spacing

Use a consistent spacing scale based on a 4px unit.

Preferred values:

`4 / 8 / 12 / 16 / 24 / 32 / 48 / 64`

Avoid arbitrary spacing values when an existing value works.

Whitespace should be used to establish hierarchy.

---

## 7. Shape Language

Use restrained corner radii.

- Small controls: 6px
- Inputs: 6px
- Cards: 10px
- Large containers: 12px

Avoid excessive rounding.

Pill shapes should be reserved for compact semantic elements such as tags, statuses, and filters.

---

## 8. Borders & Elevation

The interface should feel primarily flat.

Prefer:

- 1px borders
- Surface contrast
- Spacing

before:

- Drop shadows
- Glows
- Gradients

Shadows should be subtle and reserved for floating or elevated elements.

Do not add shadows to every card.

---

## 9. Components

### Buttons

Buttons should be compact, clear, and action-oriented.

Avoid oversized buttons.

### Cards

Cards are structural containers rather than decorative objects.

Prefer:

- Clear content hierarchy
- Consistent padding
- Subtle borders
- Minimal elevation

Avoid unnecessary card nesting.

### Forms

Forms should prioritize clarity and efficient completion.

Labels should be explicit.

Do not rely on placeholder text as the only label.

---

## 10. Motion

Motion should communicate a state change or interaction.

Use subtle transitions around 150–200ms.

Prefer:

- Opacity
- Small positional changes
- Subtle scale where appropriate

Avoid:

- Bouncing
- Excessive spring animations
- Large entrance animations
- Constant decorative motion

If an animation does not improve usability or feedback, do not add it.

---

## 11. Content & Copy

Copy should be concise, specific, and human.

Avoid:

- Generic motivational copy
- Excessive exclamation marks
- Startup jargon
- "Unlock"
- "Supercharge"
- "Seamlessly"
- "Revolutionize"
- Generic "Welcome back" filler

Prefer direct descriptions and concrete actions.

---

## 12. Anti-Patterns

Do not introduce these unless explicitly requested:

- Purple/blue AI gradients
- Glassmorphism
- Excessive rounded cards
- Excessive pill-shaped controls
- Floating gradient blobs
- Decorative 3D elements
- Excessive shadows
- Excessive emojis
- Random decorative icons
- Too many accent colors
- Card grids when a simpler layout would communicate better
- Giant headings without a clear purpose
- Nested cards without information hierarchy
- Generic AI-generated marketing language

---

## 13. Design Decision Rules

When a design decision is not explicitly specified:

1. Prefer simplicity over decoration.
2. Prefer whitespace over additional containers.
3. Prefer typography and spacing over unnecessary color.
4. Prefer borders over shadows.
5. Prefer existing component patterns over introducing new ones.
6. Reuse established visual patterns consistently.
7. Do not introduce new colors without semantic purpose.
8. Do not introduce new animations without interaction value.
9. Do not invent visual patterns merely to make a page appear more impressive.
10. When two solutions are equally usable, choose the one that is visually quieter.

---

## 14. Implementation

The design system should be implemented through reusable design tokens and components.

Prefer:

- Existing UI primitives
- Existing typography primitives
- Existing spacing tokens
- Existing color tokens
- Reusable components

Avoid:

- Repeated hardcoded colors
- Arbitrary spacing values
- One-off component variants
- Duplicate UI patterns
- Page-specific styles that should be reusable

New visual patterns should be introduced only when they solve a real product requirement.

---

## 15. UI Stack & Libraries

### Framework

- Next.js
- React
- TypeScript

### Styling

- Tailwind CSS

Tailwind CSS is the primary styling mechanism.

Use the project's existing design tokens and utility classes rather than introducing arbitrary CSS values.

### Component Library

- shadcn/ui

shadcn/ui is the default component foundation.

Use existing shadcn/ui components whenever an appropriate primitive exists.Install and use existing shadcn/ui components when needed.

Prefer composing existing primitives over creating new components.

Do not recreate a component that already exists in shadcn/ui unless the project has a specific reason to customize its behavior.

### Icons

- Lucide React

Lucide React is the default icon library.

Do not introduce additional icon libraries.

Do not use emojis as interface icons.

Icons should communicate meaning or interaction. Do not add icons purely for decoration.

### Typography

- [FONT NAME]->Sans-serif(Manrope)

Use the project's defined typography system consistently.

Do not introduce additional fonts on individual pages or components.

### Animation

- CSS transitions for simple interactions
- [MOTION LIBRARY, IF USED] for complex animations

Do not introduce an animation library when CSS is sufficient.

---

## 16. Library Usage Rules

The existing project stack is the source of truth.

Before introducing a new dependency:

1. Check whether the existing project stack can solve the problem.
2. Check whether an existing project component can be reused.
3. Check whether an existing library primitive can be composed.
4. Only introduce a new dependency when there is a genuine product or technical requirement.

Do not introduce competing:

- UI component libraries
- Icon libraries
- CSS frameworks
- Animation libraries

without explicit approval.

### Component hierarchy

Use this order of preference:

1. Existing project component
2. Existing shadcn/ui component
3. Composition of existing primitives
4. New reusable project component
5. Custom implementation when the above options are insufficient

Avoid one-off implementations when the pattern is likely to appear elsewhere.

### Consistency

Do not use different visual implementations for the same interaction.

If two components perform the same role, they should share the same underlying component or visual pattern unless there is a clear reason not to.

### Dependency restraint

Do not add a library simply because it provides a component that can be implemented using the existing stack.

Every new UI-related dependency should have a clear justification.
