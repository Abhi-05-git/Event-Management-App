const express = require("express");
const { Op } = require("sequelize");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const router = express.Router();

// Example route to get recent activities (registrations and events)
router.get("/", async (req, res) => {
  try {
    // Fetch recent events (last 10)
    const recentEvents = await Event.findAll({
      order: [["createdAt", "DESC"]],
      limit: 10,
    });

    // Fetch recent registrations (last 10)
    const recentRegistrations = await Registration.findAll({
      order: [["createdAt", "DESC"]],
      limit: 10,
    });

    // Combine and sort by createdAt descending
    const activities = [
      ...recentEvents.map((e) => ({ type: "event", data: e })),
      ...recentRegistrations.map((r) => ({ type: "registration", data: r })),
    ].sort((a, b) => b.data.createdAt - a.data.createdAt);

    res.json(activities);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
