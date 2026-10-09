# CLAUDE.md - AGRONEX Developer & Assistant Guide

This file provides key developer guidance and architectural constraints for working on the **AGRONEX** codebase.

---

## UI Rules (Andean Botanical Precision Design System)

All frontend modifications in `expo/` must adhere to these non-negotiable rules:

1. **Zero Emoji Policy (Strict)**:
   - Absolutely no emoji characters (e.g. 🥑, 🌿, 🚜, 📦, ❌, ✅, ⚠️) anywhere in UI code, titles, buttons, badges, logs, or error messages.
   - Use Lucide vector icons exclusively via the unified `Icon` component (`expo/src/theme/icons.ts`) with constant `strokeWidth: 1.5`.

2. **Zero Em-Dash Policy (Strict)**:
   - Never use the em-dash character (`—`) in user-facing strings or layout elements. Use standard hyphens (`-`), colons, or parentheses.

3. **No Magic Numbers or Hardcoded Colors**:
   - Never write raw hex codes (`#1F6B43`, `#FFFFFF`, etc.) in `StyleSheet` or inline styles.
   - Always consume colors, spacing, and radius tokens via `useTheme()` from `expo/src/theme`.
   - Support both Light and Dark modes symmetrically.

4. **Accessible UI Primitives First**:
   - Use primitives from `expo/src/components/ui/` (`Text`, `Box`, `Stack`, `Button`, `IconButton`, `Input`, `Card`, `Badge`, `Skeleton`, `Switch`).
   - Every interactive element must guarantee at least a 44x44px touch target (`hitSlop` if necessary).
   - In web, buttons and links must provide `:hover`, `cursor: pointer`, and visible focus rings (`focus-visible`).
   - On native touch, buttons must exhibit Reanimated scale 0.97 spring physics with light haptic feedback.
   - Header (`Header.tsx`) and Sidebar (`DesktopSidebar.tsx`) include visible accessible theme toggles (`sun` / `moon`).

5. **No Layout Shifts (Skeletons Required)**:
   - Any screen or component loading data from Snapshot/API must render a geometric `Skeleton` matching the loaded card's exact dimensions.
   - Shimmer animations must run on the UI thread via Reanimated worklets and respect `useReducedMotion()`.

6. **Desktop & Mobile Symmetry & Administration**:
   - Mobile viewports (<1024px) use compact headers with theme toggles and the 64px bottom navigation bar.
   - Desktop viewports (>=1024px) activate `DesktopSidebar` with content constrained to `max-w-7xl` (1280px).
   - The System Settings module is located at `app/(admin)/settings.tsx`, providing environment mode switching (Pruebas vs Producción Limpia), maintenance mode toggle, theme selector, and system telemetry.

7. **Verification Gate Before Handoff**:
   - Always verify: `bun x tsc --noEmit --project expo/tsconfig.json` (0 errors).
   - Always verify: `bun test expo` (100% pass rate).

---

## Architectural Constraints (AGENTS.md Summary)

- **Backend VPS Runtime**: Bun v1.2+ with Hono v4.
- **Database**: PostgreSQL 17 with native `pg` client and `withTx` helper. No heavy ORMs.
- **Offline-First Radical**: Pure optimistic functional reducer `applyOutbox` (0 ms visual latency). All mutations queue to `outbox` and sync via single endpoint `POST /api/sync`.
- **RBAC**: Strict role boundaries between `productor`, `admin`, and unauthenticated `publico` (`/trace/[token]`).
- **Agronomic Rules (Andarapa Hass)**:
  - RN-01: Immutable lot code and QR token.
  - RN-02: No future activity dates in `America/Lima`.
  - RN-03: Harvest export standard requires dry matter >= 21.5%.
  - RN-04: Parcels must be within 2,000 to 3,800 m.a.s.l.
  - RN-05: Logical annulment only for lots with activities.
