# sparity

Sparity reads newline-delimited JSON events and turns them into tab-separated records. It is a small TypeScript utility for inspecting stream logs without a build step.

## Run

```sh
node --experimental-strip-types src/cli.ts stream.log --event delta
```

Each output row contains the source line, event name, optional id, and JSON data. Parse errors go to stderr and set exit code 1.

## Test

```sh
node --test --experimental-strip-types
```
