const { CLOUDFLARE_ACCOUNT_ID: accountId, CLOUDFLARE_API_TOKEN: token } = process.env
if (!accountId || !token) {
  throw new Error("Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN before deploying")
}

const name = "papernova"
const databases = new URL(`https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database`)

const callCloudflare = async (url, { method = "GET", body } = {}) => {
  const response = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  })
  const payload = await response.json()
  if (!response.ok || !payload.success) {
    const errors = (payload.errors ?? []).map(({ code }) => code).join(", ")
    throw new Error(`Cloudflare D1 ${method} failed (HTTP ${response.status}, codes: ${errors})`)
  }
  return payload.result
}

const lookup = new URL(databases)
lookup.searchParams.set("name", name)
const matches = (await callCloudflare(lookup)).filter((database) => database.name === name)
if (matches.length > 1) {
  throw new Error(`Multiple Cloudflare D1 databases are named ${name}`)
}
const database = matches[0] ?? (await callCloudflare(databases, { method: "POST", body: { name } }))
if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(database.uuid)) {
  throw new Error("Cloudflare did not return a valid D1 database ID")
}
console.log(database.uuid)
