module.exports = {
  preset: '@react-native/jest-preset',
  // The sources import './client.js' as Node's ESM wants: jest finds the .ts beside it.
  moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
  testMatch: ['<rootDir>/test/**/*.test.ts?(x)'],
  testTimeout: 60000,
}
