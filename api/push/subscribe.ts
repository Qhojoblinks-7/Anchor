import { type ApiRequest, type ApiResponse, handleSubscribe } from '../_lib/pushCore.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  await handleSubscribe(req, res);
}
