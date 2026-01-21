import { query } from "../config/db.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { signToken } from "../utils/jwt.js";

export const register = async (req, res) => {
  const { email, password, name } = req.body;

  const hashed = await hashPassword(password);

  const result = await query(
    `INSERT INTO users (email, name, password)
     VALUES ($1,$2,$3) RETURNING id,email,name`,
    [email, name, hashed]
  );

  res.status(201).json(result.rows[0]);
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  const result = await query(
    "SELECT * FROM users WHERE email=$1",
    [email]
  );

  const user = result.rows[0];
  if (!user || !(await comparePassword(password, user.password)))
    return res.status(401).json({ error: "Invalid credentials" });

  const accessToken = signToken(
    { id: user.id },
    process.env.JWT_SECRET,
    process.env.JWT_EXPIRES_IN
  );

  res.cookie("access_token", accessToken, {
    httpOnly: true,
    secure: false,
  });

  res.json({ id: user.id, email: user.email });
};
