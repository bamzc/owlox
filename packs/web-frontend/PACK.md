# Web frontend

**Applies to:** tasks that change a browser user interface.

A starter pack. Copy it and replace it with what your own projects have taught you.

## Rules
- Reuse the project's existing components, request layer and design tokens before adding new ones.
- No new dependency without asking the user.
- Cover the loading, empty, error and long-content states, not only the normal one.

## High-risk areas
- Payments and amounts, login and permissions, anything that renders user-supplied HTML.

## Verify
- Open the page in a real browser at phone and desktop width.
- Results against mock data do not count as evidence that the real backend works. Report them separately.

## Lessons
- Disabling the submit button does not fully prevent duplicate submissions; the backend must handle them too.
- When filters change quickly, an older response can arrive last. Ignore or cancel it.
