# Ralph Loop — Usage Examples

## Direct in Chat

You can use `sessions_spawn` directly with retry logic:

### Attempt 1
```
Spawn Codex to fix the authentication bug in server.js
```

### Attempt 2 (if failed)
```
Spawn Codex: The previous attempt failed with "Cannot read property 'user' of undefined". Fix this bug in server.js
```

### Attempt 3 (if still failed)
```
Spawn Codex: Still failing. Error: "Cannot read property 'user' of undefined". Check line 42 in server.js - user object is not defined before use. Fix it.
```

---

## As a Pattern

The Ralph Loop is a **mental model**, not necessarily a tool:

1. **Try** → Run the task
2. **Fail** → Capture error
3. **Retry** → Feed error back with fresh context
4. **Repeat** → Until success

---

## In Code

```javascript
// Ralph Loop in OpenClaw
const result = await sessions_spawn({
  agentId: "codex",
  mode: "run",
  task: "Create a REST API"
});

// If failed, retry with error:
if (!result.success) {
  const retry = await sessions_spawn({
    agentId: "codex", 
    mode: "run",
    task: `Previous attempt failed: ${result.error}. Please fix and try again.`
  });
}
```

---

## Why Fresh Context Each Time

| Approach | Pros | Cons |
|----------|------|------|
| **Ralph Loop** (fresh each time) | No context pollution, tries fresh solutions | Loses learned info |
| Single agent with history | Remembers what failed | Gets stuck in wrong paths |

The Ralph Loop works because each fresh start = new perspective on the problem.
