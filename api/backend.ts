import {
  type BackendRequest,
  type BackendResponse,
  handleAnchorApiRequest,
} from './_lib/anchorRoutes.js';

export default async function handler(req: BackendRequest, res: BackendResponse) {
  const handled = await handleAnchorApiRequest(req, res);
  if (!handled) {
    res.status(404).json({ error: 'API route not found.' });
  }
}
