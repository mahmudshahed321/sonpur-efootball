document.addEventListener("DOMContentLoaded", function () {
  // ১. মোবাইল মেনু টগল
  const menuToggle = document.getElementById("menu-toggle");
  const navMenu = document.getElementById("nav-menu");

  if (menuToggle && navMenu) {
    menuToggle.addEventListener("click", () => {
      navMenu.classList.toggle("active");
    });
  }

  // ২. পপ-আপ মডাল কন্ট্রোল (Tournament Result)
  const modal = document.getElementById("resultModal");
  const closeModal = document.getElementById("closeModal");
  const resultNavBtn = document.getElementById("resultNavBtn");
  const heroResultBtn = document.getElementById("heroResultBtn");
  const cardResultBtn = document.getElementById("cardResultBtn");

  const openModal = (e) => {
    e.preventDefault();
    if (modal) modal.style.display = "flex";
  };

  if (resultNavBtn) resultNavBtn.addEventListener("click", openModal);
  if (heroResultBtn) heroResultBtn.addEventListener("click", openModal);
  if (cardResultBtn) cardResultBtn.addEventListener("click", openModal);

  if (closeModal && modal) {
    closeModal.addEventListener("click", () => {
      modal.style.display = "none";
    });
  }

  window.addEventListener("click", (e) => {
    if (e.target === modal) {
      modal.style.display = "none";
    }
  });

  // ৩. রেজিস্ট্রেশন কার্ডের ফর্ম সাবমিট লজিক (Tournament Result)
  const websiteResultForm = document.getElementById("websiteResultForm");
  if (websiteResultForm) {
    websiteResultForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const formData = new FormData(this);
      const messageDiv = document.getElementById("formResponseMessage");
      if (messageDiv) {
        messageDiv.style.color = "blue";
        messageDiv.textContent = "Submitting result, please wait...";
      }

      try {
        const response = await fetch("/api/submit-result", {
          method: "POST",
          body: formData
        });
        const result = await response.json();

        if (result.success) {
          if (messageDiv) {
            messageDiv.style.color = "green";
            messageDiv.textContent = "Result Submitted Successfully to Database!";
          }
          this.reset();
        } else {
          if (messageDiv) {
            messageDiv.style.color = "red";
            messageDiv.textContent = "Error: " + result.error;
          }
        }
      } catch (error) {
        if (messageDiv) {
          messageDiv.style.color = "red";
          messageDiv.textContent = "Error: " + error.message;
        }
      }
    });
  }

  // ৪. পপ-আপ মডালের ফর্ম সাবমিট লজিক (Tournament Result)
  const modalResultForm = document.getElementById("modalResultForm");
  if (modalResultForm) {
    modalResultForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const formData = new FormData(this);
      const messageDiv = document.getElementById("modalResponseMessage");
      if (messageDiv) {
        messageDiv.style.color = "blue";
        messageDiv.textContent = "Submitting result, please wait...";
      }

      try {
        const response = await fetch("/submit-result", {
          method: "POST",
          body: formData
        });
        const result = await response.json();

        if (result.success) {
          if (messageDiv) {
            messageDiv.style.color = "green";
            messageDiv.textContent = "Result Submitted Successfully to Database!";
          }
          this.reset();
        } else {
          if (messageDiv) {
            messageDiv.style.color = "red";
            messageDiv.textContent = "Error: " + result.error;
          }
        }
      } catch (error) {
        if (messageDiv) {
          messageDiv.style.color = "red";
          messageDiv.textContent = "Error: " + error.message;
        }
      }
    });
  }

  // ৫. প্লেয়ার রেজিস্ট্রেশন ফর্ম সাবমিট লজিক (সেকশন ফর্ম)
  const playerRegistrationForm = document.getElementById("playerRegistrationForm");
  if (playerRegistrationForm) {
    playerRegistrationForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const formData = new FormData(this);
      const messageDiv = document.getElementById("playerFormResponseMessage");
      if (messageDiv) {
        messageDiv.style.color = "blue";
        messageDiv.textContent = "Registering player, please wait...";
      }

      try {
        const response = await fetch("/api/register-player", {
          method: "POST",
          body: formData
        });
        const result = await response.json();

        if (result.success) {
          if (messageDiv) {
            messageDiv.style.color = "green";
            messageDiv.textContent = "Registration Successful! Added to Player List.";
          }
          this.reset();
          loadRegisteredPlayers();
        } else {
          if (messageDiv) {
            messageDiv.style.color = "red";
            messageDiv.textContent = "Error: " + result.error;
          }
        }
      } catch (error) {
        if (messageDiv) {
          messageDiv.style.color = "red";
          messageDiv.textContent = "Error: " + error.message;
        }
      }
    });
  }

  // ৬. প্লেয়ার রেজিস্ট্রেশন মডাল কন্ট্রোল
  const playerModal = document.getElementById("playerModal");
  const closePlayerModal = document.getElementById("closePlayerModal");
  const playerRegBtn = document.getElementById("playerRegBtn");

  if (playerRegBtn) {
    playerRegBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (playerModal) playerModal.style.display = "flex";
    });
  }

  if (closePlayerModal && playerModal) {
    closePlayerModal.addEventListener("click", () => {
      playerModal.style.display = "none";
    });
  }

  window.addEventListener("click", (e) => {
    if (e.target === playerModal) {
      playerModal.style.display = "none";
    }
  });

  // ৭. মডালের ভেতর থেকে প্লেয়ার রেজিস্ট্রেশন ফর্ম সাবমিট লজিক
  const modalPlayerRegistrationForm = document.getElementById("modalPlayerRegistrationForm");
  if (modalPlayerRegistrationForm) {
    modalPlayerRegistrationForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const formData = new FormData(this);
      const messageDiv = document.getElementById("modalPlayerResponseMessage");
      if (messageDiv) {
        messageDiv.style.color = "blue";
        messageDiv.textContent = "Registering player, please wait...";
      }

      try {
        const response = await fetch("/api/register-player", {
          method: "POST",
          body: formData
        });
        const result = await response.json();

        if (result.success) {
          if (messageDiv) {
            messageDiv.style.color = "green";
            messageDiv.textContent = "Registration Successful! Added to Player List.";
          }
          this.reset();
          if (playerModal) playerModal.style.display = "none";
          loadRegisteredPlayers();
        } else {
          if (messageDiv) {
            messageDiv.style.color = "red";
            messageDiv.textContent = "Error: " + result.error;
          }
        }
      } catch (error) {
        if (messageDiv) {
          messageDiv.style.color = "red";
          messageDiv.textContent = "Error: " + error.message;
        }
      }
    });
  }

  // ওয়েবসাইট লোড হওয়ার সাথেই প্লেয়ারদের তালিকা ফেচ করবে
  loadRegisteredPlayers();

  // ৯. টুর্নামেন্ট ট্যাব কন্ট্রোল (Rules, Schedule, Points Table & Bracket)
  const tabButtons = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-tab");

      tabButtons.forEach((b) => b.classList.remove("active"));
      tabPanels.forEach((panel) => panel.classList.remove("active"));

      btn.classList.add("active");
      const targetPanel = document.getElementById(targetId);
      if (targetPanel) {
        targetPanel.classList.add("active");
      }
    });
  });

  // ১০. Supabase থেকে ম্যাচ শিডিউল ও পয়েন্ট টেবিল লোড
  loadMatchSchedule();
  loadPointsTable();
});

