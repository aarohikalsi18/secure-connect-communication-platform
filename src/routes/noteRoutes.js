const express = require("express");
const { ObjectId } = require("mongodb");
const { authenticateToken } = require("../middleware/auth");
const { getDb } = require("../db");

const router = express.Router();
router.use(authenticateToken);

function validId(id) {
  return ObjectId.isValid(id);
}

// CREATE
router.post("/", async (req, res, next) => {
  try {
    const { title, content } = req.body;
    if (!title || !content) return res.status(400).json({ message: "title and content are required" });

    const note = {
      title: String(title).trim(),
      content: String(content),
      ownerId: req.user.userId,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    const result = await getDb(req).collection("notes").insertOne(note);
    res.status(201).json({ message: "Note created", note: { ...note, _id: result.insertedId } });
  } catch (error) { next(error); }
});

// READ all notes belonging to the logged-in user
router.get("/", async (req, res, next) => {
  try {
    const notes = await getDb(req).collection("notes")
      .find({ ownerId: req.user.userId }).sort({ createdAt: -1 }).toArray();
    res.json({ count: notes.length, notes });
  } catch (error) { next(error); }
});

// READ one owned note
router.get("/:id", async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid note id" });
    const note = await getDb(req).collection("notes").findOne({
      _id: new ObjectId(req.params.id), ownerId: req.user.userId
    });
    if (!note) return res.status(404).json({ message: "Note not found" });
    res.json({ note });
  } catch (error) { next(error); }
});

// UPDATE an owned note
router.put("/:id", async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid note id" });
    const { title, content } = req.body;
    if (!title || !content) return res.status(400).json({ message: "title and content are required" });

    const result = await getDb(req).collection("notes").findOneAndUpdate(
      { _id: new ObjectId(req.params.id), ownerId: req.user.userId },
      { $set: { title: String(title).trim(), content: String(content), updatedAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!result) return res.status(404).json({ message: "Note not found" });
    res.json({ message: "Note updated", note: result });
  } catch (error) { next(error); }
});

// DELETE an owned note
router.delete("/:id", async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid note id" });
    const result = await getDb(req).collection("notes").deleteOne({
      _id: new ObjectId(req.params.id), ownerId: req.user.userId
    });
    if (!result.deletedCount) return res.status(404).json({ message: "Note not found" });
    res.json({ message: "Note deleted successfully" });
  } catch (error) { next(error); }
});

module.exports = router;
