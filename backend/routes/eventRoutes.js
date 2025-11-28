
const express = require("express");
const router = express.Router();
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const auth = require("../middleware/auth");

// Public routes (no auth required) - must be before router.use(auth)

// Get statistics for dashboard (temporarily public for testing)
router.get("/stats", async (req, res) => {
  try {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Calculate previous month (handle year boundary)
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;

    // Get all events (public for testing - normally would filter by userId)
    const allEvents = await Event.findAll({
      order: [["startAt", "ASC"]]
    });

    // Calculate current month events
    const currentMonthEvents = allEvents.filter(event => {
      const eventDate = new Date(event.startAt);
      return eventDate.getMonth() === currentMonth && eventDate.getFullYear() === currentYear;
    });

    // Calculate previous month events
    const previousMonthEvents = allEvents.filter(event => {
      const eventDate = new Date(event.startAt);
      return eventDate.getMonth() === prevMonth && eventDate.getFullYear() === prevYear;
    });

    // Calculate end of previous month
    const prevMonthEnd = new Date(currentYear, prevMonth + 1, 0);

    // Calculate upcoming and past events
    const upcomingEvents = allEvents.filter(event => new Date(event.startAt) > now);
    const pastEvents = allEvents.filter(event => new Date(event.startAt) <= now);

    // Calculate previous month's upcoming and past events
    const previousUpcomingEvents = allEvents.filter(event => new Date(event.startAt) > prevMonthEnd);
    const previousPastEvents = allEvents.filter(event => new Date(event.startAt) <= prevMonthEnd);

    // Helper function to calculate percentage change
    const calculatePercentageChange = (current, previous) => {
      if (previous === 0) {
        return current > 0 ? "+100.0%" : "0.0%";
      }
      const change = ((current - previous) / previous) * 100;
      const sign = change >= 0 ? "+" : "";
      return `${sign}${change.toFixed(1)}%`;
    };

    const stats = {
      totalEvents: allEvents.length,
      totalEventsChange: calculatePercentageChange(currentMonthEvents.length, previousMonthEvents.length),
      upcomingEvents: upcomingEvents.length,
      upcomingEventsChange: calculatePercentageChange(upcomingEvents.length, previousUpcomingEvents.length),
      pastEvents: pastEvents.length,
      pastEventsChange: calculatePercentageChange(pastEvents.length, previousPastEvents.length),
      thisMonth: currentMonthEvents.length,
      thisMonthChange: calculatePercentageChange(currentMonthEvents.length, previousMonthEvents.length),
    };

    res.json(stats);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Public routes for viewing and registering events (require auth)
router.get("/public/events", auth, async (req, res) => {
  try {
    const events = await Event.findAll({ order: [["startAt", "ASC"]] });
    res.json(events);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/public/events/:id/register", auth, async (req, res) => {
  try {
    const event = await Event.findOne({ where: { id: req.params.id } });
    if (!event) return res.status(404).json({ error: "Event not found" });

    if (new Date() >= new Date(event.startAt)) {
      return res.status(400).json({ error: "Event has already started" });
    }

    await Registration.findOrCreate({
      where: { userId: req.user.id, eventId: event.id },
      defaults: { userId: req.user.id, eventId: event.id },
    });
    res.json({ message: "Registered successfully" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// All routes below require valid JWT
router.use(auth);

// Create (private to owner)
router.post("/", async (req, res) => {
  try {
    const { name, startAt, location, description, type, priority } = req.body;
    if (!name?.trim() || !startAt || !location?.trim()) {
      return res.status(400).json({ error: "Name, start time, and location are required" });
    }
    const event = await Event.create({ name, startAt, location, description, type, priority, userId: req.user.id });
    res.json(event);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Get all events (owner only)
router.get("/", async (req, res) => {
  try {
    const events = await Event.findAll({ where: { userId: req.user.id }, order: [["startAt", "ASC"]] });
    res.json(events);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Get single (must belong to owner)
router.get("/:id", async (req, res) => {
  try {
    const event = await Event.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!event) return res.status(404).json({ error: "Event not found" });
    res.json(event);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Update (owner)
router.put("/:id", async (req, res) => {
  try {
    const event = await Event.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!event) return res.status(404).json({ error: "Event not found" });
    const { name, startAt, location, description, type, priority } = req.body;
    await event.update({ name, startAt, location, description, type, priority });
    res.json(event);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Delete (owner)
router.delete("/:id", async (req, res) => {
  try {
    const event = await Event.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!event) return res.status(404).json({ error: "Event not found" });
    await event.destroy();
    res.json({ message: "Event deleted" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Register current user to (their) event (kept for extensibility)
router.post("/:id/register", async (req, res) => {
  try {
    const event = await Event.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!event) return res.status(404).json({ error: "Event not found" });

    // Check if event has already started
    if (new Date() >= new Date(event.startAt)) {
      return res.status(400).json({ error: "Event has already started" });
    }

    await Registration.findOrCreate({
      where: { userId: req.user.id, eventId: event.id },
      defaults: { userId: req.user.id, eventId: event.id },
    });
    res.json({ message: "Registered successfully" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Public routes (no auth required)

// Get all public events
router.get("/public/events", async (req, res) => {
  try {
    const events = await Event.findAll({ order: [["startAt", "ASC"]] });
    res.json(events);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Register current user to any event
router.post("/public/events/:id/register", auth, async (req, res) => {
  try {
    const event = await Event.findOne({ where: { id: req.params.id } });
    if (!event) return res.status(404).json({ error: "Event not found" });

    // Check if event has already started
    if (new Date() >= new Date(event.startAt)) {
      return res.status(400).json({ error: "Event has already started" });
    }

    await Registration.findOrCreate({
      where: { userId: req.user.id, eventId: event.id },
      defaults: { userId: req.user.id, eventId: event.id },
    });
    res.json({ message: "Registered successfully" });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/activities", async (req, res) => {
  try {
    // Mock recent activity data
    const activities = [
      { icon: "📅", description: 'Created "Marketing Meeting"', timeAgo: "2 hours ago" },
      { icon: "✔️", description: 'Completed "Team Building"', timeAgo: "5 hours ago" },
      { icon: "⏰", description: 'Updated "Product Launch" details', timeAgo: "1 day ago" },
      { icon: "🔔", description: 'Reminder set for "Client Dinner"', timeAgo: "1 day ago" },
      { icon: "❌", description: 'Cancelled "Training Session"', timeAgo: "2 days ago" },
      { icon: "📅", description: 'Created "Weekend Getaway"', timeAgo: "3 days ago" },
    ];
    res.json(activities);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Get statistics for dashboard (authenticated - original endpoint)
router.get("/stats-auth", auth, async (req, res) => {
  try {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Calculate previous month (handle year boundary)
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;

    // Get all events for the user
    const allEvents = await Event.findAll({
      where: { userId: req.user.id },
      order: [["startAt", "ASC"]]
    });

    // Calculate current month events
    const currentMonthEvents = allEvents.filter(event => {
      const eventDate = new Date(event.startAt);
      return eventDate.getMonth() === currentMonth && eventDate.getFullYear() === currentYear;
    });

    // Calculate previous month events
    const previousMonthEvents = allEvents.filter(event => {
      const eventDate = new Date(event.startAt);
      return eventDate.getMonth() === prevMonth && eventDate.getFullYear() === prevYear;
    });

    // Calculate upcoming and past events
    const upcomingEvents = allEvents.filter(event => new Date(event.startAt) > now);
    const pastEvents = allEvents.filter(event => new Date(event.startAt) <= now);

    // Helper function to calculate percentage change
    const calculatePercentageChange = (current, previous) => {
      if (previous === 0) {
        return current > 0 ? "+100.0%" : "0.0%";
      }
      const change = ((current - previous) / previous) * 100;
      const sign = change >= 0 ? "+" : "";
      return `${sign}${change.toFixed(1)}%`;
    };

    const stats = {
      totalEvents: allEvents.length,
      totalEventsChange: calculatePercentageChange(allEvents.length, previousMonthEvents.length),
      upcomingEvents: upcomingEvents.length,
      upcomingEventsChange: calculatePercentageChange(upcomingEvents.length, 0), // No previous month comparison for upcoming
      pastEvents: pastEvents.length,
      pastEventsChange: calculatePercentageChange(pastEvents.length, 0), // No previous month comparison for past
      thisMonth: currentMonthEvents.length,
      thisMonthChange: calculatePercentageChange(currentMonthEvents.length, previousMonthEvents.length),
    };

    res.json(stats);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});
module.exports = router;

