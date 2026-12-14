import type { StudioAction } from "./studio";

export type StudioField =
  "prompt" | "project_id" | "message" | "url" | "kind" | "version" | "inspiration_token";
const fields: Record<StudioAction, StudioField[]> = {
  health: [],
  list: [],
  create: ["prompt"],
  status: ["project_id"],
  validate: ["project_id"],
  messages: ["project_id", "message"],
  fix: ["project_id"],
  fix_validation: ["project_id"],
  rebuild: ["project_id"],
  retry: ["project_id"],
  versions: ["project_id"],
  restore: ["project_id", "version"],
  import: ["kind", "url", "prompt"],
  inspiration: ["url"],
  inspiration_create: ["inspiration_token", "prompt"],
};
export function studioFormFields(action: StudioAction, kind: string): StudioField[] {
  if (action !== "import") return fields[action];
  if (kind === "app") return ["kind", "project_id"];
  if (kind === "github") return ["kind", "url"];
  return ["kind", "url", "prompt"];
}
