// Dates of the server: dayjs with its UTC mode (dayjs.utc), used by the date filters of the connectors.
// No locale is ever set here: a week starts on Sunday, whatever the language of the interface.
const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');

dayjs.extend(utc);

module.exports = dayjs;
