const username = localStorage.getItem("username");
if (!username) {
  window.location.href = "/";
}

const socket = new WebSocket("ws://localhost:8080/chat");

// Ao receber mensagem, exibe o balão correto
socket.onmessage = ({ data }) => {
  const [user, ...rest] = data.split(": ");
  const text = rest.join(": ");
  const div = document.createElement("div");
  div.classList.add("message", user === username ? "self" : "other");
  div.innerHTML = `<strong>${user}</strong><br>${text}`;
  const container = document.getElementById("messages");
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
};

// Função que envia mensagem
function sendMessage() {
  const input = document.getElementById("message");
  const text = input.value.trim();
  if (text) {
    socket.send(`${username}: ${text}`);
    input.value = "";
  }
}

// Aqui: adiciona listener para tecla Enter
const inputField = document.getElementById("message");
inputField.addEventListener("keydown", function(event) {
  console.log("Enter pressed");
  if (event.key === "Enter") {

    event.preventDefault(); // evita quebra de linha
    sendMessage();
  }
});

const inputFieldUsername = document.getElementById("username");
inputFieldUsername.addEventListener("keydown", function(event) {
  console.log("Enter pressed");
  if (event.key === "Enter") {
    event.preventDefault(); // evita quebra de linha
    const username = inputFieldUsername.value.trim();
    if (username) {
      localStorage.setItem("username", username);
      window.location.href = "/chat.html";
    }
  }
});
