'use strict';

// Cron Parser from https://github.com/harrisiirak/cron-parser
const { CronExpressionParser } = require('cron-parser');
const {
  isToday, isTomorrow, isThisWeek, isNextWeek
} = require('../helpers');

exports.init = async function(ctx) {
  // App flow cards.
  const condition_IS_CRONTIME_MATCH = ctx.homey.flow.getConditionCard('is_crontime_match');
  condition_IS_CRONTIME_MATCH.registerRunListener(async (args, state) => {
    // Get Homey timezone.
    const myTimezone = await ctx.homey.clock.getTimezone();
    // Current date/time.
    const now = new Date();

    try {
      return isDateInCronExpression(now, args.cronExpr, myTimezone);
    } catch (error) {
      ctx.error(`condition_IS_CRONTIME_MATCH - invalid cron expression: ${error.message}`);
      return false;
    }
  });

  // Device flow cards.
  const condition_IS_ENABLED = ctx.homey.flow.getConditionCard('is_enabled');
  condition_IS_ENABLED.registerRunListener(async (args, state) => {
    return await args.device.getCapabilityValue('is_enabled') === true;
  });

  const condition_IS_SCHEDULED_IN = ctx.homey.flow.getConditionCard('is_scheduled_in');
  condition_IS_SCHEDULED_IN.registerRunListener(async (args, state) => {
    if (await args.device.getCapabilityValue('is_enabled') === true) {
      const timeNext = new Date(await args.device.getCapabilityValue('text_schedule_next'));
      if (timeNext - (args.minutes * 60 * 1000) < Date.now()) return true;
    }
    return false;
  });

  const condition_IS_SCHEDULED_TODAY = ctx.homey.flow.getConditionCard('is_scheduled_today');
  condition_IS_SCHEDULED_TODAY.registerRunListener(async (args, state) => {
    if (await args.device.getCapabilityValue('is_enabled') === true) {
      const timeNext = new Date(await args.device.getCapabilityValue('text_schedule_next'));
      return isToday(timeNext, ctx.homey.clock.getTimezone());
    }
    return false;
  });

  const condition_IS_SCHEDULED_TOMORROW = ctx.homey.flow.getConditionCard('is_scheduled_tomorrow');
  condition_IS_SCHEDULED_TOMORROW.registerRunListener(async (args, state) => {
    if (await args.device.getCapabilityValue('is_enabled') === true) {
      const timeNext = new Date(await args.device.getCapabilityValue('text_schedule_next'));
      return isTomorrow(timeNext, ctx.homey.clock.getTimezone());
    }
    return false;
  });

  const condition_IS_SCHEDULED_THIS_WEEK = ctx.homey.flow.getConditionCard('is_scheduled_this_week');
  condition_IS_SCHEDULED_THIS_WEEK.registerRunListener(async (args, state) => {
    if (await args.device.getCapabilityValue('is_enabled') === true) {
      const timeNext = new Date(await args.device.getCapabilityValue('text_schedule_next'));
      return isThisWeek(timeNext, ctx.homey.clock.getTimezone());
    }
    return false;
  });

  const condition_IS_SCHEDULED_NEXT_WEEK = ctx.homey.flow.getConditionCard('is_scheduled_next_week');
  condition_IS_SCHEDULED_NEXT_WEEK.registerRunListener(async (args, state) => {
    if (await args.device.getCapabilityValue('is_enabled') === true) {
      const timeNext = new Date(await args.device.getCapabilityValue('text_schedule_next'));
      return isNextWeek(timeNext, ctx.homey.clock.getTimezone());
    }
    return false;
  });
};

/**
 * Tells whether the date, in the given timezone, matches the cron expression; throws on an invalid expression.
 * @param {Date} date
 * @param {string} cronExpression
 * @param {string} timezone
 * @returns {boolean}
 */
function isDateInCronExpression(date, cronExpression, timezone = 'UTC') {

  const weekDays = {
    mon: 1,
    tue: 2,
    wed: 3,
    thu: 4,
    fri: 5,
    sat: 6,
    sun: 0,
    monday: 1,
    tuesday: 2,
    wednesday: 3,
    thursday: 4,
    friday: 5,
    saturday: 6,
    sunday: 0,
  };

  const lastDayOfMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  const dateOptions = {
    timeZone: timezone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false,
    weekday: 'short',
  };

  // Convert date to local timezone as testValues.
  const testDateTime = date.toLocaleString('en-US', dateOptions);
  const testDateTimeParts = testDateTime.split(',');
  const testDateParts = testDateTimeParts[1].split('/');
  const testTimeParts = testDateTimeParts[2].split(':');
  const testDayOfWeek = weekDays[testDateTimeParts[0].toLowerCase().trim()];
  const testYear = parseInt(testDateParts[2], 10);
  const testMonth = parseInt(testDateParts[0], 10);
  const testDay = parseInt(testDateParts[1], 10);
  const testHour = parseInt(testTimeParts[0], 10);
  const testMinute = parseInt(testTimeParts[1], 10);
  // const testSecond = parseInt(testTimeParts[2], 10);

  // Check if the year is a leap year and adjust the last day of February accordingly.
  if ((testYear % 4 === 0 && testYear % 100 !== 0) || testYear % 400 === 0) lastDayOfMonth[1] = 29;

  const cronFields = CronExpressionParser.parse(cronExpression).fields;

  // boolean for each test value if included in the field's values
  const isMinute = cronFields.minute.values.includes(testMinute);
  const isHour = cronFields.hour.values.includes(testHour);
  const isDay = cronFields.dayOfMonth.values.includes(testDay);
  const isMonth = cronFields.month.values.includes(testMonth);
  const isDayOfWeek = cronFields.dayOfWeek.values.includes(testDayOfWeek);
  // If last of day of month, then check if dayOfMonth includes 'L'
  const isLastDayOfMonth = ((testDay === lastDayOfMonth[testMonth - 1]) && cronFields.dayOfMonth.values.includes('L'));
  // If the DayOfWeek is within last seven days of the month, then check if dayOfWeek includes '0L - 7L'
  const isLastWeekdayOfMonth = ((testDay > (lastDayOfMonth[testMonth - 1] - 7)) && cronFields.dayOfWeek.values.includes(`${testDayOfWeek}L`));

  return (isMinute && isHour && (isDay || isLastDayOfMonth) && isMonth && (isDayOfWeek || isLastWeekdayOfMonth));
}

exports.isDateInCronExpression = isDateInCronExpression;