// ১১. অটো পয়েন্ট টেবিল আপডেট ফর্ম সাবমিট লজিক
const autoResultForm = document.getElementById("autoResultForm");
if (autoResultForm) {
  autoResultForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    const msgEl = document.getElementById("autoResultMessage");
    const payload = {
      matchId: document.getElementById("matchSelect")?.value,
      p1Goals: document.getElementById("p1Goals")?.value,
      p2Goals: document.getElementById("p2Goals")?.value
    };

    if (msgEl) {
      msgEl.style.color = "#00ff99";
      msgEl.textContent = "Updating match result & points table...";
    }

    try {
      const res = await fetch("/api/update-match-result", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (data.success) {
        if (msgEl) {
          msgEl.style.color = "#00ff99";
          msgEl.textContent = data.message;
        }
        this.reset();
        loadMatchSchedule();
        loadPointsTable();
      } else if (msgEl) {
        msgEl.style.color = "#ff6b6b";
        msgEl.textContent = "Error: " + data.error;
      }
    } catch (err) {
      if (msgEl) {
        msgEl.style.color = "#ff6b6b";
        msgEl.textContent = "Error: " + err.message;
      }
    }
  });
}

// ৮. ডাটাবেজ থেকে প্লেয়ার লোড করে ওয়েবসাইটে দেখানোর ফাংশন
async function loadRegisteredPlayers() {
  try {
    const response = await fetch("/api/players");
    const result = await response.json();

    if (result.success && Array.isArray(result.data) && result.data.length > 0) {
      const playerContainer = document.querySelector(".player-container");
      if (playerContainer) {
        playerContainer.innerHTML = "";

        result.data.forEach((player) => {
          const playerCard = document.createElement("div");
          playerCard.className = "player-card";

          const photoSrc = player.photo
            ? "/uploads/" + player.photo
            : "sefc.jpeg";

          const gameUsername = player.game_name || player.game_id || "N/A";

          playerCard.innerHTML =
            '<img src="' +
            photoSrc +
            '" alt="' +
            (player.player_name || "Player") +
            '" style="width: 130px; height: 130px; border-radius: 50%; object-fit: cover; margin-bottom: 15px;">' +
            "<h3>" +
            (player.player_name || "") +
            "</h3>" +
            "<p>Game Username: " +
            gameUsername +
            "</p>" +
            "<p>Highest Division: " +
            (player.highest_division || "") +
            "</p>" +
            '<p><a href="' +
            (player.facebook_profile || "#") +
            '" target="_blank" style="color: #00ff99; text-decoration: none;">Facebook Profile</a></p>';

          playerContainer.appendChild(playerCard);
        });
      }
    }
  } catch (error) {
    console.error("Failed to load players:", error);
  }
}

