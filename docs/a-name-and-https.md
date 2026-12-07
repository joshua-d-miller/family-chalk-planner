# A name for the board, with HTTPS

Out of the box the board's address is a number like `http://192.168.1.20:3002`. That works, but giving it a
name and HTTPS (`https://chalk.yourname.com`) is worth half an hour:

- **Screens stay awake.** Browsers only let a page keep the screen on over HTTPS.
- **The camera works:** 📷 Make a sticker and wake on motion with the screen's own camera.
- **Passkeys work** (Face ID, Touch ID, a fingerprint), and passwords and codes don't cross your network
  in the clear.

You need two things on your home network: a **name** that points at the board, and a **reverse proxy** that
answers on that name with a certificate and passes everything on to the board. The board itself stays on your
home network either way. Nothing here opens it to the internet.

## 1. A reverse proxy

If you already run one (Nginx Proxy Manager, Caddy, Traefik), use it. If not, **Nginx Proxy Manager** is the
easiest: it has a web page for everything below, and runs as a Docker container or a Proxmox helper script.
Give the proxy a fixed address on your network. The name will point at it, not at the board.

## 2. A name

Pick a way:

- **A real domain** you already own, like `chalk.yourname.com` (recommended). The certificate comes from
  Let's Encrypt, so every tablet, phone and kiosk app trusts it with nothing to install.
- **A home-only name** like `chalk.home.lan`, if you don't have a domain. It needs a certificate you make
  yourself, which you then install on each screen ([step 4](#4-or-a-home-only-name-with-your-own-certificate)).

Either way, tell your home network's DNS that the name means the **proxy's** address:

- **Pi-hole:** Settings → **Local DNS Records**: the name, and the proxy's IP.
- **AdGuard Home:** Filters → **DNS rewrites** → Add: the name, and the proxy's IP.
- **Your router**, if it hands out its own DNS: look for *local DNS*, *DNS records* or *host names* in its
  settings.

With a real domain, add the name only at home. Leave it out of your domain's public DNS, so the board is never
reachable from outside. Some routers refuse a public name that answers with a home address ("DNS rebind
protection"). If the name doesn't work, add it to the router's exceptions, or let Pi-hole or AdGuard answer it.

## 3. The certificate, with a real domain

Let's Encrypt checks that you own the domain through its DNS (a *DNS challenge*), so the board never has to
be reachable from the internet. You need an API token from wherever your domain's DNS lives (Cloudflare,
Porkbun, deSEC, your registrar...), limited to editing that domain's DNS records.

**Nginx Proxy Manager:**

1. **SSL Certificates → Add SSL Certificate → Let's Encrypt.** The domain name, then **Use a DNS
   Challenge**: pick your DNS provider and paste the token.
2. **Hosts → Proxy Hosts → Add Proxy Host:**
   - The domain name. Scheme `http`, the board's IP, port `3002`.
   - Turn on **Websockets Support**.
   - On **SSL**: the certificate, with **Force SSL**.
3. Under **Advanced**, add:

   ```
   proxy_buffering off;
   proxy_read_timeout 1h;
   ```

   Without this, the wall waits to show changes until it reloads.

**Caddy** (it needs the plugin for your DNS provider: `caddy add-package github.com/caddy-dns/cloudflare`, or
your provider's):

```
chalk.yourname.com {
	tls {
		dns cloudflare {env.CF_API_TOKEN}
	}
	reverse_proxy 192.168.1.20:3002 {
		flush_interval -1
	}
}
```

## 4. Or a home-only name, with your own certificate

Let's Encrypt can't certify a name like `chalk.home.lan`, so you make the certificate yourself. Caddy does it
with one line:

```
chalk.home.lan {
	tls internal
	reverse_proxy 192.168.1.20:3002 {
		flush_interval -1
	}
}
```

Caddy is now its own small *certificate authority*. Every screen must be told to trust it, once. Copy Caddy's
root certificate, `root.crt`, to each screen. Where it is depends on how Caddy runs:

- Caddy's own package: `/var/lib/caddy/.local/share/caddy/pki/authorities/local/root.crt`.
- In Docker: `/data/caddy/pki/authorities/local/root.crt` inside the container.

Then install it on each screen:

- **Android:** Settings → Security (sometimes *More security settings* → *Encryption and credentials*) →
  **Install a certificate → CA certificate**, and pick the file.
- **iPad or iPhone:** open the file (AirDrop or email it), then Settings → **Profile Downloaded → Install**.
  Then Settings → General → About → **Certificate Trust Settings**, and turn it on.
- **A computer:** add it to the system's trusted certificates (macOS: Keychain Access, set to *Always Trust*;
  Windows: *Trusted Root Certification Authorities*). Firefox keeps its own list (Settings → Privacy &
  Security → Certificates → View Certificates → Authorities → Import).

**The catch:** on Android, apps other than the browser don't trust a certificate you install yourself, unless
the app chooses to. Chrome does trust it. Some kiosk apps and anything built on Android's app web view may not.
Open the board's address in your kiosk app before you rely on it. If it says the connection isn't private, a
real domain (steps 2–3) is the way round it.

## 5. Tell the board

Open the board at its new address. In the admin console go to ⚙️ Board → **On your network**:

- Enter the `https://` address you open it at.
- Enter the proxy's IP. The console shows the address it sees the proxy at, with a button to use it.

Then open the new address on each screen and pair it again. A screen's pairing belongs to the address it was
paired at, so the new one starts unpaired. Remove the old pairings in 📺 Screens once they've moved. The old
`http://` address keeps working meanwhile.

## 6. Check that it's safe for the long run

Browsers and proxies now protect the connection with *post-quantum* encryption, so what someone records on your
network today can't be read later, even by a quantum computer. To see if yours does, open the board's `https://`
address and press **F12**:

- **Firefox:** the **Network** tab, then reload the page. Click the first request, then **Security**: under
  **Connection**, **Key Exchange Group** should say **mlkem768x25519**.
- **Chrome or Edge:** the **Privacy and security** tab (in older versions **Security**): the **Connection** line
  should name **X25519MLKEM768**.

If it says **x25519** or a `secp…` name instead, the connection is still encrypted, just not post-quantum:

- **Caddy** (2.10 or newer) does it by itself.
- **Nginx Proxy Manager** needs nginx built with OpenSSL 3.5 or newer. Check with
  `docker exec <its container> nginx -V 2>&1 | grep -i openssl` (the *running with* number). If that's 3.5 or newer
  but it still isn't post-quantum, add this to the proxy host's **Advanced**:

  ```
  ssl_ecdh_curve X25519MLKEM768:X25519:prime256v1;
  ```

  Browsers that can't do it fall back by themselves.

The certificate's own key (an *Elliptic Curve* key in the certificate viewer) is a different thing. It only
proves the address is yours at the moment you connect, so it isn't at risk from recordings, and it needs no
change.

