# Open issues

## Evaluate a shared ESLint entry point for every widget

Widgets currently inherit the platform ESLint configuration. A widget checked
out on its own cannot discover those rules. A small template-generated
`eslint.config.js` in each widget could import a versioned shared configuration
so standalone linting, editor diagnostics and CI use the same rules. Evaluate
the shared dependency and upgrade process before rolling this out across widgets.
