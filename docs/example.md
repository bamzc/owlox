# Walkthrough

An illustrative example, not a recorded session.

**You**

```
/owlox:team Add CSV export to the orders page
```

**Claude** reads the project, then proposes a plan:

> - Do: an Export button that downloads the filtered orders as CSV
> - Not do: Excel format, background export
> - May change: `src/orders/`, `src/lib/csv.ts`, `src/lib/csv.test.ts`
> - Verify: tests for quoting, empty results and active filters; `npm run check`
> - Size: medium, no independent review
>
> Is there a row limit?

**You:** 10,000 rows. Go ahead.

**Claude** records the scope and sends the brief to Codex:

```
$ scope-check.sh start . csv-export src/orders/ src/lib/csv.ts src/lib/csv.test.ts
```

**Codex** delivers. Claude checks the scope first:

```
$ scope-check.sh check . csv-export
OUT OF SCOPE  package.json
ok            src/lib/csv.test.ts
ok            src/lib/csv.ts
ok            src/orders/ExportButton.tsx
4 changed, 1 out of scope
```

Codex added a CSV library. Claude sends it back: remove the dependency, keep the rest. The second delivery is in scope, and Claude reruns `npm run check`.

**Claude** reports:

> Pass, after one rework round. Checked by me: scope, `npm run check`, the three CSV tests. Not verified: opening the file in Excel. Nothing is committed.
