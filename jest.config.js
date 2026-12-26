module.exports = {
  preset: "jest-expo",
  testMatch: ["**/?(*.)+(spec|test).[jt]s?(x)"],
  clearMocks: true,
  collectCoverageFrom: [
    "src/services/**/*.ts",
    "!src/services/**/*.d.ts"
  ]
};
