import { formProxy } from '../../../../../modules/forms/frontend/proxy.js';
import { wordpressUrl } from '../../../../cms/server.js';
export const runtime = 'nodejs';
async function handle(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return formProxy(request, (await params).id, {
    wordpressUrl: wordpressUrl(),
    secret: process.env.FORM_ENGINE_SECRET ?? '',
    allowedOrigin: process.env.FORM_ENGINE_ORIGIN,
    trustedClientHeader: process.env.FORM_ENGINE_CLIENT_IP_HEADER,
  });
}
export { handle as GET, handle as POST };
