import fs from "node:fs";
const base="http://127.0.0.1:3000";
const status=await (await fetch(base+"/api/status")).json();
const map=await (await fetch(base+"/api/map/health")).json();
const oauth=await fetch(base+"/api/auth/discord",{redirect:"manual"});
const location=oauth.headers.get("location")||"";
const report={at:new Date().toISOString(),minecraft:{online:status.online,source:status.source},map:{ok:map.ok,status:map.status},discordOAuth:{status:oauth.status,configured:location.startsWith("https://discord.com/")}};
fs.writeFileSync("artifacts/redesign/integrations.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify(report));
