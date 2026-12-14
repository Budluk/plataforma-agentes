import { expect, it } from "vitest";
import { studioFormFields } from "@/lib/core/studioForm";
import { checkStudioRequest, StudioRequest } from "@/lib/core/studio";

it("imports an existing app by ID, not URL or description", () => {
  expect(studioFormFields("import", "app")).toEqual(["kind", "project_id"]);
  expect(
    checkStudioRequest(
      StudioRequest.parse({
        action: "import",
        kind: "app",
        project_id: "3f1a2b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b",
      }),
    ),
  ).toEqual([]);
});
it("imports GitHub without the unsupported prompt", () => {
  expect(studioFormFields("import", "github")).toEqual(["kind", "url"]);
  expect(
    checkStudioRequest(
      StudioRequest.parse({
        action: "import",
        kind: "github",
        url: "https://github.com/example/repository",
      }),
    ),
  ).toEqual([]);
});
