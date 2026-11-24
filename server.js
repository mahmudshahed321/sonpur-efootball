const express = require('express');
const { Pool } = require('pg');
const multer = require('multer');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname));
// PostgreSQL / Supabase কানেকশন
const pool = new Pool({
  host: 'aws-0-ap-southeast-2.pooler.supabase.com',
  user: 'postgres.shgvtdpevqcwfpptfrni',
  password: 'iamSHAmai12345',
  database: 'postgres',
  port: 5432,
  ssl: { rejectUnauthorized: false }
});

// ডেটাবেজ কানেকশন চেক
pool.connect()
  .then(() => console.log("PostgreSQL / Supabase Connected Successfully!"))
  .catch(err => console.error("Database Connection Error:", err));

// টেবিল অটো তৈরি (যদি না থাকে)
pool.query(`
  CREATE TABLE IF NOT EXISTS tournament_results (
    id SERIAL PRIMARY KEY,
    player_name VARCHAR(255),
    game_id VARCHAR(255),
    opponent_name VARCHAR(255),
    mobile_number VARCHAR(50),
    screenshot VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).catch(err => console.error("Table creation error:", err));

// ছবি আপলোডের জন্য Multer কনফিগারেশন
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

app.use('/uploads', express.static('uploads'));

// ফর্ম সাবমিট করার API Route
app.post('/api/submit-result', upload.single('screenshot'), async (req, res) => {
  try {
    const { playerName, gameId, opponentName, mobileNumber } = req.body;
    const screenshot = req.file ? req.file.filename : '';

    const query = `
      INSERT INTO tournament_results (player_name, game_id, opponent_name, mobile_number, screenshot)
      VALUES ($1, $2, $3, $4, $5) RETURNING *;
    `;
    const values = [playerName, gameId, opponentName, mobileNumber, screenshot];

    const result = await pool.query(query, values);
    res.status(200).json({ success: true, message: "Result Submitted Successfully!", data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ম্যাচ শিডিউল ফেচ করার API
app.get('/api/schedule', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM match_schedule ORDER BY id ASC');
    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// পয়েন্ট টেবিল ফেচ করার API (পয়েন্ট ও গোল ডিফারেন্স অনুযায়ী সাজানো)
app.get('/api/standings', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM points_table ORDER BY points DESC, goal_diff DESC, won DESC, id ASC'
    );
    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
// ম্যাচ রেজাল্ট সাবমিট করলে points_table ও match_schedule অটো-আপডেট করার API
app.post('/api/update-match-result', async (req, res) => {
  const client = await pool.connect();

  try {
    const { matchId, p1Goals, p2Goals } = req.body;
    const g1 = Number(p1Goals);
    const g2 = Number(p2Goals);

    if (!matchId || Number.isNaN(g1) || Number.isNaN(g2) || g1 < 0 || g2 < 0) {
      client.release();
      return res.status(400).json({
        success: false,
        error: 'সঠিক Match ID এবং বৈধ গোল সংখ্যা দিন।'
      });
    }

    await client.query('BEGIN');

    // ১. ম্যাচ তথ্য আনা
    const matchRes = await client.query(
      'SELECT * FROM match_schedule WHERE id = $1',
      [matchId]
    );

    if (matchRes.rows.length === 0) {
      await client.query('ROLLBACK');
      client.release();
      return res.status(404).json({ success: false, error: 'ম্যাচটি খুঁজে পাওয়া যায়নি।' });
    }

    const match = matchRes.rows[0];
    const p1Name = match.player_one;
    const p2Name = match.player_two;

    // ২. পয়েন্ট, জয়/ড্র/হার এবং গোল ডিফারেন্স হিসাব
    let p1Win = 0, p1Draw = 0, p1Loss = 0, p1Pts = 0;
    let p2Win = 0, p2Draw = 0, p2Loss = 0, p2Pts = 0;

    if (g1 > g2) {
      p1Win = 1; p1Pts = 3;
      p2Loss = 1; p2Pts = 0;
    } else if (g2 > g1) {
      p2Win = 1; p2Pts = 3;
      p1Loss = 1; p1Pts = 0;
    } else {
      p1Draw = 1; p1Pts = 1;
      p2Draw = 1; p2Pts = 1;
    }

    const p1Gd = g1 - g2;
    const p2Gd = g2 - g1;

    // ৩. Player 1 এর পয়েন্ট টেবিল আপডেট
    await client.query(
      `UPDATE points_table
       SET played = played + 1,
           won = won + $1,
           drawn = drawn + $2,
           lost = lost + $3,
           goal_diff = goal_diff + $4,
           points = points + $5
       WHERE player_name = $6`,
      [p1Win, p1Draw, p1Loss, p1Gd, p1Pts, p1Name]
    );

    // ৪. Player 2 এর পয়েন্ট টেবিল আপডেট
    await client.query(
      `UPDATE points_table
       SET played = played + 1,
           won = won + $1,
           drawn = drawn + $2,
           lost = lost + $3,
           goal_diff = goal_diff + $4,
           points = points + $5
       WHERE player_name = $6`,
      [p2Win, p2Draw, p2Loss, p2Gd, p2Pts, p2Name]
    );

    // ৫. ম্যাচের গোল ও স্ট্যাটাস আপডেট
    await client.query(
      `UPDATE match_schedule
       SET player_one_goals = $1,
           player_two_goals = $2,
           status = 'Completed'
       WHERE id = $3`,
      [g1, g2, matchId]
    );

    await client.query('COMMIT');
    client.release();

    res.status(200).json({
      success: true,
      message: 'ম্যাচ রেজাল্ট সেভ হয়েছে এবং পয়েন্ট টেবিল অটো-আপডেট হয়েছে!'
    });
  } catch (error) {
    await client.query('ROLLBACK');
    client.release();
    res.status(500).json({ success: false, error: error.message });
  }
});
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});




// প্লেয়ার রেজিস্ট্রেশনের জন্য টেবিল অটো তৈরি (যদি না থাকে)
pool.query(`
  CREATE TABLE IF NOT EXISTS registered_players (
    id SERIAL PRIMARY KEY,
    player_name VARCHAR(255),
    game_ID VARCHAR(255),
    highest_division VARCHAR(255),
    facebook_profile VARCHAR(255),
    mobile_number VARCHAR(50),
    photo VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).catch(err => console.error("Player table creation error:", err));


// প্লেয়ার রেজিস্ট্রেশন API Route
app.post('/api/register-player', upload.single('photo'), async (req, res) => {
  try {
    const { playerName, gameId, highestDivision, facebookProfile, mobileNumber } = req.body;
    const photo = req.file ? req.file.filename : '';

    const query = `
      INSERT INTO registered_players (player_name, game_name, highest_division, facebook_profile, mobile_number, photo)
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING *;
    `;
    const values = [playerName, gameId, highestDivision, facebookProfile, mobileNumber, photo];

    const result = await pool.query(query, values);
    res.status(200).json({ success: true, message: "Player Registered Successfully!", data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ডাটাবেজ থেকে সব রেজিস্টার্ড প্লেয়ারের তথ্য আনার API Route
app.get('/api/players', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM registered_players ORDER BY id DESC');
    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// অ্যাডমিন পিন (চাইলে এটি বদলে আপনার পছন্দমতো পিন দিতে পারেন)
const ADMIN_PIN = process.env.ADMIN_PIN || "12887569";

// পিন যাচাই করার মিডলওয়্যার
function verifyAdmin(req, res, next) {
  const pin = req.headers["x-admin-pin"];
  if (pin !== ADMIN_PIN) {
    return res.status(401).json({ success: false, error: "ভুল অ্যাডমিন পিন!" });
  }
  next();
}

// ১. সব সাবমিট হওয়া রেজাল্ট ও স্ক্রিনশট দেখা (Admin)
app.get("/api/admin/submissions", verifyAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM tournament_results ORDER BY id DESC"
    );
    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ২. ভুয়া বা ডুপ্লিকেট রেজাল্ট সাবমিশন ডিলিট করা (Admin)
app.delete("/api/admin/submissions/:id", verifyAdmin, async (req, res) => {
  try {
    await pool.query("DELETE FROM tournament_results WHERE id = $1", [req.params.id]);
    res.status(200).json({ success: true, message: "এন্ট্রিটি মুছে ফেলা হয়েছে।" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ৩. ভুয়া বা ডুপ্লিকেট রেজিস্টার্ড প্লেয়ার ডিলিট করা (Admin)
app.delete("/api/admin/players/:id", verifyAdmin, async (req, res) => {
  try {
    await pool.query("DELETE FROM registered_players WHERE id = $1", [req.params.id]);
    res.status(200).json({ success: true, message: "প্লেয়ার তালিকা থেকে বাদ দেওয়া হয়েছে।" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});