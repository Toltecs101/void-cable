// node tools/build.mjs: src/shell.html + src/style.css + src/core.js + src/names.js + src/app/*.js -> public/index.html (one self-contained file)
import fs from "node:fs";
const rd = f => fs.readFileSync(f, "utf8");
const app = fs.readdirSync("src/app").filter(f => f.endsWith(".js")).sort().map(f => rd("src/app/" + f));
const core = rd("src/core.js").replace(/\nexport \{[\s\S]*?\};\n/, "\n");
const js = [core, rd("src/names.js"), ...app].join("\n");
if (js.includes("</script")) throw new Error("the script contains </script");
const out = rd("src/shell.html").replace("/*__CSS__*/", () => rd("src/style.css")).replace("/*__JS__*/", () => js);
fs.writeFileSync("public/index.html", out);
fs.writeFileSync("/tmp/vc-check.js", js);
console.log("public/index.html", (out.length / 1024).toFixed(0) + " KB");
