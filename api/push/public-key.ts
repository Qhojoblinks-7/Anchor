import { type ApiRequest, type ApiResponse, handlePublicKey } from '../_lib/pushCore.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  await handlePublicKey(req, res);
}
