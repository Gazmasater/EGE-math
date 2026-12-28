'use strict';

const fs = require('node:fs');
const {gunzipSync} = require('node:zlib');

// Compare the original HTML bytes to the reviewed hash even after compression.
module.exports = function readReviewedSnapshot(file) {
  if (fs.existsSync(file)) return fs.readFileSync(file);
  return gunzipSync(fs.readFileSync(file + '.gz'));
};
