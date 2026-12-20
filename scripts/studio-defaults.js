#!/usr/bin/env node
"use strict";

/**
 * Print the effective Studio input request after applying optional local
 * defaults (data/studio-defaults.local.json). The hosted Studio input form
 * does not display JSON-schema defaults, so this command is a convenient way
 * to inspect or copy the same request the server will use for an empty Submit.
 */

const { StudioRequestSchema } = require("../src/workflow/engine/state");

const request = StudioRequestSchema.parse({});
process.stdout.write(JSON.stringify(request, null, 2) + "\n");