// Supabase থেকে ম্যাচ শিডিউল লোড করার ফাংশন
async function loadMatchSchedule() {
  const tbody = document.getElementById("scheduleTableBody");
  const matchSelect = document.getElementById("matchSelect");
  if (!tbody) return;

  try {
    const response = await fetch("/api/schedule");
    const result = await response.json();

    if (matchSelect) {
      matchSelect.innerHTML = '<option value="">Select Match</option>';
    }

    if (result.success && Array.isArray(result.data) && result.data.length > 0) {
      tbody.innerHTML = "";

      result.data.forEach((match) => {
        const statusText = match.status || "Scheduled";
        let statusClass = "pending";
        if (statusText.toLowerCase().includes("upcoming")) {
          statusClass = "upcoming";
        } else if (
          statusText.toLowerCase().includes("done") ||
          statusText.toLowerCase().includes("completed") ||
          statusText.toLowerCase().includes("finished")
        ) {
          statusClass = "completed";
        }

        const hasScore =
          match.player_one_goals !== null &&
          match.player_one_goals !== undefined &&
          match.player_two_goals !== null &&
          match.player_two_goals !== undefined;

        const scoreLabel = hasScore
          ? ` (${match.player_one_goals} - ${match.player_two_goals})`
          : "";

        const row = document.createElement("tr");
        row.innerHTML =
          "<td><strong>" + (match.match_code || "") + "</strong></td>" +
          "<td>" + (match.round_name || "") + "</td>" +
          "<td>" +
          (match.player_one || "") +
          " vs " +
          (match.player_two || "") +
          scoreLabel +
          "</td>" +
          "<td>" + (match.match_time || "TBA") + "</td>" +
          '<td><span class="status-pill ' + statusClass + '">' + statusText + "</span></td>";

        tbody.appendChild(row);

        if (matchSelect) {
          const opt = document.createElement("option");
          opt.value = match.id;
          opt.textContent = `${match.match_code}: ${match.player_one} vs ${match.player_two} (${statusText})`;
          matchSelect.appendChild(opt);
        }
      });
    } else {
      tbody.innerHTML =
        '<tr><td colspan="5" style="text-align: center;">No matches scheduled yet.</td></tr>';
    }
  } catch (error) {
    console.error("Failed to load match schedule:", error);
    tbody.innerHTML =
      '<tr><td colspan="5" style="text-align: center; color: #ff6b6b;">Could not load schedule.</td></tr>';
  }
}

