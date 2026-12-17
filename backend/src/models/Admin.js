import { getPool } from "../config/db.js";

const Admin = {
  async findByUsername(username) {
    const [rows] = await getPool().query(
      "SELECT id, username, password, created_at AS createdAt, updated_at AS updatedAt FROM admins WHERE username = ? LIMIT 1",
      [username.trim()]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const [rows] = await getPool().query(
      "SELECT id, username, created_at AS createdAt, updated_at AS updatedAt FROM admins WHERE id = ? LIMIT 1",
      [id]
    );
    return rows[0] || null;
  },

  async create({ username, password }) {
    const [result] = await getPool().query(
      "INSERT INTO admins (username, password) VALUES (?, ?)",
      [username.trim(), password]
    );
    return {
      id: result.insertId,
      username: username.trim(),
    };
  },
};

export default Admin;
