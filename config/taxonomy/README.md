# Taxonomy selection

The default taxonomy is the existing qa-stats preset:

- `../qa-stats/presets/taxonomy-mainstream.json`
- `../qa-stats/presets/content-types.json`

Override them in a run config:

```json
{
  "taxonomy": {
    "path": "/absolute/path/to/taxonomy.json",
    "contentTypes": "/absolute/path/to/content-types.json"
  }
}
```

The workflow validates the taxonomy with qa-stats' `validateTaxonomy` before starting a run and records the taxonomy version/path in the run manifest.
