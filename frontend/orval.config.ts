import { defineConfig } from "orval";

export default defineConfig({
  api: {
    input: {
      target: "http://localhost:5001/docs-json",
    },
    output: {
      mode: "tags-split",
      target: "src/api/generated/endpoints",
      schemas: "src/api/generated/models",
      client: "react-query",
      clean: true, // xoá file cũ khi sinh lại
      httpClient: "axios",
      // prettier: true, // ko dùg đc từ Orval v8
      override: {
        mutator: {
          path: "src/api/mutator/custom-instance.ts",
          name: "customInstance",
        },
      },
    },
    hooks: {
      afterAllFilesWrite: "prettier --write",
    },
  },
});
