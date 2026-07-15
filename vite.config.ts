import { defineConfig, type Plugin } from "vite";
import uni from "@dcloudio/vite-plugin-uni";
import fs from "node:fs";
import path from "node:path";

function patchMpWeixinOutput(outputDir: string) {
  const configPath = path.join(outputDir, "project.config.json");
  if (!fs.existsSync(configPath)) {
    return;
  }

  const config = JSON.parse(
    fs.readFileSync(configPath, "utf-8"),
  ) as Record<string, unknown>;

  config.setting = {
    ...(config.setting as Record<string, unknown>),
    urlCheck: false,
    es6: false,
    enhance: false,
    postcss: false,
    minified: false,
    minifyWXML: false,
    minifyWXSS: false,
    compileHotReLoad: true,
    babelSetting: {
      ignore: ["**/*"],
    },
  };
  config.libVersion = "3.5.7";
  config.projectname = "xunjian-web";

  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

  const privateConfigPath = path.join(outputDir, "project.private.config.json");
  fs.writeFileSync(
    privateConfigPath,
    JSON.stringify(
      {
        description: "私有配置",
        setting: {
          es6: false,
          enhance: false,
          postcss: false,
          minified: false,
          babelSetting: {
            ignore: ["**/*"],
          },
        },
        libVersion: "3.5.7",
      },
      null,
      2,
    ),
  );
}

/** 修正微信小程序 project.config，避免开发者工具二次编译报错 */
function patchMpWeixinProjectConfig(): Plugin {
  const applyPatch = () => {
    if (process.env.UNI_PLATFORM !== "mp-weixin") {
      return;
    }

    const outputDir = process.env.UNI_OUTPUT_DIR;
    if (!outputDir) {
      return;
    }

    patchMpWeixinOutput(outputDir);
  };

  return {
    name: "patch-mp-weixin-project-config",
    writeBundle: applyPatch,
    closeBundle: applyPatch,
  };
}

export default defineConfig({
  plugins: [uni(), patchMpWeixinProjectConfig()],
  css: {
    preprocessorOptions: {
      scss: {
        silenceDeprecations: ["legacy-js-api", "color-functions", "import"],
      },
    },
  },
});
