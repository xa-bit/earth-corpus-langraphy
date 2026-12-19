# Taxonomy selection

The default taxonomy is bundled with this project:

- `data/taxonomy/taxonomy-mainstream.json`
- `data/taxonomy/content-types.json`

The tree, hierarchy and descriptions were migrated from the qa-stats mainstream
preset. No sibling project is required at runtime.

Override the defaults in a run config or from the Web Control Center:

```json
{
  "taxonomy": {
    "path": "/absolute/path/to/taxonomy.json",
    "contentTypes": "/absolute/path/to/content-types.json"
  }
}
```

The workflow validates the taxonomy with the bundled qa-stats validation
logic before starting a run and records the taxonomy version/path in the run
manifest. Additional taxonomy files can be placed under `data/taxonomy/` and
selected from the Web UI.
