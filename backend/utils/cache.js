const NodeCache = require('node-cache');

// TTL 60 seconds for hub directory caching
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

module.exports = cache;

