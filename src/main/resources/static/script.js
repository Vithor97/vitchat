const username = localStorage.getItem("username");
if (!username) window.location.href = "/";

const socket = new WebSocket("ws://localhost:8080/chat");
const messagesEl = document.getElementById("messages");
const typingEl   = document.getElementById("typing-indicator");
const usersEl    = document.getElementById("users");

const typingUsers = new Map();
let typingTimeout;

socket.addEventListener("open", () => {
  const joinMsg = { type: "JOIN", sender: username };
  socket.send(JSON.stringify(joinMsg));
});

// 2) Envia chat normal
function sendMessage() {
  const input = document.getElementById("message");
  const text = input.value.trim();
  if (!text) return;
  const msg = { type: "CHAT", sender: username, content: text };
  socket.send(JSON.stringify(msg));
  input.value = "";
}

// 3) Envia TYPING
function sendTyping() {
  socket.send(JSON.stringify({ type: "TYPING", sender: username }));
}

// 4) Listener de tecla
document.getElementById("message")
  .addEventListener("keydown", e => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendMessage();
    } else {
      sendTyping();
    }
  });

// 5) Atualiza lista de usuários online na sidebar
function updateUserList(list) {
  usersEl.innerHTML = "";
  list.forEach(name => {
    const li = document.createElement("li");
    li.textContent = name;
    usersEl.appendChild(li);
  });
}

// 6) Atualiza indicador de typing (mesma lógica de antes)
function updateTypingIndicator() {
  const names = Array.from(typingUsers.keys());
  if (names.length === 0) {
    typingEl.style.display = "none";
  } else {
    typingEl.style.display = "block";
    if (names.length === 1) {
      typingEl.textContent = `${names[0]} está digitando...`;
    } else if (names.length === 2) {
      typingEl.textContent = `${names[0]} e ${names[1]} estão digitando...`;
    } else {
      typingEl.textContent = `Várias pessoas estão digitando...`;
    }
  }
}

socket.onmessage = ({ data }) => {
  const node = JSON.parse(data);

  if (node.type === "USER_LIST") {
    updateUserList(node.users);

  } else if (node.type === "CHAT") {
    typingUsers.delete(node.sender);
    updateTypingIndicator();

    const div = document.createElement("div");
    div.classList.add("message", node.sender === username ? "self" : "other");
    div.innerHTML = `<strong>${node.sender}</strong><br>${node.content}`;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;

  } else if (node.type === "TYPING") {
    if (node.sender === username) return;

    // gerencia timeouts por usuário
    if (typingUsers.has(node.sender)) {
      clearTimeout(typingUsers.get(node.sender));
    }
    const timeoutId = setTimeout(() => {
      typingUsers.delete(node.sender);
      updateTypingIndicator();
    }, 2000);
    typingUsers.set(node.sender, timeoutId);
    updateTypingIndicator();
  }
};

// Togglear o dropdown ao clicar no botão
const toggleBtn = document.getElementById("toggle-users");
const dropdown  = document.getElementById("user-dropdown");

toggleBtn.addEventListener("click", (e) => {
  e.stopPropagation();          // não propaga para o document
  dropdown.classList.toggle("hidden");
});

// Fecha o dropdown ao clicar fora
document.addEventListener("click", (e) => {
  if (!dropdown.contains(e.target) && e.target !== toggleBtn) {
    dropdown.classList.add("hidden");
  }
});

// updateUserList continua populando o <ul id="users">
function updateUserList(list) {
  usersEl.innerHTML = "";
  list.forEach(name => {
    const li = document.createElement("li");
    li.textContent = name;
    usersEl.appendChild(li);
  });
}
