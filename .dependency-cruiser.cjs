module.exports = {
  forbidden: [
    {
      name: "no-cycles",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "core-is-independent-of-platform",
      severity: "error",
      from: { path: "^src/core/" },
      to: {
        path: String.raw`^(src/(browser|drawing|sound)/|node_modules/(pixi\.js|@pixi/))`,
        reachable: true,
      },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsConfig: { fileName: "tsconfig.json" },
  },
};
