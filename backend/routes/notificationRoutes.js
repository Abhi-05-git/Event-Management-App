const express = require("express");
const router = express.Router();
const Event = require("../models/Event");
const User = require("../models/User");
const auth = require("../middleware/auth");
const { Op } = require("sequelize");

// All routes require authentication
router.use(auth);

// Get notifications for the current user
router.get("/", async (req, res) => {
  try {
    const userId = req.user.id;
    const notifications = [];

    // 1. Get recent events created by the user (last 7 days)
    const recentEvents = await Event.findAll({
      where: {
        userId: userId,
        createdAt: {
          [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago
        }
      },
      include: [{
        model: User,
        attributes: ['name']
      }],
      order: [['createdAt', 'DESC']],
      limit: 5
    });

    // Format recent events as notifications
    recentEvents.forEach(event => {
      const daysAgo = Math.floor((Date.now() - new Date(event.createdAt)) / (1000 * 60 * 60 * 24));
      const timeAgo = daysAgo === 0 ? 'today' : `${daysAgo} day${daysAgo > 1 ? 's' : ''} ago`;

      notifications.push({
        id: `created-${event.id}`,
        type: 'event_created',
        icon: '📅',
        title: `Created "${event.name}"`,
        description: `${event.name} was created ${timeAgo}`,
        timeAgo: timeAgo,
        eventId: event.id,
        createdAt: event.createdAt
      });
    });

    // 2. Get upcoming events for the user (next 24 hours)
    const upcomingEvents = await Event.findAll({
      where: {
        userId: userId,
        startAt: {
          [Op.gte]: new Date(),
          [Op.lte]: new Date(Date.now() + 24 * 60 * 60 * 1000) // Next 24 hours
        }
      },
      include: [{
        model: User,
        attributes: ['name']
      }],
      order: [['startAt', 'ASC']],
      limit: 5
    });

    // Format upcoming events as notifications
    upcomingEvents.forEach(event => {
      const hoursUntil = Math.floor((new Date(event.startAt) - Date.now()) / (1000 * 60 * 60));
      const timeUntil = hoursUntil === 0 ? 'now' : `in ${hoursUntil} hour${hoursUntil !== 1 ? 's' : ''}`;

      notifications.push({
        id: `upcoming-${event.id}`,
        type: 'event_upcoming',
        icon: '⏰',
        title: `Upcoming: ${event.name}`,
        description: `${event.name} starts ${timeUntil}`,
        timeUntil: timeUntil,
        eventId: event.id,
        startAt: event.startAt
      });
    });

    // 3. Get events starting in the next few hours (2-6 hours)
    const soonEvents = await Event.findAll({
      where: {
        userId: userId,
        startAt: {
          [Op.gte]: new Date(Date.now() + 2 * 60 * 60 * 1000), // In 2 hours
          [Op.lte]: new Date(Date.now() + 6 * 60 * 60 * 1000)  // In 6 hours
        }
      },
      include: [{
        model: User,
        attributes: ['name']
      }],
      order: [['startAt', 'ASC']],
      limit: 3
    });

    // Format soon events as notifications
    soonEvents.forEach(event => {
      const hoursUntil = Math.floor((new Date(event.startAt) - Date.now()) / (1000 * 60 * 60));
      const timeUntil = `in ${hoursUntil} hour${hoursUntil !== 1 ? 's' : ''}`;

      notifications.push({
        id: `soon-${event.id}`,
        type: 'event_soon',
        icon: '🔔',
        title: `Reminder: ${event.name}`,
        description: `${event.name} starts ${timeUntil}`,
        timeUntil: timeUntil,
        eventId: event.id,
        startAt: event.startAt
      });
    });

    // Sort notifications by time (most recent first)
    notifications.sort((a, b) => {
      const timeA = new Date(a.createdAt || a.startAt);
      const timeB = new Date(b.createdAt || b.startAt);
      return timeB - timeA;
    });

    // Limit to 10 most recent notifications
    const limitedNotifications = notifications.slice(0, 10);

    res.json({
      success: true,
      notifications: limitedNotifications,
      total: limitedNotifications.length
    });

  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch notifications',
      message: error.message
    });
  }
});

// Get notification count (for badge)
router.get("/count", async (req, res) => {
  try {
    const userId = req.user.id;
    let count = 0;

    // Count upcoming events in next 24 hours
    const upcomingCount = await Event.count({
      where: {
        userId: userId,
        startAt: {
          [Op.gte]: new Date(),
          [Op.lte]: new Date(Date.now() + 24 * 60 * 60 * 1000)
        }
      }
    });

    // Count events starting soon (2-6 hours)
    const soonCount = await Event.count({
      where: {
        userId: userId,
        startAt: {
          [Op.gte]: new Date(Date.now() + 2 * 60 * 60 * 1000),
          [Op.lte]: new Date(Date.now() + 6 * 60 * 60 * 1000)
        }
      }
    });

    count = upcomingCount + soonCount;

    res.json({
      success: true,
      count: count
    });

  } catch (error) {
    console.error('Error fetching notification count:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch notification count',
      message: error.message
    });
  }
});

module.exports = router;
