# nginx

HTTPS reverse proxy for the web app (port 3001 on the host). HTTP redirects to HTTPS.

nginx reads `certs/fullchain.pem` and `certs/privkey.pem` (git-ignored).

## Local development: self-signed certificate

```powershell
docker run --rm -v "${PWD}/infra/nginx/certs:/certs" nginx:1.27 openssl req -x509 -newkey rsa:2048 -nodes -days 365 -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" -keyout /certs/privkey.pem -out /certs/fullchain.pem
docker compose up -d nginx
```

Open https://localhost and accept the browser warning.

## Production

Put the real certificate chain and key (e.g. from Let's Encrypt) in `certs/` under the same
names, then `docker compose restart nginx`. Reload nginx after each renewal.
