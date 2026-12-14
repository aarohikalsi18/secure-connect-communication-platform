let token = localStorage.getItem("sc_token");
let mode = "login";
let socket = null;

const $ = (id) => document.getElementById(id);
function message(id, text) { $(id).textContent = text; }
function setMode(next) {
  mode = next;
  $("usernameLabel").classList.toggle("hidden", mode !== "signup");
  $("authSubmit").textContent = mode === "login" ? "Login" : "Create account";
  $("showLogin").classList.toggle("active", mode === "login");
  $("showSignup").classList.toggle("active", mode === "signup");
  message("authMessage", "");
}
$("showLogin").onclick = () => setMode("login");
$("showSignup").onclick = () => setMode("signup");

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
}

$("authForm").onsubmit = async (event) => {
  event.preventDefault();
  try {
    const body = { email: $("email").value, password: $("password").value };
    if (mode === "signup") body.username = $("username").value;
    const result = await api(`/api/auth/${mode === "login" ? "login" : "signup"}`, {
      method: "POST", body: JSON.stringify(body)
    });
    if (mode === "signup") {
      message("authMessage", "Account created. Please log in.");
      setMode("login");
    } else {
      token = result.token;
      localStorage.setItem("sc_token", token);
      showWorkspace(result.user.username);
    }
  } catch (error) { message("authMessage", error.message); }
};

function showWorkspace(username) {
  $("authPanel").classList.add("hidden");
  $("appPanel").classList.remove("hidden");
  $("hello").textContent = `Hello, ${username}`;
  loadNotes();
  connectChat();
}
function logout() {
  if (socket) socket.disconnect();
  socket = null; token = null; localStorage.removeItem("sc_token");
  $("appPanel").classList.add("hidden"); $("authPanel").classList.remove("hidden");
}
$("logout").onclick = logout;

async function loadNotes() {
  try {
    const { notes } = await api("/api/notes");
    $("notesList").replaceChildren();
    notes.forEach((note) => {
      const card = document.createElement("article"); card.className = "note";
      const title = document.createElement("strong"); title.textContent = note.title;
      const content = document.createElement("p"); content.textContent = note.content;
      const remove = document.createElement("button"); remove.className = "secondary"; remove.textContent = "Delete";
      remove.onclick = async () => {
        try { await api(`/api/notes/${note._id}`, { method: "DELETE" }); loadNotes(); }
        catch (error) { alert(error.message); }
      };
      card.append(title, content, remove); $("notesList").append(card);
    });
  } catch (error) { message("authMessage", error.message); }
}
$("noteForm").onsubmit = async (event) => {
  event.preventDefault();
  try {
    await api("/api/notes", { method: "POST", body: JSON.stringify({
      title: $("noteTitle").value, content: $("noteContent").value
    }) });
    $("noteForm").reset(); loadNotes();
  } catch (error) { alert(error.message); }
};

function connectChat() {
  socket = io({ auth: { token } });
  socket.on("connect", () => message("chatStatus", "Connected securely"));
  socket.on("connect_error", (error) => message("chatStatus", error.message));
  socket.on("system_message", addChatLine);
  socket.on("chat_message", (data) => addChatLine(`${data.username}: ${data.message}`));
}
function addChatLine(text) {
  const line = document.createElement("div"); line.className = "chatline"; line.textContent = text;
  $("chatLog").append(line); $("chatLog").scrollTop = $("chatLog").scrollHeight;
}
$("joinRoom").onclick = () => {
  if (socket && socket.connected) socket.emit("join_room", $("room").value);
};
$("chatForm").onsubmit = (event) => {
  event.preventDefault();
  if (!socket || !socket.connected) return message("chatStatus", "Connect before sending messages");
  socket.emit("chat_message", { room: $("room").value, message: $("chatInput").value });
  $("chatInput").value = "";
};

async function restoreSession() {
  if (!token) return;
  try {
    const result = await api("/api/auth/me");
    showWorkspace(result.user.username);
  } catch (_error) { logout(); }
}
restoreSession();
