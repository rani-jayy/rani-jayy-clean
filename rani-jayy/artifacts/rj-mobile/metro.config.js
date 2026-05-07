const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);

config.watchFolders = [workspaceRoot];

config.resolver = config.resolver ?? {};
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(workspaceRoot, "node_modules"),
];

const opentelemetryDir = path.resolve(
  workspaceRoot,
  "node_modules/.pnpm/@opentelemetry+api@1.9.1/node_modules/@opentelemetry"
);

const localSkillsDir = path.resolve(workspaceRoot, ".local");
const escapedLocalDir = localSkillsDir.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

config.resolver.blockList = [
  ...(Array.isArray(config.resolver.blockList) ? config.resolver.blockList : []),
  new RegExp(
    opentelemetryDir.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[/\\\\]api_tmp_.*"
  ),
  /node_modules[/\\].pnpm[/\\]@opentelemetry.*_tmp_.*[/\\].*/,
  new RegExp(escapedLocalDir + "[/\\\\].*"),
];

config.watchFolders = (config.watchFolders ?? []).filter(
  (folder) => !/_tmp_/.test(folder)
);

module.exports = config;