// Supabase থেকে পয়েন্ট টেবিল লোড করার ফাংশন
async function loadPointsTable() {
  const tbody = document.getElementById("standingsTableBody");
  if (!tbody) return;

  try {
    const response = await fetch("/api/standings");
    const result = await response.json();

    if (result.success && Array.isArray(result.data) && result.data.length > 0) {
      tbody.innerHTML = "";

      result.data.forEach((team, index) => {
        const gd = Number(team.goal_diff || 0);
        const gdFormatted = gd > 0 ? "+" + gd : String(gd);

        const row = document.createElement("tr");
        row.innerHTML =
          "<td>" + (index + 1) + "</td>" +
          "<td><strong>" + (team.player_name || "") + "</strong></td>" +
          "<td>" + (team.played ?? 0) + "</td>" +
          "<td>" + (team.won ?? 0) + "</td>" +
          "<td>" + (team.drawn ?? 0) + "</td>" +
          "<td>" + (team.lost ?? 0) + "</td>" +
          "<td>" + gdFormatted + "</td>" +
          "<td><strong>" + (team.points ?? 0) + "</strong></td>";

        tbody.appendChild(row);
      });
    } else {
      tbody.innerHTML =
        '<tr><td colspan="8" style="text-align: center;">Points table is not available yet.</td></tr>';
    }
  } catch (error) {
    console.error("Failed to load points table:", error);
    tbody.innerHTML =
      '<tr><td colspan="8" style="text-align: center; color: #ff6b6b;">Could not load points table.</td></tr>';
  }
}

let savedAdminPin = "";

document.getElementById("adminLoginBtn")?.addEventListener("click", async () => {
  const pinInput = document.getElementById("adminPinInput")?.value.trim();
  const authMsg = document.getElementById("adminAuthMsg");

  if (!pinInput) {
    if (authMsg) {
      authMsg.style.color = "#ff6b6b";
      authMsg.textContent = "অনুগ্রহ করে পিন লিখুন।";
    }
    return;
  }

  savedAdminPin = pinInput;
  await loadAdminData();
});

document.getElementById("refreshAdminBtn")?.addEventListener("click", () => {
  if (savedAdminPin) loadAdminData();
});

async function loadAdminData() {
  const authMsg = document.getElementById("adminAuthMsg");
  const loginBox = document.getElementById("adminLoginBox");
  const dashboard = document.getElementById("adminDashboard");

  try {
    const [subRes, playerRes] = await Promise.all([
      fetch("/api/admin/submissions", {
        headers: { "x-admin-pin": savedAdminPin }
      }),
      fetch("/api/players")
    ]);

    const subData = await subRes.json();
    const playerData = await playerRes.json();

    if (!subData.success) {
      if (authMsg) {
        authMsg.style.color = "#ff6b6b";
        authMsg.textContent = subData.error || "Invalid PIN!";
      }
      return;
    }

    if (loginBox) loginBox.style.display = "none";
    if (dashboard) dashboard.style.display = "block";

    renderAdminSubmissions(subData.data || []);
    renderAdminPlayers(playerData.data || []);
  } catch (err) {
    if (authMsg) {
      authMsg.style.color = "#ff6b6b";
      authMsg.textContent = "Server error: " + err.message;
    }
  }
}

function renderAdminSubmissions(items) {
  const tbody = document.getElementById("adminSubmissionsBody");
  if (!tbody) return;

  if (items.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">No result submissions yet.</td></tr>';
    return;
  }

  tbody.innerHTML = "";
  items.forEach((item) => {
    const imgLink = item.screenshot
      ? `<a href="/uploads/${item.screenshot}" target="_blank" style="color:#00ff99;">View Proof</a>`
      : "No Image";

    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${item.id}</td>
      <td><strong>${item.player_name || ""}</strong></td>
      <td>${item.game_id || ""}</td>
      <td>${item.opponent_name || ""}</td>
      <td>${item.mobile_number || ""}</td>
      <td>${imgLink}</td>
      <td><button type="button" onclick="deleteAdminSubmission(${item.id})" style="background:#ff4757; color:#fff; padding:6px 12px;">Delete</button></td>
    `;
    tbody.appendChild(row);
  });
}

function renderAdminPlayers(players) {
  const tbody = document.getElementById("adminPlayersBody");
  if (!tbody) return;

  if (players.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No registered players.</td></tr>';
    return;
  }

  tbody.innerHTML = "";
  players.forEach((p) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${p.id}</td>
      <td><strong>${p.player_name || ""}</strong></td>
      <td>${p.game_name || p.game_id || ""}</td>
      <td>${p.highest_division || ""}</td>
      <td>${p.mobile_number || ""}</td>
      <td><button type="button" onclick="deleteAdminPlayer(${p.id})" style="background:#ff4757; color:#fff; padding:6px 12px;">Remove</button></td>
    `;
    tbody.appendChild(row);
  });
}

