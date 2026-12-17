import { readFileSync } from "node:fs";
import path from "node:path";
import type { ContentSource } from "./siteContent";

export const nodeContentSource = (
  contentDir: string,
  parseYaml: ContentSource["parseYaml"],
): ContentSource => ({
  read: (relativePath) =>
    readFileSync(path.join(contentDir, relativePath), "utf8"),
  parseYaml,
});
