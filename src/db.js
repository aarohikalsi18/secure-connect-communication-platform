// Database access is provided through Express app.locals.db.
function getDb(req) {
  const db = req.app.locals.db;
  if (!db) throw new Error("Database is not connected");
  return db;
}

module.exports = { getDb };