async function deleteAdminSubmission(id) {
  if (!confirm("এই রেজাল্ট এন্ট্রিটি মুছে ফেলতে চান?")) return;
  await fetch(`/api/admin/submissions/${id}`, {
    method: "DELETE",
    headers: { "x-admin-pin": savedAdminPin }
  });
  loadAdminData();
}

async function deleteAdminPlayer(id) {
  if (!confirm("এই প্লেয়ারকে তালিকা থেকে মুছে ফেলতে চান?")) return;
  await fetch(`/api/admin/players/${id}`, {
    method: "DELETE",
    headers: { "x-admin-pin": savedAdminPin }
  });
  loadAdminData();
  if (typeof loadRegisteredPlayers === "function") loadRegisteredPlayers();
}

let cachedScheduleData = [];
let cachedPlayersData = [];

document.getElementById("scheduleSearchInput")?.addEventListener("input", renderScheduleRows);
document.getElementById("scheduleStatusSelect")?.addEventListener("change", renderScheduleRows);
document.getElementById("playerSearchInput")?.addEventListener("input", renderPlayerCards);

function renderScheduleRows() {
  const tbody = document.getElementById("scheduleTableBody");
  if (!tbody) return;

  const searchVal = (document.getElementById("scheduleSearchInput")?.value || "").toLowerCase().trim();
  const statusVal = document.getElementById("scheduleStatusSelect")?.value || "ALL";

  const list = cachedScheduleData.filter((m) => {
    const text = `${m.match_code || ""} ${m.round_name || ""} ${m.player_one || ""} ${m.player_two || ""}`.toLowerCase();
    const matchText = text.includes(searchVal);
    const matchStatus = statusVal === "ALL" || (m.status || "").toLowerCase() === statusVal.toLowerCase();
    return matchText && matchStatus;
  });

  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No matching matches found.</td></tr>';
    return;
  }

  tbody.innerHTML = "";
  list.forEach((match) => {
    const statusText = match.status || "Scheduled";
    let statusClass = "pending";
    if (statusText.toLowerCase().includes("upcoming")) statusClass = "upcoming";
    else if (
      statusText.toLowerCase().includes("done") ||
      statusText.toLowerCase().includes("completed") ||
      statusText.toLowerCase().includes("finished")
    ) {
      statusClass = "completed";
    }

    const hasScore =
      match.player_one_goals !== null &&
      match.player_one_goals !== undefined &&
      match.player_two_goals !== null &&
      match.player_two_goals !== undefined;

    const scoreLabel = hasScore ? ` (${match.player_one_goals} - ${match.player_two_goals})` : "";

    const row = document.createElement("tr");
    row.innerHTML =
      "<td><strong>" + (match.match_code || "") + "</strong></td>" +
      "<td>" + (match.round_name || "") + "</td>" +
      "<td>" + (match.player_one || "") + " vs " + (match.player_two || "") + scoreLabel + "</td>" +
      "<td>" + (match.match_time || "TBA") + "</td>" +
      '<td><span class="status-pill ' + statusClass + '">' + statusText + "</span></td>";
    tbody.appendChild(row);
  });
}

function renderPlayerCards() {
  if (!cachedPlayersData.length) return;
  const container = document.querySelector(".player-container");
  if (!container) return;

  const q = (document.getElementById("playerSearchInput")?.value || "").toLowerCase().trim();
  const filtered = cachedPlayersData.filter((p) => {
    const str = `${p.player_name || ""} ${p.game_name || p.game_id || ""} ${p.highest_division || ""}`.toLowerCase();
    return str.includes(q);
  });

  container.innerHTML = "";
  if (!filtered.length) {
    container.innerHTML = '<p style="text-align:center; grid-column:1/-1;">No matching players found.</p>';
    return;
  }

  filtered.forEach((player) => {
    const card = document.createElement("div");
    card.className = "player-card";
    const photoSrc = player.photo ? "/uploads/" + player.photo : "sefc.jpeg";
    const gameUsername = player.game_name || player.game_id || "N/A";

    card.innerHTML =
      '<img src="' + photoSrc + '" alt="' + (player.player_name || "Player") + '">' +
      "<h3>" + (player.player_name || "") + "</h3>" +
      "<p>Game Username: " + gameUsername + "</p>" +
      "<p>Highest Division: " + (player.highest_division || "") + "</p>" +
      '<p><a href="' + (player.facebook_profile || "#") + '" target="_blank" style="color: #00ff99; text-decoration: none;">Facebook Profile</a></p>';
    container.appendChild(card);
  });
}