// TypeScript 6 checks side-effect imports (noUncheckedSideEffectImports):
// stylesheets are resolved by Vite, so declare them for the type checker.
declare module '*.css'
