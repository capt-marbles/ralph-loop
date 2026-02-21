# ralph-loop

> Spawns sub-agents in a loop until they succeed — fresh context each iteration.

## Description

A Ralph Loop skill that repeatedly spawns sub-agents with fresh context, passing error feedback from previous attempts until the task succeeds or max attempts reached.

## Usage

```
ralph-loop: agentId=codex task="Fix the bug in auth.ts" maxAttempts=5
```

## Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| agentId | string | Yes | — | Agent to spawn (codex, claude-code, etc.) |
| task | string | Yes | — | Task description |
| maxAttempts | number | No | 5 | Maximum retry attempts |
| context | string | No | — | Additional context to pass |

## How It Works

1. Spawns sub-agent with fresh context
2. Waits for completion
3. If failed, captures error and spawns again with error context appended
4. Repeats until success or max attempts
5. Returns final result

## Example

```
ralph-loop: agentId=codex task="Create a REST API endpoint for /users" maxAttempts=3
```

## Implementation

```typescript
// Ralph Loop Pattern
let attempts = 0;
let lastError = "";

while (attempts < maxAttempts) {
  const taskWithContext = attempts > 0 
    ? `${task}\n\nPrevious attempt failed with:\n${lastError}`
    : task;
  
  const result = await sessions_spawn({
    agentId,
    mode: "run",
    task: taskWithContext,
    timeoutSeconds: 300
  });
  
  if (result.success) {
    return result;
  }
  
  lastError = result.error || "Unknown error";
  attempts++;
}

return { success: false, error: `Failed after ${maxAttempts} attempts: ${lastError}` };
```

## Why Fresh Context?

Each spawn creates a completely new agent session:
- No context pollution from failed attempts
- AI starts fresh each time
- Avoids getting stuck in wrong solutions

This is the "Ralph Wiggum" technique — named after the Simpsons character who "loops" until success.
