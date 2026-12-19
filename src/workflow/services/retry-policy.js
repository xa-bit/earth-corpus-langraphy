"use strict";

function validationRetries(ctx, section) {
  const raw = ctx.config && ctx.config[section] ? ctx.config[section].maxValidationRetries : undefined;
  const fallback = ctx.config && ctx.config.run ? ctx.config.run.maxValidationRetries : undefined;
  const value = raw === undefined || raw === null || raw === "" ? fallback : raw;
  return Math.max(0, Number(value ?? 2) || 0);
}

function validationAttempts(ctx, section) {
  return validationRetries(ctx, section) + 1;
}

module.exports = { validationRetries, validationAttempts };
