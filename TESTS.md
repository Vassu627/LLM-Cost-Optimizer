# Tests

Run all tests:

```bash
npm test
```

## `src/lib/cost-engine.test.ts`

| Test | Covers |
| --- | --- |
| recommends cheaper model when quality allows downgrade | Downgrade lever lowers cost vs Claude Opus chat line |
| returns zero headline savings when already on smallest tier | Honest low-savings path |
| applies caching only on post-downgrade cost | Caching lever toggles with `repeatedPrefixShare` |
| batch savings require batchable share on batch-capable models | `applyBatchCost` unit behavior |
| headline savings do not exceed sum of naive lever deltas | Sequential levers / no double-count |
| aggregates multiple workload lines | `analyzeWorkload` totals |

## `src/lib/intake-schema.test.ts`

| Test | Covers |
| --- | --- |
| accepts valid payload | Happy-path Zod parse |
| rejects invalid task type | Schema rejection |
| maps intake rows to workload lines with inferred flags | `inferredFields` → UI badges |