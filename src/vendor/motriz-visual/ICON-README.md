# MOTRIZ icon palette guard (Alpha10 pilot compatible)
Optional explicit project root rip-logo-identity.json:
- scope: icon-exact-palette
- profile and profile_sha256: canonical MOTRIZ IDENTIDADE VISUAL profile
- min_locked_pixels: optional integer 1..65536 (default 16)
The existing Integrar logotipo flow validates the selected 256x256 PNG before creating its own native backup and writing PNG/ICO. It counts exact fully opaque RGB pixels matching each declared locked palette color. Non-color locks, nonexistent/invalid profile, unsupported PNG or insufficient pixels abstain. It does not validate semantic color roles, overall design, geometry, typography or ownership. Without an explicit file the original native flow and return remain identical. Python 3 required only for the opted-in guard. Existing project data and logo are not changed by the validator itself.
Proof: node testes/motriz-logo.test.cjs; native project-icon.apply with original pipeline, 12 positive, 24 negatives, 5 independent mixed PNG filter controls, invalid hash and CRC rejected before writes; regular existing project icon test 8/8. Same test can target an isolated installed-pilot module via RIP_LOGO_MODULE (absolute path to copied module). No pilot-specific source or user logo included.
