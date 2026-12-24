'use strict';

const self = module.exports;

/**
 * @description Sleep for a given time in ms
 *
 * @param {Number} ms Time in milliseconds for sleep
 * @returns {Promise} Promise that resolves after ms milliseconds
 */
exports.sleep = async function (ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

/**
 * @description Generate a random UUID
 *
 * @returns {String} Random UUID
 */
exports.randomUUID = function () {
  const characters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const uuidLength = 8;
  const timestamp = new Date().getTime().toString();
  let uuid = '';
  const seed = timestamp + characters;

  for (let i = 0; i < uuidLength; i++) {
    const randomIndex = Math.floor(Math.random() * seed.length);
    uuid += seed.charAt(randomIndex);
  }

  return uuid;
};

/**
 * @description Update the Capabilities discovered with checkCapabilities()
 * @param {Object} ctx - Homey context
 * @param {Array} driverCapabilities - Capabilities from the driver
 * @param {Array} deviceCapabilities - Capabilities from the device
 */
exports.updateCapabilities = function (ctx, driverCapabilities, deviceCapabilities) {
  try {
    const newC = driverCapabilities.filter((d) => !deviceCapabilities.includes(d));
    const oldC = deviceCapabilities.filter((d) => !driverCapabilities.includes(d));

    ctx.log(`${ctx.getName()} - Got old capabilities =>`, oldC);
    ctx.log(`${ctx.getName()} - Got new capabilities =>`, newC);

    oldC.forEach((c) => {
      ctx.log(`${ctx.getName()} - updateCapabilities => Remove `, c);
      ctx.removeCapability(c);
    });
    self.sleep(2000);
    newC.forEach((c) => {
      ctx.log(`${ctx.getName()} - updateCapabilities => Add `, c);
      ctx.addCapability(c);
    });
    self.sleep(2000);
  } catch (error) {
    ctx.log(error);
  }
};

/**
 * @description Check if Capabilities has changed and update them
 * @param {Object} ctx - Homey context
 * @returns {Object} deviceCapabilities - Device Capabilities
 */
exports.checkCapabilities = function (ctx) {
  try {
    const driverManifest = ctx.driver.manifest;
    const driverCapabilities = driverManifest.capabilities;
    const deviceCapabilities = ctx.getCapabilities();

    ctx.log(`${ctx.getName()} - checkCapabilities for`, driverManifest.id);
    ctx.log(`${ctx.getName()} - Found capabilities =>`, deviceCapabilities);

    self.updateCapabilities(ctx, driverCapabilities, deviceCapabilities);

    return deviceCapabilities;
  } catch (error) {
    ctx.log(error);
    return [];
  }
};

/**
 * @description Polling interval to update the device capability values
 * Synchonized to run on the minute
 * @param {Object} ctx - Homey context
 * @param {number} ms - Number of milliseconds for interval
 */
exports.startInterval = async function (ctx, ms) {
  // Calculate the time remaining until the next minute
  const now = new Date();
  const startDelay = (60 - now.getSeconds()) * 1000 + now.getMilliseconds();

  try {
    ctx.log(`${ctx.homey.manifest.id}/${ctx.homey.manifest.version} - onPollInterval =>`, ms);
    // Wait until the next minute before starting the interval
    ctx.setTimeout(() => {
      // Set the interval to run every 60 seconds
      ctx.onPollInterval = ctx.setInterval(ctx.onInterval.bind(ctx), ms);
    }, startDelay);
  } catch (error) {
    ctx.log(`${ctx.homey.manifest.id}/${ctx.homey.manifest.version} - error =>`, error);
  }
};

/**
 * @description Clear all intervals
 * @param {Object} ctx - Homey context
 */
exports.clearIntervals = async function (ctx) {
  try {
    ctx.log(`${ctx.homey.manifest.id}/${ctx.homey.manifest.version} - clearIntervals =>`, ms);
    clearInterval(ctx.onPollInterval);
  } catch (error) {
    ctx.log(`${ctx.homey.manifest.id}/${ctx.homey.manifest.version} - error =>`, error);
  }
};

/**
 * @description Convert string time value (HH:mm) to minutes
 *
 * @param {String} t String time format HH:mm
 * @returns {Number} Time in minutes
 */
exports.strToMins = function (t) {
  const s = t.split(':');
  return Number(s[0]) * 60 + Number(s[1]);
};

/**
 * @description Convert minutes to string time value (HH:mm)
 *
 * @param {Number} t Time in minutes
 * @returns {String} String time format HH:mm
 */
exports.minsToStr = function (m) {
  return `${Math.trunc(m / 60)}:${`00${m % 60}`.slice(-2)}`;
};

/**
 * @description Get the calendar day of a date in the given timezone
 * @param {Date} date Date to convert
 * @param {String} timeZone Timezone, for example 'Europe/Helsinki'
 * @returns {Number} Days since 1970-01-01
 */
function dayNumber(date, timeZone) {
  const [month, day, year] = date.toLocaleDateString('en-US', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone }).split('/');
  return Date.UTC(year, month - 1, day) / 86400000;
}

/**
 * @description Get the calendar week (Monday to Sunday) of a date in the given timezone
 * @param {Date} date Date to convert
 * @param {String} timeZone Timezone, for example 'Europe/Helsinki'
 * @returns {Number} Weeks since the week of 1970-01-01, which was a Thursday
 */
function weekNumber(date, timeZone) {
  return Math.floor((dayNumber(date, timeZone) + 3) / 7);
}

/**
 * @description Test if given date is today
 *
 * @param {Date} d Date to test
 * @param {String} timeZone Timezone to compare in
 * @returns {Boolean} True if date is today
 */
exports.isToday = function (d, timeZone) {
  return dayNumber(d, timeZone) === dayNumber(new Date(), timeZone);
};

/**
 * @description Test if given date is tomorrow
 *
 * @param {Date} d Date to test
 * @param {String} timeZone Timezone to compare in
 * @returns {Boolean} True if date is tomorrow
 */
exports.isTomorrow = function (d, timeZone) {
  return dayNumber(d, timeZone) === dayNumber(new Date(), timeZone) + 1;
};

/**
 * @description Test if given date is weekend
 *
 * @param {Date} d Date to test
 * @returns {Boolean} True if date is weekend
 */
exports.isWeekend = function (d) {
  return d.getDay() === 0 || d.getDay() === 6;
};

/**
 * @description Test if given date is this week (Monday to Sunday)
 * @param {Date} d Date to test
 * @param {String} timeZone Timezone to compare in
 * @returns {Boolean} True if date is this week
 */
exports.isThisWeek = function (d, timeZone) {
  return weekNumber(d, timeZone) === weekNumber(new Date(), timeZone);
};

/**
 * @description Test if given date is next week (Monday to Sunday)
 * @param {Date} d Date to test
 * @param {String} timeZone Timezone to compare in
 * @returns {Boolean} True if date is next week
 */
exports.isNextWeek = function (d, timeZone) {
  return weekNumber(d, timeZone) === weekNumber(new Date(), timeZone) + 1;
};

/**
 * @description Test if given date is this month
 * @param {Date} d Date to test
 * @returns {Boolean} True if date is this month
 */
exports.isThisMonth = function (d) {
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return d >= firstDay && d <= lastDay;
};

/**
 * @description Test if given date is next month
 * @param {Date} d Date to test
 * @returns {Boolean} True if date is next month
 */
exports.isNextMonth = function (d) {
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 2, 0);
  return d >= firstDay && d <= lastDay;
};
