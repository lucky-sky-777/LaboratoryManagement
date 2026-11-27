# LabClass Design System (Master)

Generated via `ui-ux-pro-max` (`--design-system --density 7 --motion 4 -p "LabClass"`).

## Design Dials
- **Motion:** 4/10 — Standard (150–200ms subtle transitions, `prefers-reduced-motion` respected)
- **Density:** 7/10 — Standard SaaS Dashboard

## Style & Direction
- **Primary Style:** Clean SaaS Dashboard + Subtle Glassmorphism (`backdrop-blur-md` on sticky header & modal overlays) + Swiss-grid clarity
- **Mode Support:** Light mode primary (`#F8FAFC` background, `#FFFFFF` cards, `#E2E8F0` borders)

## Semantic Color Tokens
| Role | Hex | CSS Variable |
|------|-----|--------------|
| Primary | `#2563EB` | `--color-primary` |
| Primary Hover | `#1D4ED8` | `--color-primary-hover` |
| On Primary | `#FFFFFF` | `--color-on-primary` |
| Primary Soft | `#EFF6FF` | `--color-primary-soft` |
| On Primary Soft | `#1E40AF` | `--color-on-primary-soft` |
| Secondary | `#3B82F6` | `--color-secondary` |
| Accent / CTA | `#EA580C` | `--color-accent` |
| Background | `#F8FAFC` | `--color-background` |
| Foreground | `#1E293B` | `--color-foreground` |
| Card | `#FFFFFF` | `--color-card` |
| Card Foreground | `#1E293B` | `--color-card-foreground` |
| Muted | `#F1F5F9` | `--color-muted` |
| Muted Foreground | `#475569` | `--color-muted-foreground` |
| Subtle Foreground | `#64748B` | `--color-subtle-foreground` |
| Border | `#E2E8F0` | `--color-border` |
| Border Strong | `#CBD5E1` | `--color-border-strong` |
| Destructive | `#DC2626` | `--color-destructive` |
| Success | `#16A34A` | `--color-success` |
| Warning | `#D97706` | `--color-warning` |
| Ring | `#2563EB` | `--color-ring` |

## Typography
- **Heading & Body:** `Plus Jakarta Sans`, `Be Vietnam Pro` (Vietnamese fallback), `system-ui`, `sans-serif`
- **Monospace:** `JetBrains Mono`, `ui-monospace`, `monospace`

## Accessibility & Pre-Delivery Rules
- Minimum 4.5:1 contrast on normal text
- Visible keyboard focus rings (`focus-visible:ring-2 focus-visible:ring-ring`)
- Modal focus trapping, Escape to close, focus restoration on close
- Respect `prefers-reduced-motion: reduce`
- Zero raw hex values inside feature components; use semantic tokens
