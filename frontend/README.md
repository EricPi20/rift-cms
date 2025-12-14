# RIFT Frontend

Risk Intelligence for Financial Tracking - B2B Collection Management System Frontend

## Tech Stack

- **React 18** with TypeScript
- **Vite** for build tooling
- **TanStack Query** for data fetching
- **TanStack Table** for data tables
- **Zustand** for state management
- **shadcn/ui** with Tailwind CSS for UI components
- **Recharts** for data visualization
- **Lucide React** for icons

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
```

3. Start the development server:
```bash
npm run dev
```

4. Build for production:
```bash
npm run build
```

## Project Structure

```
frontend/
  src/
    components/    # React components
    pages/         # Page components
    hooks/         # Custom hooks
    api/           # API client
    types/         # TypeScript types
    lib/           # Utility functions
```

## Adding shadcn/ui Components

To add shadcn/ui components, use the CLI:

```bash
npx shadcn-ui@latest add [component-name]
```

Example:
```bash
npx shadcn-ui@latest add button card badge
```

## Brand Colors

The project uses the following brand colors defined in Tailwind config:

- **Navy** (`#1E3A5F`) - Primary, sidebar, headers
- **Yellow** (`#FFD100`) - Accent, CTAs
- **Cyan** (`#4ABFED`) - Links, icons, charts
- **Green** (`#10B981`) - Success
- **Amber** (`#F59E0B`) - Warning, LOAR 1-Year
- **Red** (`#EF4444`) - Danger, LOAR 2-Year

Use them in your components like:
```tsx
<div className="bg-navy text-white">...</div>
<button className="bg-yellow text-navy">...</button>
```

