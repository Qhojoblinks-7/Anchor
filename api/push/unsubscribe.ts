import { type ApiRequest, type ApiResponse, handleUnsubscribe } from '../_lib/pushCore.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  await handleUnsubscribe(req, res);
}
