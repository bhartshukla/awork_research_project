# Hosted Ollama Deployment for AWORK.RE

No server credentials were available during this phase. The following are
prepared for execution once a Linux host is provisioned.

## 1. Provisioning

- Ubuntu 22.04 LTS, minimum 4 vCPU / 8 GB RAM (CPU inference for qwen2.5:1.5b).
- Private networking between AWORK.RE backend and Ollama host preferred.

## 2. Install Ollama

```bash
curl -fsSL https://ollama.com/install.sh | sh
sudo systemctl enable --now ollama
```

## 3. Download model

```bash
ollama pull qwen2.5:1.5b
ollama list
```

## 4. Test inference

```bash
curl http://127.0.0.1:11434/api/chat -d '{
  "model":"qwen2.5:1.5b",
  "messages":[{"role":"user","content":"Reply with OK"}],
  "stream":false
}'
```

## 5. Persistent service

Ollama installs as `ollama.service`. Ensure restart on failure:

```bash
sudo systemctl edit ollama
# Add:
# [Service]
# Restart=always
# RestartSec=5
sudo systemctl daemon-reload
sudo systemctl restart ollama
```

## 6. Network security

- Do NOT expose port 11434 publicly without protection.
- Prefer private VPC networking (backend and Ollama on same private network).
- Otherwise run an authenticated reverse proxy (nginx/Caddy) with TLS in front of Ollama,
  restricting to backend IPs and applying rate limits.
- Set backend env:

```
OLLAMA_BASE_URL=https://<private-or-proxy-host>
OLLAMA_MODEL=qwen2.5:1.5b
OLLAMA_TIMEOUT=60
OLLAMA_MAX_CONCURRENCY=1
```

- Never expose these values in frontend code.

## 7. Health check from backend

```bash
curl -s "$OLLAMA_BASE_URL/api/tags"
```

Backend `AIService.status()` reports availability; AI remains optional.

## 8. Do not mark deployed

Deployment is complete only after live inference returns a real response through the backend.
No server address or credentials were invented in this repository.
