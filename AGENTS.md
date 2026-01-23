# Agent Guidelines for multiplayer-ai-chat

This document provides coding agents with essential information for working in this codebase.

## Project Overview

- **Structure**: Turborepo monorepo with Bun package manager (v1.3.1)
- **Apps**: `apps/web` (Next.js 16)
- **Packages**: `@multiplayer-ai-chat/{auth,db,env,config}`
- **Stack**: Next.js, React 19, TypeScript, Drizzle ORM, better-auth, Upstash Redis/Realtime

## Build, Lint, and Test Commands

### Root Level Commands

```bash
# Development
bun run dev                    # Run all apps in dev mode
bun run dev:web               # Run web app only
bun run build                 # Build all packages and apps
bun run check-types           # Type check all workspaces

# Linting and Formatting
bun run check                 # Run Biome linter and formatter (with --write)
```

### Package-Specific Commands

```bash
# Database operations (from root)
bun run db:push               # Push schema changes to database
bun run db:studio             # Open Drizzle Studio
bun run db:generate           # Generate migrations
bun run db:migrate            # Run migrations

# Web app specific (run from apps/web or use turbo filter)
turbo -F web dev              # Run web dev server
turbo -F web build            # Build web app
```

### Testing

**Note**: No test framework is currently configured in this project. If adding tests:
- Add test framework to relevant package.json files
- Update turbo.json with test task configuration
- Follow naming convention: `*.test.ts` or `*.spec.ts`

## Code Style Guidelines

### Formatting (Biome Configuration)

- **Indentation**: Tabs (not spaces)
- **Quotes**: Double quotes for strings
- **Line endings**: LF (Unix-style)
- **Max line length**: Not enforced, but keep reasonable
- **Semicolons**: Required (ESNext)

### Import Organization

1. External React/library imports first
2. UI component imports from `@/components`
3. Local hooks and utilities from `@/`
4. Type imports (use `import type` when importing types only)

```typescript
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { useRoomState } from "@/hooks/use-room-state";
import type { RoomColumn, RoomMessage } from "@/lib/room-store";
```

### Path Aliases

- Use `@/` for imports within apps/web (`@/components`, `@/lib`, `@/hooks`)
- Use scoped packages for shared code: `@multiplayer-ai-chat/{db,auth,env}`
- Use relative imports sparingly, only for co-located files

### TypeScript Style

#### Type Definitions

- **Prefer interfaces** for object shapes and component props
- **Use types** for unions, intersections, and utility types
- Export interfaces/types when used across files

```typescript
// ✓ Good - Interface for props
interface ChatMessageProps {
	message: RoomMessage;
	streamingContent?: string;
}

// ✓ Good - Type for unions
type MessageRole = "user" | "assistant" | "system";

// ✗ Avoid - Type for simple object shape
type UserProps = { name: string };
```

#### Type Annotations

- **Explicit return types** on exported functions
- **Explicit types** for function parameters
- **Infer types** for internal variables and simple assignments
- Use const assertions for literal types: `as const`

```typescript
// ✓ Good
export async function getColumns(roomId: string): Promise<RoomColumn[]> {
	const data = await redis.hgetall(`room:${roomId}:columns`);
	return Object.values(data);
}

// ✓ Good - const assertion
const config = {
	role: "user" as const,
	temperature: 0.7,
};
```

#### TypeScript Compiler Options

- Strict mode enabled (`strict: true`)
- `noUncheckedIndexedAccess`: true - always check array/object access
- `noUnusedLocals`: true - remove unused variables
- `noUnusedParameters`: true - prefix unused params with `_`
- `verbatimModuleSyntax`: true - explicit import type syntax

### Naming Conventions

#### Files and Directories

- **kebab-case**: `chat-message.tsx`, `room-store.ts`, `use-room-state.ts`
- **Next.js conventions**: `page.tsx`, `layout.tsx`, `route.ts`, `loading.tsx`

#### Variables and Functions

- **camelCase**: `roomCode`, `userName`, `streamingContent`
- **Functions**: `addMessage`, `getColumns`, `createRoom`
- **Event handlers**: `handleSubmit`, `handleCreateColumn` (use `handle` prefix)
- **Callback props**: `onJoined`, `onAddColumn` (use `on` prefix)
- **Custom hooks**: `useRoomState`, `useCursorBatch` (use `use` prefix)
- **Constants**: `CURSOR_COLORS` (SCREAMING_SNAKE_CASE for globals only)

