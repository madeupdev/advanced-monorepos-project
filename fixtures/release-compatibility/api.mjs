// A tiny API that reads one column. The old version reads "name" and the new
// version reads "display_name", so each one shows what a database change does.
import { createServer } from "node:http";

export function startApi({ version, port, pool }) {
  const column = version === "old" ? "name" : "display_name";
  const server = createServer(async (_request, response) => {
    const send = (status, body) =>
      response
        .writeHead(status, { "content-type": "application/json" })
        .end(`${JSON.stringify({ version, ...body })}\n`);

    try {
      const { rows } = await pool.query(
        `SELECT ${column} AS title FROM release_demo.titles ORDER BY id`,
      );
      send(200, { titles: rows.map(({ title }) => title) });
    } catch (error) {
      send(500, { error: error.message });
    }
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}
