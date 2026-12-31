import { build } from "esbuild";
import fs from "node:fs";
const licenses = [
  "THREE-LICENSE.txt",
  "pbr/EZ-TREE-LICENSE.txt",
  "node_modules/fflate/LICENSE",
  "node_modules/three-bvh-csg/LICENSE",
  "node_modules/three-mesh-bvh/LICENSE",
]
  .map((f) => fs.readFileSync(f, "utf8"))
  .join("\n");
const base = { bundle: true, minify: true, legalComments: "inline" };
const entries = [
  ["studio", "studio", "index"],
  ["trials", "trial-page", "examples"],
  ["main", "page", "campus"],
];
fs.mkdirSync("offline", { recursive: true });
const web = await build({
  ...base,
  entryPoints: ["studio.js", "main.js", "trials.js"],
  splitting: true,
  format: "esm",
  outdir: "web",
  metafile: true,
  entryNames: "[name]-[hash]",
  chunkNames: "lib-[hash]",
  loader: { ".webp": "file", ".jpg": "file", ".hdr": "file" },
  assetNames: "[name]-[hash]",
});
fs.writeFileSync("web/NOTICE.txt", licenses);
for (const [entry, template, out] of entries) {
  const html = fs.readFileSync(template + ".html", "utf8");
  const script = Object.entries(web.metafile.outputs).find(
    ([path, info]) => info.entryPoint === entry + ".js",
  )[0];
  fs.writeFileSync(
    out + ".html",
    html.replace(
      /<script>\s*__JS__;?\s*<\/script>/,
      () =>
        '<script>if(location.protocol==="file:")location.replace("offline/' +
        out +
        '.html"+location.search)</script><script type="module" src="./' +
        script +
        '"></script>\n<!-- web/NOTICE.txt -->',
    ),
  );
  const b = await build({
    ...base,
    entryPoints: [entry + ".js"],
    write: false,
    loader: { ".webp": "dataurl", ".jpg": "dataurl", ".hdr": "dataurl" },
  });
  fs.writeFileSync(
    "offline/" + out + ".html",
    html.replace(
      "__JS__",
      () => b.outputFiles[0].text + "\n/*" + licenses + "*/",
    ),
  );
}
fs.writeFileSync(
  "buildFiles.json",
  JSON.stringify([...Object.keys(web.metafile.outputs), "web/NOTICE.txt"]),
);
