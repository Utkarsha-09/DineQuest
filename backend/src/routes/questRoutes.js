const express = require("express");

const router = express.Router();

const {
  createQuest,
  getQuests,
  getQuestById,
} = require("../controllers/questController");

router.post("/", createQuest);

router.get("/", getQuests);

router.get("/:id", getQuestById);

module.exports = router;