/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: "node",
  rootDir: ".",
  testRegex: "test/.*\.e2e-spec\.ts$",
  transform: { "^.+\.ts$": ["ts-jest", { tsconfig: "tsconfig.json" }] },
  globalSetup: require.resolve("@constructhub/service-kit/dist/testing/global-setup"),
  setupFiles: [require.resolve("@constructhub/service-kit/dist/testing/env")],
};
