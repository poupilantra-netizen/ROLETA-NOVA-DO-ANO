# Admin Dashboard Design Guidelines
**Scratch Card Gaming Platform**

## Design Approach
**System Selected:** Modern Dashboard Pattern (Linear/Vercel-inspired)
**Rationale:** Data-dense admin interface requiring clarity, efficiency, and professional aesthetic. Focus on information hierarchy and rapid data scanning.

## Layout System & Spacing

**Spacing Primitives:** Use Tailwind units of 2, 4, 6, and 8 for consistency
- Component padding: p-4, p-6
- Section gaps: gap-6, gap-8
- Container margins: m-4, m-6

**Grid Structure:**
- Sidebar: Fixed width 256px (w-64) on desktop, collapsible mobile drawer
- Main content: Full remaining width with max-w-7xl container, px-6 py-8 padding
- Stats cards: 4-column grid on desktop (grid-cols-4), 2-column tablet (md:grid-cols-2), single mobile
- Data tables: Full-width with horizontal scroll on mobile

## Typography

**Font Stack:** 
- Primary: Inter (headings, UI elements)
- Monospace: JetBrains Mono (financial data, numbers, IDs)

**Hierarchy:**
- Dashboard title: text-2xl font-bold
- Section headers: text-lg font-semibold
- Card titles: text-sm font-medium uppercase tracking-wide
- Stats numbers: text-3xl font-bold (monospace)
- Body text: text-sm
- Labels/captions: text-xs
- Table headers: text-xs font-medium uppercase tracking-wider

## Component Library

### Sidebar Navigation
**Structure:** Full-height fixed sidebar with sections
- Logo area: h-16 with platform branding, px-6
- Navigation groups with section headers (text-xs uppercase tracking-wide, px-6 py-2)
- Navigation items: px-6 py-3, rounded-lg within sidebar (mx-2), with icons from Heroicons (20x20)
- Sections: Dashboard, User Management (Users, Transactions, Verification), Content (Scratch Cards, Prizes, Campaigns), Customization (Themes, Settings), System (Logs, Reports)
- Active state: subtle left border accent (border-l-4)
- Footer area: User profile card (avatar, name, role) px-4 py-4

### Statistics Cards
**Grid Layout:** 4 equal columns with gap-6
- Card structure: Rounded corners (rounded-xl), padding p-6
- Content hierarchy: Label (top), large number (center), change indicator with icon (bottom)
- Change indicators: Small text with up/down arrows, percentage in monospace
- Stats to show: Total Revenue, Active Users, Cards Played Today, Win Rate
- Icons: Heroicons outline style (24x24) positioned top-right

### Data Tables
**Structure:** Modern table with clean separation
- Headers: Sticky positioning, subtle bottom border, padding py-3 px-6
- Rows: Padding py-4 px-6, subtle bottom borders (except last)
- Hover state: Subtle background shift
- Column widths: Flexible for content, fixed for actions (w-32)
- Status badges: Rounded-full px-3 py-1 text-xs font-medium
- Action buttons: Icon-only (Heroicons 16x16) in row-end

### Charts & Visualizations
**Placement:** Below stats cards, 2-column grid (grid-cols-2 gap-6)
- Chart containers: Rounded-xl, padding p-6, height h-80
- Types: Line chart (revenue over time), bar chart (cards by category)
- Use Chart.js library with custom styling
- Axis labels: text-xs
- Grid lines: Subtle, dotted

### Search & Filters
**Top bar:** Positioned above data tables, flex justify-between items-center mb-6
- Search input: w-96 with search icon prefix (Heroicons)
- Filter dropdowns: Multiple select with badges showing active filters
- Action buttons: Primary CTA (e.g., "Add New Card") aligned right

### Modal/Drawer Patterns
**Forms:** User creation, card configuration
- Slide-in drawer from right (w-96 md:w-[32rem])
- Header: Title + close button, px-6 py-4
- Content: px-6 py-4, scrollable
- Footer: Sticky bottom with action buttons, px-6 py-4, justify-end flex gap-3

## Images

**No Hero Images:** Dashboard interface focused on data and functionality

**Supporting Graphics:**
1. **Empty States:** Illustrated graphics for empty tables/sections (e.g., "No scratch cards yet")
2. **Scratch Card Thumbnails:** 200x200px preview images in content management grid
3. **User Avatars:** 40x40px circles in tables, 48x48px in sidebar profile
4. **Prize Images:** 80x80px in prize management listings

All images use rounded corners (rounded-lg for cards, rounded-full for avatars) with subtle borders.

## Interaction Patterns

**Loading States:** Skeleton screens matching component structure
**Toast Notifications:** Top-right positioning, slide-in animation, auto-dismiss 4s
**Confirmation Dialogs:** Centered overlay with backdrop blur
**Dropdown Menus:** Shadows for elevation, rounded-lg, padding py-1

**Key Principle:** Information density balanced with breathing room - use whitespace strategically to create visual hierarchy without feeling cramped.