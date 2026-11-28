// Goal Updater for Scriptable. Name this script "Goal Updater".
// Run it to download the latest Goal Plan, Goal Home and Goal Countdown scripts from your site
// and save them next to this script. Your numbers and settings are not touched.

const BASE = "https://chigozie-nkwopara.netlify.app/scriptable/"
const FILES = [
  ["goal-plan.js", "Goal Plan.js"],
  ["goal-home.js", "Goal Home.js"],
  ["goal-countdown.js", "Goal Countdown.js"]
]

const here = module.filename
const dir = here.slice(0, here.lastIndexOf("/"))
const fm = here.indexOf("Mobile Documents") >= 0 ? FileManager.iCloud() : FileManager.local()

const done = []
const failed = []
for (const [remote, local] of FILES) {
  try {
    const req = new Request(BASE + remote + "?t=" + Date.now())
    req.timeoutInterval = 15
    const text = await req.loadString()
    const code = req.response ? req.response.statusCode : 0
    // A real script starts with a comment and is longer than a few lines. Anything else is an error page.
    if (code !== 200 || !text || text.indexOf("//") !== 0 || text.length < 500) throw new Error("status " + code)
    fm.writeString(fm.joinPath(dir, local), text)
    done.push(local)
  } catch (e) {
    failed.push(local + " (" + e.message + ")")
  }
}

const a = new Alert()
a.title = failed.length ? "Some scripts were not updated" : "Scripts updated"
a.message = (done.length ? "Updated: " + done.join(", ") + ".\n" : "") + (failed.length ? "Not updated: " + failed.join(", ") + ".\nCheck your connection and that the site has the latest version, then run this again." : "Open Goal Home to use them.")
a.addAction("OK")
await a.present()
Script.complete()
