# Logarys UI

The Svelte 5 and SvelteKit 3 console connects to Console Manager. The browser never connects directly to MongoDB, NATS or Storage Manager.

## Local development

Use Node.js 24 and matching revisions of Console Manager, Storage Manager and Ingestor. The UI requires the Console Manager session endpoints, explicit pipeline permissions and cursor support.

```bash
npm ci --ignore-scripts
npm run lint
npm test
npm run dev
```

Open [localhost:5173](http://localhost:5173). The development API defaults to `http://localhost:3002`. Set `PUBLIC_CONSOLE_API_URL` before starting the process to change it. Configure Console Manager with the exact browser origin in `CONSOLE_UI_ORIGINS`.

## Local Compose stack

Run the following once in a new checkout. The script requires OpenSSL and refuses to replace an existing `.env`. If you already have this file, add the missing keys from `.env.example` with independent, random values. Prefix NATS passwords with a letter so that the broker parses them as strings.

```bash
sh bin/init-env
docker compose config --quiet
docker compose up --build -d
```

Select compatible service tags with `INGESTOR_VERSION`, `STORAGE_VERSION` and `CONSOLE_VERSION` in `.env`. Defaults use the latest published images. For unreleased changes build each service locally and use matching local tags.

- Visit [localhost:5173](http://localhost:5173) and sign in using the administrator credentials in the local `.env`.
- After first sign-in, set `ADMIN_INIT_ENABLED=false`, remove the bootstrap password from `.env` and recreate Console Manager. Change the initial password in **Profile**.
- Create a pipeline using JSON parsing and header authentication. Use a separate source token for each pipeline. Ingestor refreshes its pipeline cache from Storage Manager.
- Only the UI, Console Manager and ingestion ports bind to loopback. MongoDB uses an isolated private network without authentication in this single-host development stack. NATS authenticates the producer and consumer separately.
- Compose uses HTTP cookies for localhost only. For production use HTTPS, a secure session cookie, private authenticated databases, separate broker credentials and encrypted connections.

## Static deployment

`npm run build` writes the SPA to `build/`. Run `npm start` to serve the build using only Node's standard library. The Docker image runs as a non-root user on port 4173 and includes `/app/build` for the Kubernetes asset-copy step. Development dependencies stay in the builder.

Set `PUBLIC_CONSOLE_API_URL` to an HTTPS endpoint visible to the browser or a relative prefix, such as the default `/api`. A reverse proxy must strip the prefix before forwarding to Console Manager. Provide the API on the same site so the browser can send its Strict SameSite cookie. The static server serves only the application and its runtime settings. It does not proxy API calls.

## Session and roles

`POST /auth/session` creates an HttpOnly cookie. The UI sends credentialed requests with `X-Logarys-UI: 1` and restores the current profile through `GET /users/me`. Logout revokes the active session through `POST /auth/logout`. The console removes old authentication values from local storage.

| Page | Administrator | Regular user |
| --- | --- | --- |
| `/logs` | All pipelines | Assigned pipeline IDs only |
| `/analytics` | All pipelines, own analysis profiles | Assigned pipelines, own analysis profiles |
| `/profile` | Own account | Own account |
| `/pipelines` | Manage pipelines | Restricted |
| `/config` | View settings | Restricted |
| `/admin/users` | Manage users and pipeline access | Restricted |

The API checks permissions for every request. Regular users with no pipeline assignments see no events. Raw payloads and private context fields are excluded from the regular reader view.

## Log search

The default window covers the last 24 hours. Select a different preset, **Custom range** or **All time**. The first date is inclusive and the end exclusive. Search by text or RSQL expression, then filter by pipeline and severity. Case differences in severity do not affect matching. **Next** and **Previous** keep the same event window. Click **Search** to refresh the window.

### Result columns

The table splits JSON message objects and `context.extra` into columns using the fields present on the current page. Nested objects remain JSON, and plain text stays in **Message**. If the page contains more than 32 additional fields, use **Show all columns** to reveal the rest.

Open any column heading to hide it or filter its values by a case-insensitive substring. **Filter by context** searches the complete context returned by the API, even when the column is hidden. These filters apply together to each loaded page. Use the main search for a server-side query across pages.

Hidden columns still participate in filtering. Select a filter chip to remove it. **Show all columns** restores visibility without clearing filters. **Reset** clears both the search and the table settings.

## Analytics

Use the matching version of Console Manager with `POST /logs/analytics` and `/users/me/analytics-profiles`. Open **Analytics** to see messages from the last seven days. The window ends at the instant of the request. **Refresh** moves a rolling window forward. **Custom** keeps both local dates fixed and excludes the end instant. The maximum span is 90 days.

- Filter both charts by pipeline, log level, text and RSQL. For example, `level=in=(ERROR,CRITICAL)` selects two levels. Totals cover all matching events across authorized partitions.
- Use the interval selector to adjust the histogram resolution. The automatic interval limits the number of bars. Select a level in the legend to hide or restore it in the histogram. Hover, tap or use the arrow keys to inspect an interval.
- Choose **Group by** to change the pie chart. Select one or more slices or legend entries to measure their combined share of the total. The ten largest groups are shown separately. **Other groups** includes the remainder, which may change on refresh.
- **Save profile** stores the settings for your account. Choose a saved profile to reapply it. **Save** updates or renames the current profile, **Save as** creates another one and **Delete** removes it. Rolling periods are recomputed when loaded. Each account can store up to 25 profiles.
