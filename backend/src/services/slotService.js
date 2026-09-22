const BookableActivity = require("../models/BookableActivity");
const Booking = require("../models/Booking");

// Maximum future booking window: 60 days
const MAX_BOOKING_HORIZON_DAYS = 60;

/**
 * Parses a "YYYY-MM-DD" date string and validates format
 */
const parseDateString = (dateStr) => {
  if (!dateStr || typeof dateStr !== "string") return null;
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  // Validate calendar date (e.g., February 30th is invalid)
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  if (
    dateObj.getUTCFullYear() !== year ||
    dateObj.getUTCMonth() !== month - 1 ||
    dateObj.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day, dateObj };
};

/**
 * Converts "HH:mm" string to total minutes from midnight
 */
const timeToMinutes = (timeStr) => {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
};

/**
 * Converts total minutes from midnight back to "HH:mm" string
 */
const minutesToTime = (totalMinutes) => {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};

/**
 * Calculates slot capacity and availability for a bookable activity on a specific date
 */
const calculateSlotsForDate = async ({ activityId, dateString, now = new Date() }) => {
  const parsed = parseDateString(dateString);
  if (!parsed) {
    const error = new Error("Invalid date format. Expected YYYY-MM-DD.");
    error.statusCode = 400;
    throw error;
  }

  const { year, month, day, dateObj } = parsed;

  // 1. Fetch Activity with Experience and Partner
  const activity = await BookableActivity.findById(activityId)
    .populate("experience")
    .populate("partner");

  if (!activity || !activity.isActive) {
    const error = new Error("Bookable activity not found or inactive");
    error.statusCode = 404;
    throw error;
  }

  if (!activity.experience || !activity.experience.isActive) {
    const error = new Error("Associated venue/experience is inactive");
    error.statusCode = 400;
    throw error;
  }

  if (
    !activity.partner ||
    activity.partner.status !== "APPROVED" ||
    !activity.partner.isActive
  ) {
    const error = new Error("Associated partner is not approved or active");
    error.statusCode = 400;
    throw error;
  }

  // 2. Validate booking horizon (up to 60 days in advance)
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const maxFutureDate = new Date(
    todayUtc.getTime() + MAX_BOOKING_HORIZON_DAYS * 24 * 60 * 60 * 1000
  );

  if (dateObj < todayUtc) {
    const error = new Error("Cannot query or book slots for past dates");
    error.statusCode = 400;
    throw error;
  }

  if (dateObj > maxFutureDate) {
    const error = new Error(
      `Bookings are only accepted up to ${MAX_BOOKING_HORIZON_DAYS} days in advance`
    );
    error.statusCode = 400;
    throw error;
  }

  // 3. Find operating hours for the requested day of week (0=Sunday ... 6=Saturday)
  const dayOfWeek = dateObj.getUTCDay();
  const scheduleForDay = (activity.operatingHours || []).find(
    (h) => h.dayOfWeek === dayOfWeek
  );

  // If activity is closed on this day, return empty slots
  if (!scheduleForDay || !scheduleForDay.openTime || !scheduleForDay.closeTime) {
    return {
      date: dateString,
      activityId: activity._id,
      activityTitle: activity.title,
      slotCapacity: activity.slotCapacity,
      slots: [],
    };
  }

  const openMinutes = timeToMinutes(scheduleForDay.openTime);
  const closeMinutes = timeToMinutes(scheduleForDay.closeTime);
  const duration = activity.slotDurationMinutes || 60;
  const buffer = activity.bufferMinutes || 0;

  // 4. Generate all valid discrete slots within operating window
  const generatedSlots = [];
  let currentStartMinutes = openMinutes;

  while (currentStartMinutes + duration <= closeMinutes) {
    const currentEndMinutes = currentStartMinutes + duration;
    const startTimeStr = minutesToTime(currentStartMinutes);
    const endTimeStr = minutesToTime(currentEndMinutes);

    const startDateTime = new Date(
      Date.UTC(
        year,
        month - 1,
        day,
        Math.floor(currentStartMinutes / 60),
        currentStartMinutes % 60,
        0,
        0
      )
    );

    const endDateTime = new Date(
      Date.UTC(
        year,
        month - 1,
        day,
        Math.floor(currentEndMinutes / 60),
        currentEndMinutes % 60,
        0,
        0
      )
    );

    generatedSlots.push({
      startTime: startTimeStr,
      endTime: endTimeStr,
      startDateTime,
      endDateTime,
    });

    currentStartMinutes = currentEndMinutes + buffer;
  }

  if (generatedSlots.length === 0) {
    return {
      date: dateString,
      activityId: activity._id,
      activityTitle: activity.title,
      slotCapacity: activity.slotCapacity,
      slots: [],
    };
  }

  // 5. Query active bookings occupying capacity on this date
  const startOfDay = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  const endOfDay = new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));

  const activeBookings = await Booking.find({
    activity: activity._id,
    startDateTime: { $gte: startOfDay, $lte: endOfDay },
    status: { $in: ["CONFIRMED", "PARTIAL_CHECKIN"] },
  }).select("startDateTime endDateTime numberOfMembers status");

  // 6. Compute occupancy per slot
  const slotsWithAvailability = generatedSlots.map((slot) => {
    // Count active bookings occupying this slot
    const bookedCount = activeBookings.filter((b) => {
      // Overlapping time interval collision check
      return (
        b.startDateTime.getTime() < slot.endDateTime.getTime() &&
        b.endDateTime.getTime() > slot.startDateTime.getTime()
      );
    }).length;

    const capacity = activity.slotCapacity || 1;
    const remaining = Math.max(0, capacity - bookedCount);
    const isFuture = slot.startDateTime.getTime() > now.getTime();
    const available = remaining > 0 && isFuture;

    return {
      startTime: slot.startTime,
      endTime: slot.endTime,
      startDateTime: slot.startDateTime,
      endDateTime: slot.endDateTime,
      capacity,
      booked: bookedCount,
      remaining,
      available,
    };
  });

  return {
    date: dateString,
    activityId: activity._id,
    activityTitle: activity.title,
    slotCapacity: activity.slotCapacity,
    slots: slotsWithAvailability,
  };
};

module.exports = {
  calculateSlotsForDate,
  parseDateString,
  timeToMinutes,
  minutesToTime,
  MAX_BOOKING_HORIZON_DAYS,
};
