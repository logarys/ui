export function GET() {
  const config = { PUBLIC_CONSOLE_API_URL: process.env.PUBLIC_CONSOLE_API_URL };
  return new Response('window.__RUNTIME_ENV__ = ' + JSON.stringify(config) + ';', {
    headers: {
      'content-type': 'application/javascript; charset=utf-8',
      'cache-control': 'no-store'
    }
  });
}
