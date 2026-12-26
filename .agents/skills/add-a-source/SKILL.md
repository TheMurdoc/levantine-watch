---
name: add-a-source
description: Add a data source to the Levantine Watch collector and page, or replace one. Use when a task names a new feed, API or layer.
---

# Add a source

1. **Terms first.** Read the provider's own terms. If they do not allow public display, stop and report it.
2. **One polite request** to see the real answer. Save a trimmed copy in `collector/tests/` with names and numbers changed
   where they identify a person.
3. **The fetcher.** `fetch_x(state)` returns `(data, status)`. `status` has `name`, `note`, `ok` and `live`. Keep the last good
   answer in `state` with its time. Set a timeout on every request. Read keys with `os.environ.get`, and return a "not
   configured" status when one is missing.
4. **Bounds.** Drop what falls outside the map box. Cap the number of items.
5. **Wire it in** near the end of `main()` in `collect.py`. A new top-level key in `live.json` must not be one of
   `PRIVATE_KEYS`.
6. **The page.** Merge it where `lwMergeLive` merges the others, draw it in its own layer with a chip and a legend entry, and
   give each item buttons to its origin.
7. **Test** the parser on the saved copy, including an empty answer and an error. Then run all the tests.
8. **README**: a row in each table, with the credit the licence asks for.
