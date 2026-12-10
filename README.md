# Minimal Todo

Minimal Todo is a browser-based task manager with inbox, today, upcoming, and completed views.

## Language

The app opens in Simplified Chinese by default. Select **English** in the top bar or open `/?lang=en` to use the English interface. Select **中文** to switch back.

Tasks and projects are stored in your browser. Both languages use the same data on the same site, and switching languages keeps the text you entered.

## Build and publish

The worker has no dependencies to install.

Edit `worker/index.js`, then publish through the Sites hosting workflow with this starter's build and validation in `commands`.

The build copies only `worker/index.js` and `.openai/hosting.json`. Do not add standalone asset files. Embed any essential raster bytes in `worker/index.js` and serve or reference them as a data URL.

Pass these argument arrays as `commands`:

```json
[
  ["bash", "scripts/build.sh"],
  ["node", "scripts/validate-artifact.mjs"]
]
```

The deterministic build produces:

```text
dist/
├── .openai/
│   └── hosting.json
└── server/
    └── index.js
```

`dist/server/index.js` is an ES module with a default export containing `fetch(request, env, ctx)`. Edit `worker/index.js`, not the generated file under `dist/`.
