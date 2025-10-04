let connection;
let selectedUserId = null;

async function startConnection() {
  connection = new signalR.HubConnectionBuilder()
    .withUrl(
      `https://localhost:7062/chathub?username=${username}&userId=${userId}&isAdmin=${isAdmin}`
    )
    .withAutomaticReconnect()
    .build();

  connection.on("ReceiveMessage", handleReceiveMessage);
  connection.on("ActiveUsersUpdated", handleActiveUsersUpdated);

  try {
    await connection.start();
    console.log("✅ SignalR connected.");
  } catch (err) {
    console.error("❌ SignalR failed to connect:", err);
    setTimeout(startConnection, 5000);
  }
}

function handleReceiveMessage(msg) {
  const box = document.getElementById("chatBox");
  const item = document.createElement("div");
  item.className = "message";
  item.innerHTML = `<strong>${msg.FromUsername || "System"}:</strong> ${
    msg.Text || ""
  }`;

  if (msg.AttachmentPath) {
    const link = document.createElement("a");
    link.href = msg.AttachmentPath;
    link.target = "_blank";
    link.textContent = "Download Attachment";
    item.appendChild(link);
  }

  box.appendChild(item);
  box.scrollTop = box.scrollHeight;
}

function handleActiveUsersUpdated(users) {
  if (!isAdmin) return;
  const list = document.getElementById("activeUsers");
  list.innerHTML = "<h4>Active Users</h4>";
  users.forEach((user) => {
    const btn = document.createElement("button");
    btn.innerText = user.Username;
    btn.onclick = () => {
      selectedUserId = user.Id;
      console.log("Selected user:", selectedUserId);
    };
    list.appendChild(btn);
  });
}

async function sendMessage() {
  if (
    !connection ||
    connection.state !== signalR.HubConnectionState.Connected
  ) {
    alert("⚠️ Connection not ready. Please wait...");
    return;
  }

  const input = document.getElementById("messageInput");
  const fileInput = document.getElementById("fileInput");

  const text = input.value.trim();
  const file = fileInput.files[0];

  if (!text && !file && !recordedBlob) return;

  let messageType = "text";
  let attachmentPath = null;

  if (file || recordedBlob) {
    const formData = new FormData();
    if (recordedBlob) {
      formData.append("File", recordedBlob, "voice.webm");
      messageType = "voice";
    } else {
      formData.append("File", file);
      messageType = file.type.startsWith("image/") ? "image" : "file";
    }

    const res = await fetch("https://localhost:7062/api/upload/file", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    attachmentPath = data.path;
  }

  const toUserId = isAdmin ? selectedUserId : 1;
  if (!toUserId) return alert("Select a user to send message to.");

  await connection.invoke(
    "SendMessage",
    userId,
    toUserId,
    text,
    messageType,
    attachmentPath,
    null
  );

  input.value = "";
  fileInput.value = "";
  recordedBlob = null;
}

document.addEventListener("DOMContentLoaded", () => {
  startConnection();
});
