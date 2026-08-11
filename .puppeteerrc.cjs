const { join } = require("path");

/** Chrome is cached inside the repo, not in ~/.cache, so the copy downloaded at
 *  build time ships with the deploy. Without this, Render's build and runtime
 *  filesystems disagree and Chrome launches fail with "Could not find Chrome". */
module.exports = {
  cacheDirectory: join(__dirname, ".cache", "puppeteer"),
};
