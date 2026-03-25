# TeamPulse

A React + TypeScript team management dashboard with real-time filters, activity tracking, and a searchable comments overlay.

Built with **Vite**, **React 18**, and **TypeScript**.

---

## Features

### Core Dashboard
- **Stats overview** with animated counters (total, active, on leave)
- **Member grid** with responsive columns and skeleton loading states
- **Staggered card animations** when members load in
- **Bookmark system** to keep track of important team members
- **Member detail modal** with tag management
- **Standup countdown timer** that ticks down to 9:00 AM daily

### Filtering & Search
- **Status filters** (Active, On Leave, Offline) via sidebar radio buttons
- **Role dropdown** filter with all available roles
- **Header search** with debounced member lookup
- **Search Comments overlay** (Ctrl+K / ⌘K) — fetches from JSONPlaceholder API:
  - Debounced input (300ms)
  - Client-side filtering across name, email, and body
  - Match highlighting using `<mark>` (no innerHTML)
  - Keyboard navigation with arrow key wrapping
  - Inline detail panel (no alerts)
  - Loading, error, and empty states

### Activity Feed
- **Relative timestamps** ("2h ago", "3d ago") with full date on hover
- **Sort** by newest/oldest
- **Text filter** across member names and actions
- **Batch role assignment** with proper async handling
- **Per-item notes** field

### UI/UX Polish
- **Dark mode** toggle with persistent theme (localStorage)
- **Notification dropdown** with unread badges and click-outside-to-close
- **Toast notifications** with icons and dismiss buttons
- **Skeleton loading** placeholders while data fetches
- **Smooth transitions** throughout (CSS variables + transitions)
- **Responsive layout** — adapts grid columns at 768px and 1024px breakpoints

---

## Getting Started

```bash
# install dependencies
npm install

# start dev server
npm run dev
```

Opens at [http://localhost:5173](http://localhost:5173).

---

## Project Structure

```
src/
├── api/
│   ├── mockApi.ts          # simulated API with random delays
│   └── mockData.ts         # seed data for members, activities, notifications
├── components/
│   ├── ActivityFeed/       # activity list with sorting, filtering, batch ops
│   ├── Header/             # app header with search, greeting, theme toggle
│   ├── MemberCard/         # individual member card (memoized)
│   ├── MemberGrid/         # grid layout with skeleton loading
│   ├── MemberModal/        # detail modal with tag management
│   ├── NotificationDropdown/ # notification list with unread indicators
│   ├── Search/             # comment search overlay (Ctrl+K)
│   ├── Sidebar/            # navigation + filter controls
│   ├── StatsCards/         # animated stat counters
│   ├── Timer/              # standup countdown timer
│   └── Toast/              # toast notification system
├── context/
│   ├── FilterContext.tsx   # filter state (status, role)
│   └── ThemeContext.tsx    # dark/light theme toggle
├── pages/
│   ├── Dashboard.tsx       # main dashboard page
│   └── ActivityPage.tsx    # activity feed page
├── utils/
│   ├── helpers.ts          # team display, notification handlers
│   └── batchOperations.ts  # batch role assignment, bookmark toggling
├── App.tsx                 # root layout with providers
├── App.css
├── index.css               # design tokens + dark mode variables
└── main.tsx
```

---

## Tech Stack

- **React 18** with hooks (useState, useEffect, useRef, useCallback, useContext)
- **TypeScript** for type safety
- **Vite** for fast dev/build
- **Vanilla CSS** with CSS custom properties (no Tailwind/CSS-in-JS)
- **JSONPlaceholder API** for the comment search feature

---

## Bugs Fixed

During development, identified and fixed 13 bugs across the codebase:

| Category | Issue | Fix |
|----------|-------|-----|
| State | Filter context mutating state in-place | Functional updater with spread |
| Closure | Timer using stale `timeLeft` in interval | `prev => prev - 1` pattern |
| Dependencies | Object literal in useEffect deps → infinite loop | Primitive deps |
| Memory | Event listeners not cleaned up (App, Dashboard) | Return cleanup functions |
| Scoping | `var` in for-loop → wrong notification selected | Changed to `let` |
| Null safety | `typeof null === 'object'` crash | Added null guard |
| Async | `forEach(async)` not awaiting promises | `Promise.all` + `.map()` |
| Mutation | Shallow copy still mutated tags array | Spread into new array |
| Race condition | Search timer not cleared on re-type | Cleanup in useEffect |
| DOM | Array index used as React key | `activity.id` as key |
| State | Toast ID counter reset every render | `useRef` for persistence |
| Data | Activity data doubled on remount | Direct `setActivities(data)` |

---

## License

MIT