#### Components

- **PascalCase**: `ChatMessage`, `RoomView`, `CreateRoomForm`
- Use descriptive compound names: `ChatColumnsContainer`, `JoinPrompt`

### React Component Structure

```typescript
"use client"; // Use for interactive components

import { useState } from "react";

interface ComponentProps {
	prop1: string;
	onEvent?: () => void;
}

export function ComponentName({ prop1, onEvent }: ComponentProps) {
	// 1. State hooks
	const [state, setState] = useState();

	// 2. Other hooks (router, etc.)
	const router = useRouter();

	// 3. Custom hooks
	const { data } = useCustomHook();

	// 4. Event handlers
	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		// Logic here
	}

	// 5. Early returns for loading/error states
	if (!data) return <div>Loading...</div>;

	// 6. Main JSX return
	return (
		<div className={cn("base-classes", className)}>
			{/* JSX */}
		</div>
	);
}
```

### Error Handling

#### API Routes

- Use early returns with descriptive error messages
- Return consistent error shape: `{ error: string }`
- Use appropriate HTTP status codes (400, 401, 404, 500)

```typescript
export async function POST(req: Request) {
	const { displayName, code } = await req.json();

	if (!displayName || !code) {
		return Response.json(
			{ error: "Display name and room code are required" },
			{ status: 400 },
		);
	}

	// Success case
	return Response.json({ roomId, userId });
}
```

#### Client-Side

- Use try-catch for async operations
- Silent failures for non-critical operations (cursor updates, analytics)
- State updates with error messages for user-facing failures

```typescript
// Non-critical - silent fail
try {
	await fetch("/api/cursor", { method: "POST", body: JSON.stringify(data) });
} catch {
	// Silently fail for cursor updates
}

// Critical - show user error
try {
	const res = await fetch("/api/rooms", { method: "POST" });
	if (!res.ok) throw new Error("Failed to create room");
} catch (err: any) {
	setError(err.message);
}
```

### Biome Linting Rules (Enforced)

- `noParameterAssign`: Never reassign function parameters
- `useAsConstAssertion`: Use `as const` instead of type literals
- `useDefaultParameterLast`: Default params must come last
- `useEnumInitializers`: Always initialize enum values
- `useSelfClosingElements`: Use `<Component />` not `<Component></Component>`
- `useSingleVarDeclarator`: One `const`/`let` per variable
- `noInferrableTypes`: Don't add types that can be inferred
- `noUselessElse`: Remove unnecessary else blocks
- `useSortedClasses`: Tailwind classes sorted (warn level)

## Common Patterns and Utilities

### Utility Functions

#### `cn()` - Conditional Tailwind Classes

```typescript
import { cn } from "@/lib/utils";

<div className={cn("base-class", isActive && "active-class", className)} />;
```

#### Environment Variables

- Centralized in `@multiplayer-ai-chat/env` package
- Validated with Zod schemas
- Use `env` import from appropriate entrypoint:

```typescript
import { env } from "@multiplayer-ai-chat/env/server"; // Server-only vars
```

### Redis Patterns

```typescript
// Hash sets for structured data
await redis.hset(`room:${roomId}:columns`, {
	[columnId]: JSON.stringify(column),
});

// Sorted sets for timestamped data
await redis.zadd(`room:${roomId}:col:${columnId}:messages`, {
	score: message.timestamp,
	member: JSON.stringify(message),
});
```

### Realtime Events

```typescript
await realtime.channel(roomId).emit("chat.message", {
	columnId,
	message,
});
```

### Custom Hooks Pattern

```typescript
export function useCustomHook({ prop1, prop2 }: Props) {
	const [state, setState] = useState();

	const callback = useCallback(() => {
		// Logic
	}, [dependencies]);

	useEffect(() => {
		// Side effects
	}, [deps]);

	return { state, callback };
}
```

## Important Notes

- Always run `bun run check` before committing (Biome will auto-fix most issues)
- Use `"use client"` directive for any component with interactivity/hooks
- Database schema changes require `bun run db:push` or `db:migrate`
- Never commit `.env` files (use `.env.example` for documentation)
- Prefer async/await over Promise chains
- Use optional chaining (`?.`) and nullish coalescing (`??`) liberally
- Keep components focused and single-purpose
- Extract reusable logic into custom hooks
