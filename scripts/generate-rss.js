const path = require("path");

require("dotenv").config({ path: ".env.local" });
require("dotenv").config();

const { generateRSSFeeds } = require("./lib/rss-generator");

generateRSSFeeds({
  outputDirectory: path.join(process.cwd(), "output"),
});
