/** Unknown API URLs return JSON, rather than falling into the public CMS page route. */
function missing() {
  return Response.json(
    { error: 'Not found' },
    { status: 404, headers: { 'Cache-Control': 'no-store' } }
  );
}
export const GET = missing;
export const POST = missing;
export const PUT = missing;
export const PATCH = missing;
export const DELETE = missing;
export const OPTIONS = missing;
export function HEAD() {
  return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
}
