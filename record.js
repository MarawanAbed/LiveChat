let mediaRecorder;
let recordedChunks = [];
let recordedBlob = null;

function startRecording() {
  navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = (e) => recordedChunks.push(e.data);
    mediaRecorder.onstop = () => {
      recordedBlob = new Blob(recordedChunks, { type: "audio/webm" });
      const duration = recordedBlob.size / 1000;
      if (duration > 60000) alert("Voice message too long");
    };
    mediaRecorder.start();
    setTimeout(() => mediaRecorder.stop(), 30000);
  });
}
