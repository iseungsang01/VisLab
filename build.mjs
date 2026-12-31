import { build } from "esbuild";
import fs from "node:fs";
for (const [entry, template, out] of [
  ["studio", "studio", "index"],
  ["main", "page", "campus"],
]) {
  const b = await build({
    entryPoints: [entry + ".js"],
    bundle: true,
    minify: true,
    write: false,
    legalComments: "inline",
  });
  fs.writeFileSync(
    out + ".html",
    fs
      .readFileSync(template + ".html", "utf8")
      .replace(
        "__JS__",
        () =>
          b.outputFiles[0].text +
          "\n/*" +
          [
            "THREE-LICENSE.txt",
            "node_modules/three-bvh-csg/LICENSE",
            "node_modules/three-mesh-bvh/LICENSE",
          ]
            .map((f) => fs.readFileSync(f, "utf8"))
            .join("\n") +
          "*/",
      ),
  );
}
