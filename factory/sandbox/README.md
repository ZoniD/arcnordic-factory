# Sandbox: en sikker agent (advanced)

I basic B kører kodeagenten som din bruger på din maskine. Den kan i princippet læse dine filer, SSH-nøgler
og GitHub-token og nå hele internettet. I advanced kører agenten i en container:

```
                     factory-closed (internt Docker-netværk, ingen vej ud)
┌──────────────────────────┐            ┌───────────────┐        factory-egress
│ agent-container          │  HTTPS     │ egress-proxy  │──────▶ api.anthropic.com  ✅
│ Claude Code, node, git   │──CONNECT──▶│ (proxy.mjs)   │──✕──▶ github.com, alt andet ❌
│ /work = repoet (mount)   │            │ logger alt    │
└──────────────────────────┘            └───────────────┘
   ingen GitHub-token, ingen SSH-nøgler, ingen værtsfiler, --cap-drop ALL, no-new-privileges
```

| Hvem | Har | Har ikke |
|---|---|---|
| Agent-container | repoet på `/work`, model-token (`CLAUDE_CODE_OAUTH_TOKEN`) | GitHub-token, SSH-nøgler, internet, værtens filer |
| Runner (værten) | GitHub-adgang (pusher branchen) | – |
| n8n | GitHub-token (labels, kommentarer, PR'er), runner-nøgle | adgang til koden |

Afhængighederne (`npm ci`) installeres af runneren i et separat trin med netværk, **før** agenten starter.
Agenten kan derfor køre tests og build, men ikke hente pakker selv.

## Opsætning
```sh
docker compose -f factory/sandbox/docker-compose.yml build agent-image   # billedet arcnordic-factory-agent
docker compose -f factory/sandbox/docker-compose.yml up -d egress-proxy  # netværkene + proxyen
```
Lav et model-token til containeren (dit abonnement, ikke en API-nøgle). Kør det selv i en terminal:
```sh
claude setup-token
```
og læg det i `factory/runner/.env` (git-ignoreret) sammen med tilstanden:
```
AGENT_MODE=docker
CLAUDE_CODE_OAUTH_TOKEN=<token fra setup-token>
```
Genstart runneren.

## Bevis for isolationen
```sh
# direkte: ingen DNS, ingen vej ud
docker run --rm --network factory-closed arcnordic-factory-agent node -e "fetch('https://example.com').catch(e=>console.log(e.cause.code))"
# via proxy: example.com afvises, api.anthropic.com tillades
docker run --rm --network factory-closed -e NODE_USE_ENV_PROXY=1 -e HTTPS_PROXY=http://egress-proxy:3128 arcnordic-factory-agent node -e "fetch('https://example.com').catch(()=>console.log('blokeret'))"
docker logs arcnordic-factory-sandbox-egress-proxy-1    # én JSON-linje pr. forsøg: allow/deny
```
Resultat 3. december 2026: direkte `EAI_AGAIN`; via proxy `deny example.com`, `deny github.com`, `allow api.anthropic.com`.

## Begrænsninger
- Model-tokenet er stadig en hemmelighed i containeren. Det kan kun bruges mod modellens API, men det kan misbruges dér.
- Proxyen ser kun værtsnavnet (CONNECT), ikke indholdet. Det er nok til en allowlist, ikke til inspektion.
- Repoet er mountet med skriveadgang, så agenten kan ændre `.git` i sin egen kopi. Runneren arbejder i en separat
  kopi (`factory/runner/work/repo`), og alt tjekkes og flagges, før noget pushes.
