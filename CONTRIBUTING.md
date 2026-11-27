# Contributing to this project

- **IMPORTANT: Read PL.md before planning new features or when the scope of a change is unclear.**
- **Use `@base-ui/react` for all UI primitives** (menus, dialogs, popovers, etc.) — docs at https://base-ui.com/llms.txt.
- Shared state lives in Jotai atoms (`src/store.ts`); remote data is fetched with SWR.
- You should always be looking for opportunities to apply RED -> GREEN -> REFACTOR, on complex code that can be logically isolated in a pure function.
- **Before finishing any task: update README.md or other documentation to reflect your changes.** Do not consider work done until docs are in sync with the code.
- After making any code changes, run `pnpm format` to auto-format, then `pnpm lint` and fix all reported problems before considering the work done.
- To type-check the project: `pnpm check`
- Make sure you **don't forget to run the test `pnpm test`** to see if anything has broken by your changes.
- **Don't test lookup tables or trivial adapters.** Only test behaviour with real logic: state transitions, event handling, rendering dispatch.
- All functions will have a jsdoc style description as one liner like: /\*_ What the function does in plain English _/
- Colors live only as CSS variables in `src/index.css`; components reference the variables.

```bash
# Start live-reloading server at http://localhost:34200/
pnpm dev

# Start Ladle component explorer at http://localhost:61000/
pnpm ladle
```

## Using a browser programatically

Users can enable remote debugging (chrome://inspect/#remote-debugging) to allow agents to connect to Chrome DevTools via MCP (see `.mcp.json`).

An alternative, also agent friendly is using the installing `playwright-cli` tool.

## Project Structure

We favour "open-hood" operation. Most things should be easily inspectable, and easy to debug.

- `src/main.tsx`: entry point
- `src/App.tsx`: root component
- `src/store.ts`: Jotai atoms
- `src/components/`: components, each with its `*.stories.tsx` for Ladle
- `src/lib/`: pure helpers
- `src/test/`: Vitest + Testing Library tests
