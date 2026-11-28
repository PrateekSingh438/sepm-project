const db = require('../../config/db'),
  { getPagination } = require('../../utils/pagination');

async function create(user, input) {
  const { rows } = await db.query(
    'INSERT INTO notices(title,content,posted_by) VALUES($1,$2,$3) RETURNING *',
    [input.title, input.content, user]
  );
  return rows[0];
}

async function list(query) {
  const { page, limit, offset } = getPagination(query);
  const { rows } = await db.query(
    'SELECT n.*,u.name AS posted_by_name FROM notices n JOIN users u ON u.id=n.posted_by ORDER BY n.created_at DESC LIMIT $1 OFFSET $2',
    [limit, offset]
  );
  return { items: rows, page, limit };
}

module.exports = { create, list };
