// Troque pela URL pública da API (Render) quando publicar.
const API_URL = window.VELORA_API_URL || "http://localhost:3333";
fetch(`${API_URL}/health`).then(r=>r.json()).then(d=>{
  document.getElementById("api-status").textContent = d.ok ? "API VELORA online." : "API indisponível no momento.";
}).catch(()=>{ document.getElementById("api-status").textContent = "Front-end no ar. API ainda não publicada."; });
