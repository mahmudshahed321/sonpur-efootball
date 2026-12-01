const express = require('express');
const { Pool } = require('pg');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname));

// uploads ফোল্ডার না থাকলে তৈরি করে নেওয়া
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// ছবি আপলোডের জন্য Multer কনফিগারেশন
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

app.use('/uploads', express.static(uploadDir));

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

// রেজাল্ট সাবমিশন টেবিল অটো তৈরি (যদি না থাকে)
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
`).catch(err => console.error("Results table creation error:", err));

// প্লেয়ার রেজিস্ট্রেশন টেবিল অটো তৈরি (যদি না থাকে)
pool.query(`
  CREATE TABLE IF NOT EXISTS registered_players (
    id SERIAL PRIMARY KEY,
    player_name VARCHAR(255),
    game_id VARCHAR(255),
    highest_division VARCHAR(255),
    facebook_profile VARCHAR(255),
    mobile_number VARCHAR(50),
    photo VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).catch(err => console.error("Player table creation error:", err));

// Hall of Fame টেবিল অটো তৈরি (যদি না থাকে)
pool.query(`
  CREATE TABLE IF NOT EXISTS hall_of_fame (
    id SERIAL PRIMARY KEY,
    tournament_name VARCHAR(255) NOT NULL,
    season_year VARCHAR(50),
    champion_name VARCHAR(255) NOT NULL,
    champion_photo VARCHAR(255),
    runner_up_name VARCHAR(255) NOT NULL,
    runner_up_photo VARCHAR(255),
    final_score VARCHAR(50),
    highlight_note VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).catch(err => console.error("Hall of Fame table creation error:", err));

// অ্যাডমিন পিন কনফিগারেশন
const ADMIN_PIN = process.env.ADMIN_PIN || "12887569";

function verifyAdmin(req, res, next) {
  const pin = req.headers["x-admin-pin"];
  if (pin !== ADMIN_PIN) {
    return res.status(401).json({ success: false, error: "ভুল অ্যাডমিন পিন!" });
  }
  next();
}

// সব Hall of Fame রেকর্ড দেখা (Public)
app.get("/api/hall-of-fame", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM hall_of_fame ORDER BY id DESC");
    res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// নতুন Hall of Fame এন্ট্রি যুক্ত করা (Admin - ছবি আপলোডসহ)
app.post(
  "/api/admin/hall-of-fame",
  verifyAdmin,
  upload.fields([
    { name: "championPhoto", maxCount: 1 },
    { name: "runnerUpPhoto", maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      const {
        tournament_name,
        season_year,
        champion_name,
        runner_up_name,
        final_score,
        highlight_note
      } = req.body;

      if (!tournament_name || !champion_name || !runner_up_name) {
        return res.status(400).json({
          success: false,
          error: "টুর্নামেন্টের নাম, চ্যাম্পিয়ন এবং রানার্স-আপের নাম আবশ্যক।"
        });
      }

      const championPhoto = req.files?.championPhoto?.[0]?.filename || "";
      const runnerUpPhoto = req.files?.runnerUpPhoto?.[0]?.filename || "";

      const result = await pool.query(
        `INSERT INTO hall_of_fame
          (tournament_name, season_year, champion_name, champion_photo, runner_up_name, runner_up_photo, final_score, highlight_note)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          tournament_name.trim(),
          (season_year || "2026").trim(),
          champion_name.trim(),
          championPhoto,
          runner_up_name.trim(),
          runnerUpPhoto,
          (final_score || "").trim(),
          (highlight_note || "").trim()
        ]
      );

      res.status(201).json({
        success: true,
        message: "Hall of Fame-এ রেকর্ড যুক্ত হয়েছে!",
        data: result.rows[0]
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

// Hall of Fame এন্ট্রি ডিলিট করা (Admin)
app.delete("/api/admin/hall-of-fame/:id", verifyAdmin, async (req, res) => {
  try {
    await pool.query("DELETE FROM hall_of_fame WHERE id = $1", [req.params.id]);
    res.status(200).json({ success: true, message: "Hall of Fame রেকর্ড মুছে ফেলা হয়েছে।" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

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

// প্লেয়ার রেজিস্ট্রেশন API Route
app.post('/api/register-player', upload.single('photo'), async (req, res) => {
  try {
    const playerName = req.body.playerName;
    const gameId = req.body.gameId || req.body.gameID;
    const highestDivision = req.body.highestDivision;
    const facebookProfile = req.body.facebookProfile;
    const mobileNumber = req.body.mobileNumber;
    const photo = req.file ? req.file.filename : '';

    const query = `
      INSERT INTO registered_players (player_name, game_id, highest_division, facebook_profile, mobile_number, photo)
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

// ২. অ্যাডমিন প্যানেল থেকে নতুন ম্যাচ শিডিউল তৈরি করা
app.post("/api/admin/schedule", verifyAdmin, async (req, res) => {
  try {
    const { match_code, round_name, player_one, player_two, match_time, status } = req.body;

    if (!match_code || !player_one || !player_two) {
      return res.status(400).json({
        success: false,
        error: "Match Code, Player 1 এবং Player 2 আবশ্যক।"
      });
    }

    const result = await pool.query(
      `INSERT INTO match_schedule
        (match_code, round_name, player_one, player_two, match_time, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        match_code.trim(),
        (round_name || "Group Stage").trim(),
        player_one.trim(),
        player_two.trim(),
        (match_time || "9:40 PM - 10:00 PM").trim(),
        (status || "Scheduled").trim()
      ]
    );

    res.status(201).json({
      success: true,
      message: "নতুন ম্যাচ শিডিউল যুক্ত হয়েছে!",
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ৩. বিদ্যমান ম্যাচ শিডিউল এডিট / আপডেট করা
app.put("/api/admin/schedule/:id", verifyAdmin, async (req, res) => {
  try {
    const { match_code, round_name, player_one, player_two, match_time, status } = req.body;

    const result = await pool.query(
      `UPDATE match_schedule
       SET match_code = $1,
           round_name = $2,
           player_one = $3,
           player_two = $4,
           match_time = $5,
           status = $6
       WHERE id = $7
       RETURNING *`,
      [
        match_code.trim(),
        (round_name || "Group Stage").trim(),
        player_one.trim(),
        player_two.trim(),
        (match_time || "9:40 PM - 10:00 PM").trim(),
        (status || "Scheduled").trim(),
        req.params.id
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, error: "ম্যাচটি খুঁজে পাওয়া যায়নি।" });
    }

    res.status(200).json({
      success: true,
      message: "ম্যাচ শিডিউল আপডেট হয়েছে!",
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ৪. ম্যাচ শিডিউল ডিলিট করা
app.delete("/api/admin/schedule/:id", verifyAdmin, async (req, res) => {
  try {
    await pool.query("DELETE FROM match_schedule WHERE id = $1", [req.params.id]);
    res.status(200).json({ success: true, message: "ম্যাচ শিডিউল মুছে ফেলা হয়েছে।" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ৫. ভুয়া বা ডুপ্লিকেট রেজাল্ট সাবমিশন ডিলিট করা (Admin)
app.delete("/api/admin/submissions/:id", verifyAdmin, async (req, res) => {
  try {
    await pool.query("DELETE FROM tournament_results WHERE id = $1", [req.params.id]);
    res.status(200).json({ success: true, message: "এন্ট্রিটি মুছে ফেলা হয়েছে।" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ৬. ভুয়া বা ডুপ্লিকেট রেজিস্টার্ড প্লেয়ার ডিলিট করা (Admin)
app.delete("/api/admin/players/:id", verifyAdmin, async (req, res) => {
  try {
    await pool.query("DELETE FROM registered_players WHERE id = $1", [req.params.id]);
    res.status(200).json({ success: true, message: "প্লেয়ার তালিকা থেকে বাদ দেওয়া হয়েছে।" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});