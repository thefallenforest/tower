# Blackthorn Keep

Delegate all sprite generation, art revisions, and sprite integration to the
`blackthorn-sprites` Codex subagent defined in
`.codex/agents/blackthorn-sprites.toml`. Give it the requested unit or faction,
the reference artwork, and whether the user wants a preview or integration.
The main agent reviews the result and handles any authorized deployment or push.

The game source is `dist/`. Its public source is on
[thefallenforest/tower main](https://github.com/thefallenforest/tower/tree/main).
